import { describe, expect, it } from 'vitest'
import {
  MAX_EXPLORE_ELEMENTS,
  appendExploreElement,
  findSelectedExploreElement,
  listExploreElements,
  removeExploreElement
} from '../exploreBuilder'
import {
  K12_PRESETS,
  PRESET_LENSES,
  clonePrescription,
  createBlankPrescription
} from '../presets'
import { analyzeOpticalSystem, auditLensGeometry } from '../raytracer'
import type { OpticalPrescription, OpticalSurface } from '../types'

function preset(id: string): OpticalPrescription {
  const found = [...K12_PRESETS, ...PRESET_LENSES].find((p) => p.id === id)
  if (!found) throw new Error(`Missing preset ${id}`)
  return clonePrescription(found)
}

function flatSinglet(): OpticalPrescription {
  const p = preset('magnifying-glass')
  p.surfaces[0].radius = null
  p.surfaces[1].radius = null
  return p
}

function concaveSinglet(): OpticalPrescription {
  const p = preset('magnifying-glass')
  p.surfaces[0].radius = -85
  p.surfaces[1].radius = 85
  return p
}

function surface(material: string, radius: number | null, thickness: number): OpticalSurface {
  return {
    id: `t-${Math.random().toString(36).slice(2)}`,
    label: material === 'AIR' ? 'Air' : 'Glass',
    radius,
    thickness,
    semiDiameter: 16,
    conic: 0,
    material
  }
}

describe('exploreBuilder: listExploreElements', () => {
  it('returns no elements for a blank bench (lone planar AIR stop)', () => {
    expect(listExploreElements(createBlankPrescription().surfaces)).toEqual([])
    expect(listExploreElements([surface('AIR', null, 100)])).toEqual([])
  })

  it('groups a singlet as one simple element and classifies convex / concave / flat', () => {
    const mag = preset('magnifying-glass')
    const magElements = listExploreElements(mag.surfaces)
    expect(magElements).toHaveLength(1)
    expect(magElements[0]).toMatchObject({
      elementIndex: 0,
      startSurfaceIndex: 0,
      endSurfaceIndex: 1,
      kind: 'convex',
      isSimpleSinglet: true,
      primaryMaterial: 'N-BK7'
    })

    const concave = listExploreElements(concaveSinglet().surfaces)
    expect(concave).toHaveLength(1)
    expect(concave[0].kind).toBe('concave')
    expect(concave[0].isSimpleSinglet).toBe(true)

    const flat = listExploreElements(flatSinglet().surfaces)
    expect(flat).toHaveLength(1)
    expect(flat[0].kind).toBe('flat')
    expect(flat[0].isSimpleSinglet).toBe(true)
  })

  it('groups a cemented doublet as one doublet element spanning 3 surfaces', () => {
    const doublet = preset('achromatic-doublet')
    const elements = listExploreElements(doublet.surfaces)
    expect(elements).toHaveLength(1)
    expect(elements[0]).toMatchObject({
      elementIndex: 0,
      startSurfaceIndex: 0,
      endSurfaceIndex: 2,
      kind: 'doublet',
      isSimpleSinglet: false,
      primaryMaterial: 'N-BK7'
    })
  })

  it('groups the Cooke triplet into its three air-spaced singlet elements', () => {
    const triplet = preset('cooke-triplet')
    const elements = listExploreElements(triplet.surfaces)
    expect(elements).toHaveLength(3)
    expect(elements.map((e) => [e.startSurfaceIndex, e.endSurfaceIndex])).toEqual([
      [0, 1],
      [2, 3],
      [4, 5]
    ])
    expect(elements.map((e) => e.elementIndex)).toEqual([0, 1, 2])
    expect(elements.every((e) => e.isSimpleSinglet)).toBe(true)
    expect(elements.map((e) => e.kind)).toEqual(['convex', 'concave', 'convex'])
    expect(elements.map((e) => e.primaryMaterial)).toEqual(['N-SK16', 'N-F2', 'N-SK16'])
  })

  it('groups a single MIRROR surface as a mirror element and ignores lone air stops', () => {
    const mirror = preset('parabolic-telescope')
    const elements = listExploreElements(mirror.surfaces)
    expect(elements).toHaveLength(1)
    expect(elements[0]).toMatchObject({
      elementIndex: 0,
      startSurfaceIndex: 0,
      endSurfaceIndex: 0,
      kind: 'mirror',
      isSimpleSinglet: false,
      primaryMaterial: 'MIRROR'
    })

    // An air stop followed by a mirror + lens keeps only the optical elements
    const mixed: OpticalSurface[] = [
      surface('AIR', null, 20),
      ...mirror.surfaces,
      surface('N-BK7', 75, 8),
      surface('AIR', -75, 70)
    ]
    const mixedElements = listExploreElements(mixed)
    expect(mixedElements.map((e) => [e.startSurfaceIndex, e.endSurfaceIndex, e.kind])).toEqual([
      [1, 1, 'mirror'],
      [2, 3, 'convex']
    ])
  })
})

describe('exploreBuilder: findSelectedExploreElement', () => {
  it('returns the element containing the selected surface and falls back to the first element', () => {
    const triplet = listExploreElements(preset('cooke-triplet').surfaces)
    expect(findSelectedExploreElement(triplet, 0)?.elementIndex).toBe(0)
    expect(findSelectedExploreElement(triplet, 1)?.elementIndex).toBe(0)
    expect(findSelectedExploreElement(triplet, 2)?.elementIndex).toBe(1)
    expect(findSelectedExploreElement(triplet, 4)?.elementIndex).toBe(2)
    expect(findSelectedExploreElement(triplet, 999)?.elementIndex).toBe(0)
    expect(findSelectedExploreElement([], 0)).toBeNull()
  })
})

describe('exploreBuilder: appendExploreElement', () => {
  it('replaces a blank bench with a biconvex N-BK7 singlet', () => {
    const blank = createBlankPrescription()
    const res = appendExploreElement(blank, 'convex')

    expect(res.added).toBe(true)
    expect(res.limitReached).toBe(false)
    expect(res.selectedSurfaceIndex).toBe(0)
    expect(res.prescription.id).toMatch(/^explorer-custom-\d+$/)
    expect(res.prescription.title).toBe('Custom Optical Bench (1 Element)')
    expect(res.prescription.titleZh).toBe('自由组合光路（1 组元件）')
    expect(res.prescription.surfaces).toHaveLength(2)

    const [front, rear] = res.prescription.surfaces
    expect(front.material).toBe('N-BK7')
    expect(front.radius).toBe(75)
    expect(front.thickness).toBe(8)
    expect(front.isStop).toBe(true)
    expect(rear.material).toBe('AIR')
    expect(rear.radius).toBe(-75)
    expect(rear.thickness).toBe(72)

    const audit = auditLensGeometry(res.prescription.surfaces)
    expect(audit.hasSelfIntersection).toBe(false)
    expect(audit.hasAirCollision).toBe(false)
    const metrics = analyzeOpticalSystem(res.prescription).metrics
    expect(metrics.throughputPct).toBeGreaterThan(90)
    expect(metrics.effl).not.toBeNull()
    expect(metrics.effl!).toBeGreaterThan(60)
    expect(metrics.effl!).toBeLessThan(85)
  })

  it('replaces a blank bench with a parabolic concave mirror', () => {
    const res = appendExploreElement(createBlankPrescription(), 'mirror')
    expect(res.added).toBe(true)
    expect(res.selectedSurfaceIndex).toBe(0)
    expect(res.prescription.surfaces).toHaveLength(1)
    const mirror = res.prescription.surfaces[0]
    expect(mirror).toMatchObject({
      material: 'MIRROR',
      radius: -200,
      conic: -1,
      thickness: -100,
      isStop: true
    })
    expect(mirror.label).toBe('Concave Mirror')
    expect(mirror.semiDiameter).toBeGreaterThanOrEqual(22)

    const metrics = analyzeOpticalSystem(res.prescription).metrics
    expect(metrics.throughputPct).toBe(100)
    expect(metrics.effl).toBeCloseTo(100, 1)
  })

  it('stacks a concave lens behind a convex lens while preserving the first element', () => {
    const base = appendExploreElement(createBlankPrescription(), 'convex').prescription
    const firstElementBefore = listExploreElements(base.surfaces)[0]

    const res = appendExploreElement(base, 'concave')
    expect(res.added).toBe(true)
    expect(res.limitReached).toBe(false)
    expect(res.selectedSurfaceIndex).toBe(2)
    expect(res.prescription.surfaces).toHaveLength(4)
    expect(res.prescription.title).toBe('Custom Optical Bench (2 Elements)')
    expect(res.prescription.titleZh).toBe('自由组合光路（2 组元件）')

    const elements = listExploreElements(res.prescription.surfaces)
    expect(elements).toHaveLength(2)
    expect(elements[0]).toMatchObject({
      elementIndex: 0,
      startSurfaceIndex: 0,
      endSurfaceIndex: 1,
      kind: 'convex',
      isSimpleSinglet: true,
      primaryMaterial: 'N-BK7'
    })
    expect(elements[1]).toMatchObject({
      elementIndex: 1,
      startSurfaceIndex: 2,
      endSurfaceIndex: 3,
      kind: 'concave',
      isSimpleSinglet: true,
      primaryMaterial: 'N-BK7'
    })

    // Original convex element keeps its radii / glass thickness intact
    expect(res.prescription.surfaces[0].radius).toBe(firstElementBefore.kind === 'convex' ? 75 : 75)
    expect(res.prescription.surfaces[0].thickness).toBe(8)
    expect(res.prescription.surfaces[1].radius).toBe(-75)
    // Air gap between element 1 and element 2 is clamped to 12..18 mm
    const airGap = res.prescription.surfaces[1].thickness
    expect(airGap).toBeGreaterThanOrEqual(12)
    expect(airGap).toBeLessThanOrEqual(18)
    // New concave glass thickness is positive
    expect(res.prescription.surfaces[2].thickness).toBe(4)
    expect(res.prescription.surfaces[2].material).toBe('N-BK7')
    // Trailing screen distance is a finite sensible estimate (or fallback 72)
    const screenDist = res.prescription.surfaces[3].thickness
    expect(Number.isFinite(screenDist)).toBe(true)
    expect(screenDist).toBeGreaterThanOrEqual(18)
    expect(screenDist).toBeLessThanOrEqual(220)

    const audit = auditLensGeometry(res.prescription.surfaces)
    expect(audit.hasSelfIntersection).toBe(false)
    expect(audit.hasAirCollision).toBe(false)
    expect(audit.minAirGapMm).not.toBeNull()
    expect(audit.minAirGapMm!).toBeGreaterThan(0)

    const metrics = analyzeOpticalSystem(res.prescription).metrics
    expect(metrics.throughputPct).toBeGreaterThan(85)
    expect(metrics.surfaceCount).toBe(4)
  })

  it('stacks a concave mirror behind a lens with a clean 18..30 mm air gap', () => {
    const base = appendExploreElement(createBlankPrescription(), 'convex').prescription
    const res = appendExploreElement(base, 'mirror')

    expect(res.added).toBe(true)
    expect(res.selectedSurfaceIndex).toBe(2)
    expect(res.prescription.surfaces).toHaveLength(3)
    expect(res.prescription.title).toBe('Custom Optical Bench (2 Elements)')

    const gap = res.prescription.surfaces[1].thickness
    expect(gap).toBeGreaterThanOrEqual(18)
    expect(gap).toBeLessThanOrEqual(30)
    expect(res.prescription.surfaces[2]).toMatchObject({
      material: 'MIRROR',
      radius: -200,
      conic: -1,
      thickness: -100
    })

    const elements = listExploreElements(res.prescription.surfaces)
    expect(elements.map((e) => e.kind)).toEqual(['convex', 'mirror'])

    const audit = auditLensGeometry(res.prescription.surfaces)
    expect(audit.hasSelfIntersection).toBe(false)
    expect(audit.hasAirCollision).toBe(false)

    const metrics = analyzeOpticalSystem(res.prescription).metrics
    expect(metrics.throughputPct).toBeGreaterThan(80)
  })

  it('inserts a lens before a trailing mirror instead of placing glass in negative-thickness space', () => {
    const telescope = preset('parabolic-telescope')
    const res = appendExploreElement(telescope, 'convex')

    expect(res.added).toBe(true)
    expect(res.prescription.surfaces).toHaveLength(3)
    expect(res.selectedSurfaceIndex).toBe(0)
    expect(res.prescription.title).toBe('Custom Optical Bench (2 Elements)')

    const [front, rear, mirror] = res.prescription.surfaces
    // New singlet sits BEFORE the mirror with positive glass thickness
    expect(front.material).toBe('N-BK7')
    expect(front.radius).toBe(75)
    expect(front.thickness).toBe(8)
    expect(rear.material).toBe('AIR')
    expect(rear.radius).toBe(-75)
    expect(rear.thickness).toBe(18)
    // Trailing mirror remains last with its original reflective geometry
    expect(mirror.material).toBe('MIRROR')
    expect(mirror.radius).toBe(-240)
    expect(mirror.thickness).toBe(-120)
    expect(mirror.isStop).toBe(true)

    const elements = listExploreElements(res.prescription.surfaces)
    expect(elements.map((e) => [e.startSurfaceIndex, e.endSurfaceIndex, e.kind])).toEqual([
      [0, 1, 'convex'],
      [2, 2, 'mirror']
    ])

    const audit = auditLensGeometry(res.prescription.surfaces)
    expect(audit.hasSelfIntersection).toBe(false)
    expect(audit.hasAirCollision).toBe(false)

    const metrics = analyzeOpticalSystem(res.prescription).metrics
    expect(metrics.throughputPct).toBeGreaterThan(0)
  })

  it('builds a Cassegrain-style secondary when stacking a mirror onto a mirror', () => {
    const telescope = preset('parabolic-telescope')
    const res = appendExploreElement(telescope, 'mirror')

    expect(res.added).toBe(true)
    expect(res.prescription.surfaces).toHaveLength(2)
    expect(res.selectedSurfaceIndex).toBe(1)

    const [primary, secondary] = res.prescription.surfaces
    expect(primary.material).toBe('MIRROR')
    expect(primary.thickness).toBeLessThan(0)
    expect(primary.thickness).toBe(-36)
    expect(secondary.material).toBe('MIRROR')
    expect(secondary.radius).toBeGreaterThan(0)
    expect(secondary.thickness).toBeGreaterThan(0)
    expect(secondary.semiDiameter).toBe(14)

    expect(listExploreElements(res.prescription.surfaces).map((e) => e.kind)).toEqual(['mirror', 'mirror'])
    const audit = auditLensGeometry(res.prescription.surfaces)
    expect(audit.hasSelfIntersection).toBe(false)
    expect(audit.hasAirCollision).toBe(false)

    const metrics = analyzeOpticalSystem(res.prescription).metrics
    expect(metrics.throughputPct).toBeGreaterThan(0)
  })

  it('transitions a K-12 preset (myopia-eye) into a stacked custom bench without losing its surfaces', () => {
    const myopia = preset('myopia-eye')
    expect(listExploreElements(myopia.surfaces)).toHaveLength(2)
    const originalCount = myopia.surfaces.length

    const res = appendExploreElement(myopia, 'convex')
    expect(res.added).toBe(true)
    expect(res.prescription.surfaces).toHaveLength(originalCount + 2)
    expect(res.prescription.id).toMatch(/^explorer-custom-\d+$/)
    expect(res.prescription.id).not.toBe('myopia-eye')
    expect(res.prescription.title).toBe('Custom Optical Bench (3 Elements)')
    expect(res.prescription.titleZh).toBe('自由组合光路（3 组元件）')
    // Existing myopia eye surfaces are preserved (trailing air gap is clamped to a clean 12..18 mm)
    for (let i = 0; i < originalCount - 1; i++) {
      expect(res.prescription.surfaces[i]).toEqual(myopia.surfaces[i])
    }
    expect(res.prescription.surfaces[originalCount - 1].thickness).toBeGreaterThanOrEqual(12)
    expect(res.prescription.surfaces[originalCount - 1].thickness).toBeLessThanOrEqual(18)
    expect(listExploreElements(res.prescription.surfaces)).toHaveLength(3)

    const audit = auditLensGeometry(res.prescription.surfaces)
    expect(audit.hasSelfIntersection).toBe(false)
    expect(audit.hasAirCollision).toBe(false)
  })

  it('keeps the trailing screen distance estimate when stacking and enforces the 6-element cap', () => {
    let current = createBlankPrescription()
    let selectedIndex = 0
    for (let i = 0; i < MAX_EXPLORE_ELEMENTS; i++) {
      const res = appendExploreElement(current, i % 2 === 0 ? 'convex' : 'concave')
      expect(res.added).toBe(true)
      expect(res.limitReached).toBe(false)
      current = res.prescription
      selectedIndex = res.selectedSurfaceIndex
      expect(selectedIndex).toBeGreaterThanOrEqual(0)
      expect(selectedIndex).toBeLessThan(current.surfaces.length)
      expect(listExploreElements(current.surfaces)).toHaveLength(i + 1)
      const audit = auditLensGeometry(current.surfaces)
      expect(audit.hasSelfIntersection).toBe(false)
      expect(audit.hasAirCollision).toBe(false)
    }
    expect(listExploreElements(current.surfaces)).toHaveLength(MAX_EXPLORE_ELEMENTS)
    expect(current.title).toBe(`Custom Optical Bench (${MAX_EXPLORE_ELEMENTS} Elements)`)

    const blocked = appendExploreElement(current, 'mirror')
    expect(blocked.added).toBe(false)
    expect(blocked.limitReached).toBe(true)
    expect(blocked.selectedSurfaceIndex).toBe(0)
    expect(blocked.prescription).toBe(current)
    expect(listExploreElements(blocked.prescription.surfaces)).toHaveLength(MAX_EXPLORE_ELEMENTS)
  })
})

describe('exploreBuilder: removeExploreElement', () => {
  function threeElementBench(): OpticalPrescription {
    let p = appendExploreElement(createBlankPrescription(), 'convex').prescription
    p = appendExploreElement(p, 'concave').prescription
    p = appendExploreElement(p, 'mirror').prescription
    return p
  }

  it('removes the middle element cleanly and preserves stop + remaining elements', () => {
    const bench = threeElementBench()
    expect(bench.surfaces).toHaveLength(5)
    const elements = listExploreElements(bench.surfaces)
    expect(elements).toHaveLength(3)

    const res = removeExploreElement(bench, elements[1])
    expect(res.prescription.surfaces).toHaveLength(3)
    expect(listExploreElements(res.prescription.surfaces).map((e) => e.kind)).toEqual(['convex', 'mirror'])
    expect(res.prescription.surfaces.some((s) => s.isStop)).toBe(true)
    expect(res.selectedSurfaceIndex).toBe(2)
    expect(res.selectedSurfaceIndex).toBeLessThan(res.prescription.surfaces.length)
    // Custom bench title updates to the remaining count
    expect(res.prescription.title).toBe('Custom Optical Bench (2 Elements)')
    expect(res.prescription.titleZh).toBe('自由组合光路（2 组元件）')

    const audit = auditLensGeometry(res.prescription.surfaces)
    expect(audit.hasSelfIntersection).toBe(false)
    expect(audit.hasAirCollision).toBe(false)
  })

  it('removes the first element and restores a valid stop on a remaining surface', () => {
    const bench = threeElementBench()
    // Remove the stop flag from all surfaces to verify the invariant is repaired
    bench.surfaces = bench.surfaces.map((s) => {
      const { isStop: _isStop, ...rest } = s
      return rest
    })
    const elements = listExploreElements(bench.surfaces)
    expect(elements).toHaveLength(3)

    const res = removeExploreElement(bench, elements[0])
    expect(res.prescription.surfaces).toHaveLength(3)
    expect(listExploreElements(res.prescription.surfaces).map((e) => e.kind)).toEqual(['concave', 'mirror'])
    expect(res.prescription.surfaces.filter((s) => s.isStop)).toHaveLength(1)
    expect(res.prescription.surfaces[0].isStop).toBe(true)
    expect(res.selectedSurfaceIndex).toBe(0)
    expect(res.prescription.title).toBe('Custom Optical Bench (2 Elements)')
  })

  it('removes the last element and restores a sensible trailing screen distance', () => {
    const bench = threeElementBench()
    const elements = listExploreElements(bench.surfaces)
    const res = removeExploreElement(bench, elements[2])
    expect(res.prescription.surfaces).toHaveLength(4)
    expect(listExploreElements(res.prescription.surfaces).map((e) => e.kind)).toEqual(['convex', 'concave'])

    const last = res.prescription.surfaces[res.prescription.surfaces.length - 1]
    expect(last.material).toBe('AIR')
    // Trailing air gap must be a real screen distance (>= 25 mm), not the 18 mm inter-element gap
    expect(last.thickness).toBeGreaterThanOrEqual(25)
    expect(res.prescription.surfaces.some((s) => s.isStop)).toBe(true)
    expect(res.selectedSurfaceIndex).toBeLessThanOrEqual(res.prescription.surfaces.length - 1)
  })

  it('resets to a blank bench when the last optical element is removed', () => {
    const single = appendExploreElement(createBlankPrescription(), 'convex').prescription
    const element = listExploreElements(single.surfaces)[0]
    const res = removeExploreElement(single, element)

    expect(res.selectedSurfaceIndex).toBe(0)
    expect(res.prescription.surfaces).toHaveLength(1)
    expect(res.prescription.surfaces[0].material).toBe('AIR')
    expect(res.prescription.surfaces[0].radius).toBeNull()
    expect(res.prescription.surfaces[0].isStop).toBe(true)
    expect(res.prescription.id).toMatch(/^blank-/)
    expect(listExploreElements(res.prescription.surfaces)).toHaveLength(0)

    // Removing the only mirror also resets to blank
    const mirrorBench = appendExploreElement(createBlankPrescription(), 'mirror').prescription
    const mirrorRes = removeExploreElement(mirrorBench, listExploreElements(mirrorBench.surfaces)[0])
    expect(mirrorRes.selectedSurfaceIndex).toBe(0)
    expect(mirrorRes.prescription.surfaces).toHaveLength(1)
    expect(mirrorRes.prescription.surfaces[0].material).toBe('AIR')
  })

  it('clamps the selected surface index and preserves non-custom preset metadata when removing a non-custom element', () => {
    const triplet = preset('cooke-triplet')
    const elements = listExploreElements(triplet.surfaces)
    const res = removeExploreElement(triplet, elements[2])

    expect(res.prescription.id).toBe('cooke-triplet')
    expect(res.prescription.title).toBe(triplet.title)
    expect(res.prescription.surfaces).toHaveLength(4)
    expect(listExploreElements(res.prescription.surfaces)).toHaveLength(2)
    expect(res.selectedSurfaceIndex).toBe(3)
    expect(res.selectedSurfaceIndex).toBeLessThan(res.prescription.surfaces.length)
    expect(res.prescription.surfaces.some((s) => s.isStop)).toBe(true)
  })
})
