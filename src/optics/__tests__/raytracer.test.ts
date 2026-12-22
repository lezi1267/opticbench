import { describe, expect, it } from 'vitest'
import { OPTICAL_CHALLENGES, evaluateChallenge } from '../challenges'
import { computeCauchyIndex, getGlassEntry } from '../glasses'
import { decodePrescriptionFromHash, encodePrescriptionToHash, exportToZmx } from '../io'
import { optimizePrescription, canMinimizeChromaticAberration } from '../optimizer'
import { K12_PRESETS, PRESET_LENSES, clonePrescription } from '../presets'
import {
  analyzeOpticalSystem,
  auditLensGeometry,
  computeDraggedImageThickness,
  computeMtfAnalysis,
  computeParaxialProperties,
  computePostScreenRayEnd,
  diffractionMtfAt,
  findHitOpticalSurface,
  surfaceSag
} from '../raytracer'
import type { OpticalSurface } from '../types'

describe('OpticBench exact optical physics engine', () => {
  it('matches exact analytical thick-lens Lensmaker formula for EFFL and BFL', () => {
    const singlet = PRESET_LENSES.find((p) => p.id === 'bk7-singlet')!
    const n = getGlassEntry('N-BK7').nd
    const R1 = 102.0
    const R2 = -102.0
    const d = 6.0

    const invF = (n - 1) * (1 / R1 - 1 / R2 + ((n - 1) * d) / (n * R1 * R2))
    const expectedEffl = 1 / invF
    const expectedBfl = expectedEffl * (1 - ((n - 1) * d) / (n * R1))

    const parax = computeParaxialProperties(singlet.surfaces, 'd')
    expect(parax.effl).not.toBeNull()
    expect(parax.bfl).not.toBeNull()
    expect(parax.effl!).toBeCloseTo(expectedEffl, 6)
    expect(parax.bfl!).toBeCloseTo(expectedBfl, 6)
  })

  it('produces exact zero spherical and chromatic aberration for parabolic mirror (k = -1)', () => {
    const mirror = PRESET_LENSES.find((p) => p.id === 'parabolic-telescope')!
    const analysis = analyzeOpticalSystem(mirror)

    expect(analysis.metrics.effl).toBeCloseTo(120.0, 5)
    expect(analysis.metrics.bfl).toBeCloseTo(-120.0, 5)
    expect(analysis.metrics.lcaMm).toBeCloseTo(0, 8)
    expect(analysis.metrics.rmsSpotUm).toBeLessThan(0.01)
    expect(analysis.metrics.throughputPct).toBe(100)
  })

  it('satisfies exact Abbe number identity for custom Cauchy dispersion', () => {
    const nd = 1.625
    const vd = 42.5
    const nF = computeCauchyIndex(nd, vd, 'F')
    const nD = computeCauchyIndex(nd, vd, 'd')
    const nC = computeCauchyIndex(nd, vd, 'C')

    expect(nD).toBeCloseTo(nd, 10)
    expect((nD - 1) / (nF - nC)).toBeCloseTo(vd, 8)
  })

  it('demonstrates dramatic chromatic correction in Fraunhofer Achromatic Doublet vs Singlet', () => {
    const singlet = analyzeOpticalSystem(PRESET_LENSES.find((p) => p.id === 'bk7-singlet')!)
    const doublet = analyzeOpticalSystem(PRESET_LENSES.find((p) => p.id === 'achromatic-doublet')!)

    // Singlet should show significant chromatic shift (F vs C > 1.2 mm)
    expect(Math.abs(singlet.metrics.lcaMm!)).toBeGreaterThan(1.2)
    // Achromatic doublet should bring |LCA| far below singlet
    expect(Math.abs(doublet.metrics.lcaMm!)).toBeLessThan(0.25)
    expect(doublet.metrics.effl!).toBeGreaterThan(95)
    expect(doublet.metrics.effl!).toBeLessThan(105)
    expect(doublet.metrics.rmsSpotUm).toBeLessThan(35)
  })

  it('traces Cooke Triplet wide-field preset accurately across 0 deg and 12 deg fields', () => {
    const triplet = PRESET_LENSES.find((p) => p.id === 'cooke-triplet')!
    const analysis = analyzeOpticalSystem(triplet)

    expect(analysis.metrics.effl!).toBeGreaterThan(45)
    expect(analysis.metrics.effl!).toBeLessThan(55)
    expect(analysis.metrics.throughputPct).toBeGreaterThan(85)
    expect(analysis.metrics.offAxisRmsSpotUm).not.toBeNull()
  })

  it('discovers Coddington best-form bending factor via Damped Least-Squares optimizer', () => {
    const singlet = clonePrescription(PRESET_LENSES.find((p) => p.id === 'bk7-singlet')!)
    singlet.source.activeWavelengths = ['d']
    const before = analyzeOpticalSystem(singlet)

    const opt = optimizePrescription(singlet, { targetEffl: 100, maxIterations: 45 })
    const after = analyzeOpticalSystem(opt.prescription)
    const r1 = opt.prescription.surfaces[0].radius!
    const r2 = opt.prescription.surfaces[1].radius!
    const qOptimized = (r2 + r1) / (r2 - r1)

    // Coddington analytical optimum for N-BK7 (n = 1.5168, p = -1) is q ≈ +0.74
    expect(after.metrics.effl!).toBeCloseTo(100, 1)
    expect(qOptimized).toBeGreaterThan(0.6)
    expect(qOptimized).toBeLessThan(0.9)
    expect(after.metrics.rmsSpotUm).toBeLessThan(before.metrics.rmsSpotUm * 0.5)
    expect(after.metrics.rmsSpotUm).toBeLessThan(36)
  })

  for (const challenge of OPTICAL_CHALLENGES) {
    it(`solves guided challenge ${challenge.id} physically via optimizer`, () => {
      const p = clonePrescription(challenge.starter)

      // Apply the expected educational glass choice for glass-pairing challenges
      if (challenge.id === 'lab-3-achromatic-doublet') {
        p.surfaces[1].material = 'N-SF5'
      } else if (challenge.id === 'lab-6-apochromat') {
        p.surfaces[0].material = 'CAF2'
        p.surfaces[1].material = 'N-KZFS4'
      }

      const opt = optimizePrescription(p, {
        targetEffl: challenge.targetEffl,
        minimizeLca: challenge.minimizeLca,
        maxIterations: 450
      })

      const finalAnalysis = analyzeOpticalSystem(opt.prescription)
      const evalResult = evaluateChallenge(challenge, finalAnalysis.metrics, opt.prescription)

      expect(
        evalResult.completed,
        `Challenge ${challenge.id} failed: ${JSON.stringify(
          evalResult.results.map((r) => ({ id: r.id, passed: r.passed, cur: r.currentText, target: r.targetText }))
        )} | radii=${opt.prescription.surfaces.map((s) => `${s.radius}/${s.thickness}`).join(', ')}`
      ).toBe(true)
    })
  }

  it('exports valid Zemax .zmx format and round-trips URL hash prescriptions losslessly', () => {
    const doublet = PRESET_LENSES[0]
    const zmx = exportToZmx(doublet)
    expect(zmx).toContain('MODE SEQ')
    expect(zmx).toContain('ENPD 25.0000')
    expect(zmx).toContain('GLAS N-BK7')
    expect(zmx).toContain('GLAS N-SF5')
    expect(zmx).toContain('STOP')

    const encoded = encodePrescriptionToHash(doublet)
    const decoded = decodePrescriptionFromHash(encoded)
    expect(decoded).not.toBeNull()
    expect(decoded!.surfaces.length).toBe(doublet.surfaces.length)
    expect(decoded!.surfaces[0].radius).toBe(doublet.surfaces[0].radius)
  })

  it('ensures every built-in preset (engineering + K-12) has positive edge thickness and zero element collisions', () => {
    for (const preset of [...PRESET_LENSES, ...K12_PRESETS]) {
      const audit = auditLensGeometry(preset.surfaces)
      expect(audit.hasSelfIntersection, `${preset.id} self-intersects`).toBe(false)
      expect(audit.hasAirCollision, `${preset.id} has air collision`).toBe(false)
      if (audit.minGlassEdgeMm !== null) {
        expect(audit.minGlassEdgeMm, `${preset.id} min glass edge`).toBeGreaterThanOrEqual(0.7)
      }
      if (audit.minAirGapMm !== null) {
        expect(audit.minAirGapMm, `${preset.id} min air gap`).toBeGreaterThanOrEqual(0.5)
      }
    }
  })

  it('keeps Cooke Triplet physically manufacturable (no bowtie crossover or collision) after DLS Auto-Optimize', () => {
    const cooke = clonePrescription(PRESET_LENSES.find((p) => p.id === 'cooke-triplet')!)
    const opt = optimizePrescription(cooke, {
      targetEffl: 50,
      minimizeLca: true,
      maxIterations: 45
    })
    const audit = auditLensGeometry(opt.prescription.surfaces)
    const analysis = analyzeOpticalSystem(opt.prescription)

    expect(audit.hasSelfIntersection).toBe(false)
    expect(audit.hasAirCollision).toBe(false)
    expect(audit.minGlassEdgeMm ?? 0).toBeGreaterThanOrEqual(0.7)
    expect(audit.minAirGapMm ?? 0).toBeGreaterThanOrEqual(0.45)
    expect(analysis.metrics.throughputPct).toBeGreaterThanOrEqual(95)
    expect(Math.abs((analysis.metrics.effl ?? 0) - 50)).toBeLessThan(1.5)
  })

  it('computes exact circular-aperture Diffraction MTF and physically ordered polychromatic MTF across lenses', () => {
    const mirror = PRESET_LENSES.find((p) => p.id === 'parabolic-telescope')!
    const doublet = PRESET_LENSES.find((p) => p.id === 'achromatic-doublet')!
    const singlet = PRESET_LENSES.find((p) => p.id === 'bk7-singlet')!

    const mirrorMtf = computeMtfAnalysis(mirror, analyzeOpticalSystem(mirror), 100)
    const doubletMtf = computeMtfAnalysis(doublet, analyzeOpticalSystem(doublet), 100)
    const singletMtf = computeMtfAnalysis(singlet, analyzeOpticalSystem(singlet), 100)

    // Parabolic mirror (F/3, zero aberration) matches exact diffraction-limit MTF at 50 lp/mm
    expect(mirrorMtf.cutoffLpMm).toBeGreaterThan(500)
    const expectedMirror50 = diffractionMtfAt(50, mirrorMtf.cutoffLpMm!)
    expect(mirrorMtf.fields[0].mtf50T!).toBeCloseTo(expectedMirror50, 2)
    expect(mirrorMtf.fields[0].mtf50S!).toBeCloseTo(expectedMirror50, 2)

    // Corrected Fraunhofer doublet retains far higher 30 lp/mm contrast than aberrated symmetric singlet
    expect(doubletMtf.fields[0].mtf30T!).toBeGreaterThan(0.5)
    expect(doubletMtf.fields[0].mtf30T!).toBeGreaterThan(singletMtf.fields[0].mtf30T! + 0.3)
  })

  it('provides converged Cooke Triplet and Fast Aspheric reference presets with per-field RMS tracking', () => {
    const cooke = PRESET_LENSES.find((p) => p.id === 'cooke-triplet')!
    const cookeAnalysis = analyzeOpticalSystem(cooke)
    expect(cookeAnalysis.rmsUmByField.length).toBe(2)
    expect(cookeAnalysis.rmsUmByField[0]).toBeLessThan(10)
    expect(cookeAnalysis.rmsUmByField[1]).toBeLessThan(20)

    const asph = PRESET_LENSES.find((p) => p.id === 'aspheric-fast')!
    const asphAnalysis = analyzeOpticalSystem(asph)
    expect(Math.abs(asphAnalysis.metrics.lsaMm ?? 99)).toBeLessThan(0.05)
  })

  it('treats every Reference preset as already optimal while Starter singlet still improves', () => {
    for (const id of [
      'achromatic-doublet',
      'cooke-triplet',
      'aspheric-fast',
      'parabolic-telescope'
    ]) {
      const preset = clonePrescription(PRESET_LENSES.find((p) => p.id === id)!)
      const metrics = analyzeOpticalSystem(preset).metrics
      const res = optimizePrescription(preset, {
        targetEffl: Number(metrics.effl!.toFixed(2)),
        minimizeLca: canMinimizeChromaticAberration(preset),
        maxIterations: 45
      })
      expect(res.improved, `${id} should already be at a converged optimum`).toBe(false)
      expect(res.prescription).toEqual(preset)
      expect(res.finalRmsUm).toBe(res.initialRmsUm)
      expect(res.finalLcaMm).toBe(res.initialLcaMm)
      expect(res.finalOffAxisRmsUm).toBe(res.initialOffAxisRmsUm)
    }

    const starter = clonePrescription(PRESET_LENSES.find((p) => p.id === 'bk7-singlet')!)
    const starterMetrics = analyzeOpticalSystem(starter).metrics
    const starterRes = optimizePrescription(starter, {
      targetEffl: Number(starterMetrics.effl!.toFixed(2)),
      minimizeLca: canMinimizeChromaticAberration(starter),
      maxIterations: 45
    })
    expect(starterRes.improved).toBe(true)
    expect(starterRes.finalRmsUm).toBeLessThan(starterRes.initialRmsUm)
  })

  it('enables LCA minimization only when a real multi-glass Abbe spread exists', () => {
    const doublet = PRESET_LENSES.find((p) => p.id === 'achromatic-doublet')!
    const singlet = PRESET_LENSES.find((p) => p.id === 'bk7-singlet')!
    const peephole = K12_PRESETS.find((p) => p.id === 'door-peephole')!
    const projector = K12_PRESETS.find((p) => p.id === 'projector-condenser')!

    expect(canMinimizeChromaticAberration(doublet)).toBe(true)
    expect(canMinimizeChromaticAberration(peephole)).toBe(true)
    expect(canMinimizeChromaticAberration(projector)).toBe(false)
    expect(canMinimizeChromaticAberration(singlet)).toBe(false)
  })

  it('clips post-screen ray extensions to viewport bounds for forward refraction, backward reflection, and edge cases', () => {
    const bounds = { leftZ: -150, rightZ: 140, topY: 40, botY: -40, padMm: 5 }

    // Forward refractive ray hitting right viewport edge
    const forward = computePostScreenRayEnd(100, 0, 0.995, 0.1, bounds)
    expect(forward).not.toBeNull()
    expect(forward!.z).toBeCloseTo(145, 6)
    expect(forward!.y).toBeCloseTo((45 / 0.995) * 0.1, 6)

    // Steeply diverging ray hitting top edge before reaching right edge
    const steep = computePostScreenRayEnd(100, 10, 0.5, 0.866, bounds)
    expect(steep).not.toBeNull()
    expect(steep!.y).toBeCloseTo(45, 6)
    expect(steep!.z).toBeLessThan(145)

    // Backward reflective ray (parabolic mirror) extending left past image plane
    const reflected = computePostScreenRayEnd(-120, 0, -0.98, -0.2, bounds)
    expect(reflected).not.toBeNull()
    expect(reflected!.z).toBeCloseTo(-155, 6)
    expect(reflected!.y).toBeLessThan(0)

    // Origin already outside viewport along propagation direction -> returns null
    expect(computePostScreenRayEnd(160, 0, 1, 0, bounds)).toBeNull()
    expect(computePostScreenRayEnd(-160, 0, -1, 0, bounds)).toBeNull()

    // Degenerate / non-finite vectors -> returns null
    expect(computePostScreenRayEnd(100, 0, 0, 0, bounds)).toBeNull()
    expect(computePostScreenRayEnd(100, 0, Number.NaN, 0.1, bounds)).toBeNull()
  })

  it('computes clamped and focus-snapped last-surface thickness when dragging image plane in refractive and mirror spaces', () => {
    // Refractive lens: clamps cleanly to [5, 400] and snaps magnetically near bestFocusThickness
    const nearFocus = computeDraggedImageThickness({
      targetZ: 104.1,
      lastSurfaceZ: 8.5,
      currentThickness: 110,
      isMirrorSpace: false,
      bestFocusThickness: 95.88,
      snapToleranceMm: 0.6
    })
    expect(nearFocus).toEqual({ thickness: 95.88, snappedToFocus: true })

    // Refractive lens dragged too far left behind rear glass vertex -> clamped safely at 5 mm
    const clampedForward = computeDraggedImageThickness({
      targetZ: -20,
      lastSurfaceZ: 8.5,
      currentThickness: 95,
      isMirrorSpace: false,
      bestFocusThickness: 95.88,
      snapToleranceMm: 0.6
    })
    expect(clampedForward).toEqual({ thickness: 5, snappedToFocus: false })

    // Parabolic mirror (reflective space): preserves negative thickness [-400, -5] and snaps to -120 mm
    const mirrorSnap = computeDraggedImageThickness({
      targetZ: -120.3,
      lastSurfaceZ: 0,
      currentThickness: -135,
      isMirrorSpace: true,
      bestFocusThickness: -120,
      snapToleranceMm: 0.6
    })
    expect(mirrorSnap).toEqual({ thickness: -120, snappedToFocus: true })

    // Mirror dragged across mirror vertex to positive side -> clamped safely at -5 mm
    const mirrorClamped = computeDraggedImageThickness({
      targetZ: 30,
      lastSurfaceZ: 0,
      currentThickness: -120,
      isMirrorSpace: true
    })
    expect(mirrorClamped).toEqual({ thickness: -5, snappedToFocus: false })

    // Non-finite input -> returns null
    expect(
      computeDraggedImageThickness({
        targetZ: Number.NaN,
        lastSurfaceZ: 0,
        currentThickness: 100,
        isMirrorSpace: false
      })
    ).toBeNull()
  })

  describe('findHitOpticalSurface (sag-aware curved surface picking)', () => {
    const makeSurface = (overrides: Partial<OpticalSurface>): OpticalSurface => ({
      id: 's',
      label: 'Surface',
      radius: null,
      thickness: 10,
      semiDiameter: 16,
      conic: 0,
      material: 'AIR',
      ...overrides
    })

    it('hits the curved rim of a spherical lens where sag shifts the surface Z', () => {
      const surfaces = [makeSurface({ radius: 40, semiDiameter: 16, material: 'N-BK7' })]
      const surfaceZ = [0]
      const rimY = 14
      const sag = surfaceSag(40, 0, rimY)!
      expect(sag).toBeGreaterThan(2)

      // Right at the sagged surface location: hit
      expect(
        findHitOpticalSurface({
          worldZ: sag,
          worldY: rimY,
          surfaces,
          surfaceZ,
          zToleranceMm: 1.5
        })
      ).toBe(0)

      // At the vertex plane (z = 0) the same rim height is far from the sagged surface
      expect(
        findHitOpticalSurface({
          worldZ: 0,
          worldY: rimY,
          surfaces,
          surfaceZ,
          zToleranceMm: 1.5
        })
      ).toBe(-1)

      // Tolerance is inclusive at the boundary
      expect(
        findHitOpticalSurface({
          worldZ: sag + 1.5,
          worldY: rimY,
          surfaces,
          surfaceZ,
          zToleranceMm: 1.5
        })
      ).toBe(0)
    })

    it('hits the curved rim of a parabolic mirror (conic k = -1)', () => {
      const surfaces = [makeSurface({ radius: -200, conic: -1, semiDiameter: 22, material: 'MIRROR' })]
      const surfaceZ = [0]
      const rimY = 20
      const sag = surfaceSag(-200, -1, rimY)!
      // Parabolic mirror sags backwards (negative Z)
      expect(sag).toBeLessThan(0)

      expect(
        findHitOpticalSurface({
          worldZ: sag,
          worldY: -rimY,
          surfaces,
          surfaceZ,
          zToleranceMm: 2
        })
      ).toBe(0)

      expect(
        findHitOpticalSurface({
          worldZ: sag - 2,
          worldY: rimY,
          surfaces,
          surfaceZ,
          zToleranceMm: 2
        })
      ).toBe(0)

      expect(
        findHitOpticalSurface({
          worldZ: 0,
          worldY: rimY,
          surfaces,
          surfaceZ,
          zToleranceMm: 0.5
        })
      ).toBe(-1)
    })

    it('misses when the pointer is outside the semi-diameter (unless yPaddingMm covers it)', () => {
      const surfaces = [makeSurface({ radius: null, semiDiameter: 16 })]
      const surfaceZ = [0]

      expect(
        findHitOpticalSurface({
          worldZ: 0,
          worldY: 16.5,
          surfaces,
          surfaceZ,
          zToleranceMm: 2
        })
      ).toBe(-1)

      // yPaddingMm widens the acceptance band
      expect(
        findHitOpticalSurface({
          worldZ: 0,
          worldY: 16.5,
          surfaces,
          surfaceZ,
          zToleranceMm: 2,
          yPaddingMm: 1
        })
      ).toBe(0)
    })

    it('returns the closest surface and breaks exact ties in favor of the earlier surface', () => {
      const surfaces = [
        makeSurface({ radius: null, semiDiameter: 20 }),
        makeSurface({ radius: null, semiDiameter: 20 }),
        makeSurface({ radius: null, semiDiameter: 20 })
      ]
      const surfaceZ = [0, 10, 25]

      // Closer to surface #2 (z = 10)
      expect(
        findHitOpticalSurface({
          worldZ: 9,
          worldY: 0,
          surfaces,
          surfaceZ,
          zToleranceMm: 6
        })
      ).toBe(1)

      // Exactly halfway between surface 0 (z = 0) and surface 1 (z = 10) -> earlier surface wins
      expect(
        findHitOpticalSurface({
          worldZ: 5,
          worldY: 0,
          surfaces,
          surfaceZ,
          zToleranceMm: 6
        })
      ).toBe(0)

      // No surface within tolerance
      expect(
        findHitOpticalSurface({
          worldZ: 18,
          worldY: 0,
          surfaces,
          surfaceZ,
          zToleranceMm: 2
        })
      ).toBe(-1)

      // Non-finite pointer coordinates never hit
      expect(
        findHitOpticalSurface({
          worldZ: Number.NaN,
          worldY: 0,
          surfaces,
          surfaceZ,
          zToleranceMm: 6
        })
      ).toBe(-1)
    })
  })
})
