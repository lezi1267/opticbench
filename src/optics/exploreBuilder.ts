import { isGlassMedium } from './glasses'
import { createBlankPrescription } from './presets'
import { analyzeOpticalSystem, auditLensGeometry } from './raytracer'
import { OpticalPrescription, OpticalSurface } from './types'

export const MAX_EXPLORE_ELEMENTS = 6

export type ExploreElementKind = 'convex' | 'concave' | 'mirror'
export type ExploreElementType = 'convex' | 'concave' | 'flat' | 'doublet' | 'mirror'

export interface ExploreOpticalElement {
  /** 0-based index among optical elements (ignores bare air stops) */
  elementIndex: number
  /** First surface index belonging to this element */
  startSurfaceIndex: number
  /** Last surface index belonging to this element (inclusive) */
  endSurfaceIndex: number
  kind: ExploreElementType
  /** True only for a two-surface glass + air singlet */
  isSimpleSinglet: boolean
  primaryMaterial: string
}

export interface AppendExploreElementResult {
  prescription: OpticalPrescription
  selectedSurfaceIndex: number
  added: boolean
  limitReached: boolean
}

export interface RemoveExploreElementResult {
  prescription: OpticalPrescription
  selectedSurfaceIndex: number
}

type CustomBenchMeta = Pick<
  OpticalPrescription,
  'id' | 'title' | 'titleZh' | 'description' | 'descriptionZh' | 'category' | 'source'
>

function curvatureFromRadius(radius: number | null): number {
  if (radius === null || !Number.isFinite(radius) || Math.abs(radius) < 1e-8) return 0
  return 1 / radius
}

let lastElementStamp = 0

/** Monotonic millisecond stamp so rapid consecutive adds/removes never share surface IDs. */
function nextElementStamp(): number {
  const now = Date.now()
  lastElementStamp = now > lastElementStamp ? now : lastElementStamp + 1
  return lastElementStamp
}

function customBenchTitle(count: number): string {
  return `Custom Optical Bench (${count} Element${count === 1 ? '' : 's'})`
}

function customBenchTitleZh(count: number): string {
  return `自由组合光路（${count} 组元件）`
}

function customBenchDescription(count: number): string {
  return `Custom multi-element exploration bench with ${count} optical element${
    count === 1 ? '' : 's'
  } — stack lenses and mirrors, bend each element, and watch rays live.`
}

function customBenchDescriptionZh(count: number): string {
  return `自由组合的多元件光学台（共 ${count} 组元件）：可叠加透镜与反光镜、单独调节每一片镜片，并实时观察光线变化。`
}

function buildCustomMeta(
  prescription: OpticalPrescription,
  count: number,
  now: number
): CustomBenchMeta {
  return {
    id: `explorer-custom-${now}`,
    title: customBenchTitle(count),
    titleZh: customBenchTitleZh(count),
    description: customBenchDescription(count),
    descriptionZh: customBenchDescriptionZh(count),
    category: 'custom',
    source: {
      ...prescription.source,
      fieldAnglesDeg: [...prescription.source.fieldAnglesDeg],
      activeWavelengths: [...prescription.source.activeWavelengths]
    }
  }
}

/**
 * Groups a sequential surface prescription into optical elements:
 * - A standalone MIRROR surface is a mirror element.
 * - One or more consecutive glass surfaces followed by a closing AIR surface form a lens.
 *   Two surfaces => simple singlet; three or more => cemented doublet/triplet.
 * - A lone planar AIR stop (blank bench) is ignored.
 */
export function listExploreElements(surfaces: OpticalSurface[]): ExploreOpticalElement[] {
  const elements: ExploreOpticalElement[] = []
  let i = 0

  while (i < surfaces.length) {
    const surface = surfaces[i]

    if (surface.material === 'MIRROR') {
      elements.push({
        elementIndex: elements.length,
        startSurfaceIndex: i,
        endSurfaceIndex: i,
        kind: 'mirror',
        isSimpleSinglet: false,
        primaryMaterial: 'MIRROR'
      })
      i += 1
      continue
    }

    if (!isGlassMedium(surface.material)) {
      i += 1
      continue
    }

    let lastGlass = i
    while (lastGlass + 1 < surfaces.length && isGlassMedium(surfaces[lastGlass + 1].material)) {
      lastGlass += 1
    }

    // Only an AIR surface closes a refractive element; a following mirror stays its own element.
    let end = lastGlass
    if (lastGlass + 1 < surfaces.length && surfaces[lastGlass + 1].material === 'AIR') {
      end = lastGlass + 1
    }

    const surfaceCount = end - i + 1
    const isSimpleSinglet = surfaceCount === 2 && surfaces[end].material === 'AIR'

    let kind: ExploreElementType
    if (surfaceCount >= 3) {
      kind = 'doublet'
    } else {
      const frontPower = curvatureFromRadius(surfaces[i].radius)
      const rearPower = curvatureFromRadius(surfaces[end].radius)
      const power = frontPower - rearPower
      kind = power > 1e-4 ? 'convex' : power < -1e-4 ? 'concave' : 'flat'
    }

    elements.push({
      elementIndex: elements.length,
      startSurfaceIndex: i,
      endSurfaceIndex: end,
      kind,
      isSimpleSinglet,
      primaryMaterial: surfaces[i].material
    })
    i = end + 1
  }

  return elements
}

export function findSelectedExploreElement(
  elements: ExploreOpticalElement[],
  selectedSurfaceIndex: number
): ExploreOpticalElement | null {
  const hit = elements.find(
    (element) =>
      selectedSurfaceIndex >= element.startSurfaceIndex &&
      selectedSurfaceIndex <= element.endSurfaceIndex
  )
  return hit ?? elements[0] ?? null
}

function buildSingletSurfaces(
  kind: 'convex' | 'concave',
  entrancePupilDiameter: number,
  now: number,
  frontIsStop: boolean
): { front: OpticalSurface; rear: OpticalSurface } {
  const isConvex = kind === 'convex'
  const radiusMagnitude = isConvex ? 75 : 85
  const frontRadius = isConvex ? 75 : -85
  const rearRadius = isConvex ? -75 : 85
  const centerThickness = isConvex ? 8 : 4
  const desiredSemiDiameter = Math.max(18, Math.ceil(entrancePupilDiameter * 0.65))

  let semiDiameter = desiredSemiDiameter
  if (isConvex) {
    // Biconvex lenses have thinner edges: keep a physical edge margin so the glass never self-intersects.
    const edgeMargin = 0.6
    const maxEdgeSag = Math.max(0.25, (centerThickness - edgeMargin) / 2)
    const safeRadius = Math.sqrt(
      Math.max(0, 2 * radiusMagnitude * maxEdgeSag - maxEdgeSag * maxEdgeSag)
    )
    semiDiameter = Math.min(semiDiameter, Math.floor(safeRadius * 10) / 10)
  }

  const make = (sd: number): { front: OpticalSurface; rear: OpticalSurface } => {
    const front: OpticalSurface = {
      id: `explorer-${now}-${kind}-front`,
      label: isConvex ? 'Convex Front' : 'Concave Front',
      radius: frontRadius,
      thickness: centerThickness,
      semiDiameter: sd,
      conic: 0,
      material: 'N-BK7',
      ...(frontIsStop ? { isStop: true } : {}),
      varRadius: true
    }
    const rear: OpticalSurface = {
      id: `explorer-${now}-${kind}-rear`,
      label: isConvex ? 'Convex Rear' : 'Concave Rear',
      radius: rearRadius,
      thickness: 72,
      semiDiameter: sd,
      conic: 0,
      material: 'AIR',
      varRadius: true,
      varThickness: true
    }
    return { front, rear }
  }

  let result = make(semiDiameter)
  // Final audit guard (also covers concave geometries if their edge clearance ever goes negative).
  while (semiDiameter > 12) {
    const audit = auditLensGeometry([result.front, result.rear])
    if (!audit.hasSelfIntersection && !audit.hasAirCollision) break
    semiDiameter = Number((semiDiameter - 0.5).toFixed(1))
    result = make(semiDiameter)
  }
  return result
}

function buildMirrorSurface(
  entrancePupilDiameter: number,
  now: number,
  label: string
): OpticalSurface {
  return {
    id: `explorer-${now}-mirror`,
    label,
    radius: -200,
    thickness: -100,
    semiDiameter: Math.max(22, Math.ceil(entrancePupilDiameter * 0.72)),
    conic: -1,
    material: 'MIRROR',
    varRadius: true,
    varThickness: true,
    varConic: true
  }
}

function buildSecondaryMirrorSurface(now: number): OpticalSurface {
  return {
    id: `explorer-${now}-secondary-mirror`,
    label: 'Convex Mirror',
    radius: 240,
    thickness: 90,
    semiDiameter: 14,
    conic: 0,
    material: 'MIRROR',
    varRadius: true,
    varThickness: true,
    varConic: true
  }
}

function finalizeAppend(
  prescription: OpticalPrescription,
  surfaces: OpticalSurface[],
  selectedSurfaceIndex: number,
  meta: CustomBenchMeta,
  estimateScreenFocus: boolean
): AppendExploreElementResult {
  let nextSurfaces = surfaces

  if (nextSurfaces.length > 0 && !nextSurfaces.some((s) => s.isStop)) {
    nextSurfaces = nextSurfaces.map((s, idx) => (idx === 0 ? { ...s, isStop: true } : s))
  }

  if (estimateScreenFocus && nextSurfaces.length > 0) {
    const lastIdx = nextSurfaces.length - 1
    const last = nextSurfaces[lastIdx]
    if (last.material !== 'MIRROR' && last.thickness >= 0) {
      const candidate: OpticalPrescription = {
        ...prescription,
        ...meta,
        surfaces: nextSurfaces
      }
      const bestFocus = analyzeOpticalSystem(candidate, { fastMode: true }).metrics.bestFocusThickness
      const screenDistance =
        bestFocus !== null && Number.isFinite(bestFocus) && bestFocus >= 18 && bestFocus <= 220
          ? Number(bestFocus.toFixed(1))
          : 72
      nextSurfaces = nextSurfaces.map((s, idx) =>
        idx === lastIdx ? { ...s, thickness: screenDistance } : s
      )
    }
  }

  return {
    prescription: {
      ...prescription,
      ...meta,
      surfaces: nextSurfaces
    },
    selectedSurfaceIndex,
    added: true,
    limitReached: false
  }
}

/**
 * Appends a new optical element to the bench without discarding existing elements.
 * - On a blank bench the lone air stop is replaced by the new element.
 * - On a refractive bench the new element is appended after a clean air gap.
 * - On a bench ending in a mirror, a lens is inserted before the trailing mirror so its
 *   glass thickness stays positive and forward refraction remains physical; a second
 *   mirror becomes a Cassegrain-style secondary that reflects rays back toward +Z.
 */
export function appendExploreElement(
  prescription: OpticalPrescription,
  kind: ExploreElementKind
): AppendExploreElementResult {
  const elements = listExploreElements(prescription.surfaces)
  if (elements.length >= MAX_EXPLORE_ELEMENTS) {
    return {
      prescription,
      selectedSurfaceIndex: 0,
      added: false,
      limitReached: true
    }
  }

  const now = nextElementStamp()
  const epd = prescription.source.entrancePupilDiameter
  const nextCount = elements.length + 1
  const meta = buildCustomMeta(prescription, nextCount, now)

  const isBlank =
    prescription.surfaces.length === 1 &&
    prescription.surfaces[0].material === 'AIR' &&
    prescription.surfaces[0].radius === null

  if (isBlank) {
    if (kind === 'mirror') {
      const mirror: OpticalSurface = {
        ...buildMirrorSurface(epd, now, 'Concave Mirror'),
        isStop: true
      }
      return finalizeAppend(prescription, [mirror], 0, meta, false)
    }
    const { front, rear } = buildSingletSurfaces(kind, epd, now, true)
    return finalizeAppend(prescription, [front, rear], 0, meta, false)
  }

  const surfaces = prescription.surfaces.map((s) => ({ ...s }))
  const lastIdx = surfaces.length - 1
  const lastSurf = surfaces[lastIdx]
  const trailingReflective = lastSurf.material === 'MIRROR' || lastSurf.thickness < 0

  if (!trailingReflective) {
    if (kind === 'mirror') {
      surfaces[lastIdx] = {
        ...lastSurf,
        thickness: Math.min(Math.max(18, lastSurf.thickness), 30)
      }
      surfaces.push(buildMirrorSurface(epd, now, 'Concave Mirror'))
      return finalizeAppend(prescription, surfaces, surfaces.length - 1, meta, false)
    }

    surfaces[lastIdx] = {
      ...lastSurf,
      thickness: Math.min(Math.max(12, lastSurf.thickness), 18)
    }
    const { front, rear } = buildSingletSurfaces(kind, epd, now, false)
    const insertIdx = surfaces.length
    surfaces.push(front, rear)
    return finalizeAppend(prescription, surfaces, insertIdx, meta, true)
  }

  // Trailing reflective branch: never place positive-thickness glass in the backward (-Z) space.
  if (kind !== 'mirror') {
    const last = surfaces[surfaces.length - 1]

    if (last.material === 'MIRROR' && last.thickness > 0) {
      // A secondary mirror with positive thickness sends the beam forward (+Z), so a
      // relay/corrector lens can be appended after it with a clean positive air gap.
      surfaces[surfaces.length - 1] = { ...last, thickness: Math.min(Math.max(14, last.thickness), 24) }
      const { front, rear } = buildSingletSurfaces(kind, epd, now, false)
      const insertIdx = surfaces.length
      surfaces.push(front, rear)
      return finalizeAppend(prescription, surfaces, insertIdx, meta, true)
    }

    // Insert before the trailing mirror so the glass keeps positive thickness and the beam
    // refracts forward into the mirror (e.g. a corrector lens in front of a telescope mirror).
    let mirrorIdx = surfaces.length - 1
    while (mirrorIdx > 0 && surfaces[mirrorIdx - 1].material === 'MIRROR') {
      mirrorIdx -= 1
    }
    const { front, rear } = buildSingletSurfaces(kind, epd, now, false)
    rear.thickness = 18
    if (mirrorIdx > 0) {
      surfaces[mirrorIdx - 1] = { ...surfaces[mirrorIdx - 1], thickness: 14 }
    }
    surfaces.splice(mirrorIdx, 0, front, rear)
    return finalizeAppend(prescription, surfaces, mirrorIdx, meta, false)
  }

  // Adding a mirror behind an existing mirror:
  // - primary (outgoing beam travels -Z): build a Cassegrain-like convex secondary that
  //   reflects the beam forward (+Z) with a positive image distance.
  // - secondary/tertiary (outgoing beam travels +Z): build a concave tertiary that reflects
  //   the beam back toward -Z with a negative image distance.
  const lastMirror = surfaces[surfaces.length - 1]
  if (lastMirror.thickness < 0) {
    surfaces[surfaces.length - 1] = { ...lastMirror, thickness: -36 }
    surfaces.push(buildSecondaryMirrorSurface(now))
    return finalizeAppend(prescription, surfaces, surfaces.length - 1, meta, false)
  }

  surfaces[surfaces.length - 1] = {
    ...lastMirror,
    thickness: Math.min(Math.max(18, lastMirror.thickness), 36)
  }
  const tertiary: OpticalSurface = {
    ...buildMirrorSurface(epd, now, 'Concave Mirror'),
    thickness: -90,
    semiDiameter: Math.min(22, Math.max(14, Math.ceil(epd * 0.5)))
  }
  surfaces.push(tertiary)
  return finalizeAppend(prescription, surfaces, surfaces.length - 1, meta, false)
}

/**
 * Removes one optical element while preserving all other elements and a valid stop / screen distance.
 */
export function removeExploreElement(
  prescription: OpticalPrescription,
  element: ExploreOpticalElement
): RemoveExploreElementResult {
  const start = Math.max(0, element.startSurfaceIndex)
  const end = Math.min(prescription.surfaces.length - 1, element.endSurfaceIndex)
  const remaining = prescription.surfaces
    .filter((_, idx) => idx < start || idx > end)
    .map((s) => ({ ...s }))

  if (remaining.length === 0) {
    return { prescription: createBlankPrescription(), selectedSurfaceIndex: 0 }
  }

  const remainingElements = listExploreElements(remaining)
  if (remainingElements.length === 0) {
    return { prescription: createBlankPrescription(), selectedSurfaceIndex: 0 }
  }

  if (!remaining.some((s) => s.isStop)) {
    remaining[0] = { ...remaining[0], isStop: true }
  }

  const lastIdx = remaining.length - 1
  const last = remaining[lastIdx]
  if (last.material === 'MIRROR') {
    if (last.thickness > -20) {
      remaining[lastIdx] = { ...last, thickness: -100 }
    }
  } else if (last.thickness < 25) {
    remaining[lastIdx] = { ...last, thickness: 72 }
  }

  const isCustomBench =
    prescription.id.startsWith('explorer-custom-') ||
    prescription.title.startsWith('Custom Optical Bench')
  const meta: Partial<CustomBenchMeta> = isCustomBench
    ? buildCustomMeta(prescription, remainingElements.length, nextElementStamp())
    : {}

  const nextPrescription: OpticalPrescription = {
    ...prescription,
    ...meta,
    source: {
      ...prescription.source,
      fieldAnglesDeg: [...prescription.source.fieldAnglesDeg],
      activeWavelengths: [...prescription.source.activeWavelengths]
    },
    surfaces: remaining
  }

  const selectedSurfaceIndex = Math.max(0, Math.min(start, remaining.length - 1))
  return { prescription: nextPrescription, selectedSurfaceIndex }
}
