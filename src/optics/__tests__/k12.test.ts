import { describe, expect, it } from 'vitest'
import { GLOSSARY_ORDER, OPTICAL_CONCEPTS } from '../glossary'
import { canMinimizeChromaticAberration, optimizePrescription } from '../optimizer'
import {
  K12_PRESETS,
  applyHyperopiaGlasses,
  applyMyopiaGlasses,
  clonePrescription,
  isHyperopiaEyeModel,
  isHyperopiaGlassesWearing,
  isMyopiaEyeModel,
  isMyopiaGlassesWearing
} from '../presets'
import { analyzeOpticalSystem, auditLensGeometry } from '../raytracer'

describe('K-12 Explorer everyday optical physics models', () => {
  it('contains 6 K-12 presets, each with 100% throughput and valid lens geometry', () => {
    expect(K12_PRESETS).toHaveLength(6)
    for (const preset of K12_PRESETS) {
      const metrics = analyzeOpticalSystem(preset).metrics
      expect(metrics.throughputPct, `${preset.id} throughput`).toBe(100)
      const audit = auditLensGeometry(preset.surfaces)
      expect(audit.hasSelfIntersection, `${preset.id} self-intersection`).toBe(false)
      expect(audit.hasAirCollision, `${preset.id} air collision`).toBe(false)
      if (audit.minGlassEdgeMm !== null) {
        expect(audit.minGlassEdgeMm, `${preset.id} min glass edge`).toBeGreaterThanOrEqual(0.7)
      }
      if (audit.minAirGapMm !== null) {
        expect(audit.minAirGapMm, `${preset.id} min air gap`).toBeGreaterThanOrEqual(0.5)
      }
    }
  })
  it('verifies Myopia Eye focuses in front of retina without glasses and shifts onto retina with concave glasses', () => {
    const myopia = clonePrescription(K12_PRESETS.find((p) => p.id === 'myopia-eye')!)
    expect(isMyopiaEyeModel(myopia)).toBe(true)
    expect(isMyopiaGlassesWearing(myopia)).toBe(false)

    const retinaDist = myopia.surfaces[myopia.surfaces.length - 1].thickness
    const uncorrected = analyzeOpticalSystem(myopia).metrics
    expect(uncorrected.bestFocusThickness).not.toBeNull()
    // Without glasses, distant rays cross noticeably IN FRONT OF the retina (~8-9 mm short)
    expect(retinaDist - (uncorrected.bestFocusThickness ?? 0)).toBeGreaterThan(6)
    expect(uncorrected.rmsSpotUm).toBeGreaterThan(700)

    // Put on plano-concave eyeglass (R2 = +95 mm, N-BK7)
    const correctedRx = applyMyopiaGlasses(myopia, true)
    expect(isMyopiaGlassesWearing(correctedRx)).toBe(true)
    const corrected = analyzeOpticalSystem(correctedRx).metrics
    expect(corrected.bestFocusThickness).not.toBeNull()
    // Focus jumps right onto the retina plane (< 1.5 mm gap) and sharpness improves dramatically
    expect(Math.abs((corrected.bestFocusThickness ?? 0) - retinaDist)).toBeLessThan(1.5)
    expect(corrected.rmsSpotUm).toBeLessThan(260)
    expect(corrected.rmsSpotUm).toBeLessThan(uncorrected.rmsSpotUm / 4)
  })

  it('verifies Magnifying Glass focuses sunlight sharply when screen moves to best focus', () => {
    const mag = clonePrescription(K12_PRESETS.find((p) => p.id === 'magnifying-glass')!)
    const initial = analyzeOpticalSystem(mag).metrics
    expect(initial.bestFocusThickness).not.toBeNull()
    expect(initial.rmsSpotUm).toBeGreaterThan(800)

    const focused = clonePrescription(mag)
    focused.surfaces[focused.surfaces.length - 1].thickness = initial.bestFocusThickness!
    const sharp = analyzeOpticalSystem(focused).metrics
    expect(sharp.rmsSpotUm).toBeLessThan(350)
    expect(sharp.rmsSpotUm).toBeLessThan(initial.rmsSpotUm / 3)
  })

  it('verifies Rainbow Crystal (N-SF6) produces strong visible blue-red chromatic separation (> 2 mm)', () => {
    const rainbow = clonePrescription(K12_PRESETS.find((p) => p.id === 'rainbow-crystal')!)
    const metrics = analyzeOpticalSystem(rainbow).metrics
    expect(metrics.lcaMm).not.toBeNull()
    expect(Math.abs(metrics.lcaMm ?? 0)).toBeGreaterThan(2.0)
  })

  it('verifies Hyperopia Eye is sharp with reading glasses and shifts focus behind the retina without them', () => {
    const hyperopia = clonePrescription(K12_PRESETS.find((p) => p.id === 'hyperopia-eye')!)
    expect(isHyperopiaEyeModel(hyperopia)).toBe(true)
    expect(isHyperopiaGlassesWearing(hyperopia)).toBe(true)

    const retina = hyperopia.surfaces[hyperopia.surfaces.length - 1].thickness
    const corrected = analyzeOpticalSystem(hyperopia).metrics
    expect(corrected.bestFocusThickness).not.toBeNull()
    expect(corrected.rmsSpotUm).toBeLessThan(120)
    expect(Math.abs((corrected.bestFocusThickness ?? 0) - retina)).toBeLessThan(1.0)

    const uncorrected = applyHyperopiaGlasses(hyperopia, false)
    expect(isHyperopiaGlassesWearing(uncorrected)).toBe(false)
    const blurry = analyzeOpticalSystem(uncorrected).metrics
    expect(blurry.bestFocusThickness).not.toBeNull()
    expect((blurry.bestFocusThickness ?? 0) - retina).toBeGreaterThan(6)
    expect(blurry.rmsSpotUm).toBeGreaterThan(800)
  })

  it('treats ready K-12 models as already converged with App Auto-Optimize options', () => {
    for (const id of ['rainbow-crystal', 'door-peephole', 'projector-condenser']) {
      const preset = clonePrescription(K12_PRESETS.find((p) => p.id === id)!)
      const metrics = analyzeOpticalSystem(preset).metrics
      const targetEffl = metrics.effl ? Number(metrics.effl.toFixed(2)) : null
      const minimizeLca = canMinimizeChromaticAberration(preset)
      const res = optimizePrescription(preset, {
        targetEffl,
        minimizeLca,
        maxIterations: 45
      })
      expect(res.improved, `${id} should already be converged`).toBe(false)
      expect(res.prescription).toEqual(preset)
    }
  })

  it('provides plain-language everyday analogies (EN & ZH) for all 19 optical concepts', () => {
    expect(GLOSSARY_ORDER.length).toBe(19)
    for (const id of GLOSSARY_ORDER) {
      const c = OPTICAL_CONCEPTS[id]
      expect(c.analogy.trim().length).toBeGreaterThan(15)
      expect(c.analogyZh.trim().length).toBeGreaterThan(8)
    }
  })
})
