import { getRefractiveIndex, isGlassMedium } from './glasses'
import {
  MtfAnalysis,
  MtfFieldCurve,
  OpticalMetrics,
  OpticalPrescription,
  OpticalSurface,
  RayFanSample,
  RayPoint,
  SpotSample,
  SystemAnalysis,
  TracedRay,
  Vec3,
  WAVELENGTHS,
  WavelengthId
} from './types'

const EPS = 1e-11

export interface SurfaceClearance {
  surfaceIndex: number
  isGlass: boolean
  centerThicknessMm: number
  edgeClearanceMm: number | null
  minClearanceMm: number | null
  invalidSag: boolean
}

export interface GeometryAudit {
  clearances: SurfaceClearance[]
  hasSelfIntersection: boolean
  hasAirCollision: boolean
  minGlassEdgeMm: number | null
  minAirGapMm: number | null
}

/**
 * Physical manufacturability audit (Zemax MNEG / MNCA equivalent):
 * Checks every glass element's edge thickness and every internal air gap's edge clearance
 * across radial zones up to clear semi-diameter to detect self-intersecting ("bowtie") lenses
 * or mid-air element collisions.
 */
export function auditLensGeometry(surfaces: OpticalSurface[]): GeometryAudit {
  const clearances: SurfaceClearance[] = []
  let hasSelfIntersection = false
  let hasAirCollision = false
  let minGlassEdgeMm: number | null = null
  let minAirGapMm: number | null = null

  const zones = [0, 0.35, 0.65, 0.85, 1.0]

  for (let i = 0; i < surfaces.length - 1; i++) {
    const s = surfaces[i]
    const next = surfaces[i + 1]
    // Skip reflective backward spaces (negative thickness after a mirror)
    if (s.material === 'MIRROR' || s.thickness < 0) continue

    const isGlass = isGlassMedium(s.material)
    const rCommon = Math.min(s.semiDiameter, next.semiDiameter)
    const sagCurFull = surfaceSag(s.radius, s.conic, s.semiDiameter)
    const sagNextFull = surfaceSag(next.radius, next.conic, next.semiDiameter)
    let invalidSag = sagCurFull === null || sagNextFull === null

    let minGap = s.thickness
    let edgeGap: number | null = null

    for (const frac of zones) {
      const r = rCommon * frac
      const z1 = surfaceSag(s.radius, s.conic, r)
      const z2 = surfaceSag(next.radius, next.conic, r)
      if (z1 === null || z2 === null) {
        invalidSag = true
        continue
      }
      const gap = s.thickness + z2 - z1
      if (gap < minGap) minGap = gap
      if (frac === 1.0) edgeGap = gap
    }

    clearances.push({
      surfaceIndex: i,
      isGlass,
      centerThicknessMm: s.thickness,
      edgeClearanceMm: edgeGap,
      minClearanceMm: invalidSag && edgeGap === null ? null : minGap,
      invalidSag
    })

    if (isGlass) {
      if (invalidSag || minGap <= 0) hasSelfIntersection = true
      if (minGlassEdgeMm === null || minGap < minGlassEdgeMm) minGlassEdgeMm = minGap
    } else {
      if (minGap <= 0) hasAirCollision = true
      if (minAirGapMm === null || minGap < minAirGapMm) minAirGapMm = minGap
    }
  }

  return {
    clearances,
    hasSelfIntersection,
    hasAirCollision,
    minGlassEdgeMm,
    minAirGapMm
  }
}

export function getSurfacePositions(surfaces: OpticalSurface[]): {
  surfaceZ: number[]
  imagePlaneZ: number
} {
  const surfaceZ: number[] = []
  let z = 0
  for (let i = 0; i < surfaces.length; i++) {
    surfaceZ.push(z)
    z += surfaces[i].thickness
  }
  return { surfaceZ, imagePlaneZ: z }
}

/**
 * Exact sag z(r) for a spherical or conic optical surface centered at vertex (0,0,0).
 */
export function surfaceSag(radius: number | null, conic: number, r: number): number | null {
  if (radius === null || !Number.isFinite(radius) || Math.abs(radius) > 1e8) return 0
  const c = 1 / radius
  const disc = 1 - (1 + conic) * c * c * r * r
  if (disc < 0) return null
  return (c * r * r) / (1 + Math.sqrt(disc))
}

export interface FindHitOpticalSurfaceParams {
  worldZ: number
  worldY: number
  surfaces: OpticalSurface[]
  surfaceZ: number[]
  zToleranceMm: number
  yPaddingMm?: number
}

/**
 * Screen-space hit test against sag-aware optical surfaces.
 * For each surface, compares the pointer's world Z with the actual sagged surface Z at the
 * pointer's clamped radial height so curved lenses and parabolic mirrors can be clicked near their rim.
 * Returns the closest surface index within zToleranceMm, or -1. Ties resolve to the earlier surface.
 */
export function findHitOpticalSurface(params: FindHitOpticalSurfaceParams): number {
  const { worldZ, worldY, surfaces, surfaceZ, zToleranceMm, yPaddingMm = 0 } = params
  if (!Number.isFinite(worldZ) || !Number.isFinite(worldY) || !Number.isFinite(zToleranceMm)) return -1

  let bestIdx = -1
  let bestDist = Infinity

  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i]
    const zVertex = surfaceZ[i]
    if (zVertex === undefined || !Number.isFinite(zVertex)) continue
    if (Math.abs(worldY) > s.semiDiameter + yPaddingMm) continue
    const clampedY = Math.min(Math.abs(worldY), s.semiDiameter)
    const sag = surfaceSag(s.radius, s.conic, clampedY) ?? 0
    const surfZAtY = zVertex + sag
    const dist = Math.abs(worldZ - surfZAtY)
    if (dist > zToleranceMm) continue
    if (dist < bestDist - 1e-12) {
      bestDist = dist
      bestIdx = i
    }
  }

  return bestIdx
}

function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z)
  if (len < EPS) return { x: 0, y: 0, z: 1 }
  return { x: v.x / len, y: v.y / len, z: v.z / len }
}

function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

/**
 * Exact 3D intersection of ray P(t) = origin + t * dir with conic surface at vertexZ:
 *   F(x, y, z) = c*(x^2 + y^2) + c*(1+k)*z^2 - 2*z = 0 (in local vertex coords)
 * Uses Spencer-Murty vertex-sheet criterion 1 - (1+k)*c*z >= 0 so we never snap to the back hemisphere.
 */
function intersectConicSurface(
  origin: Vec3,
  dir: Vec3,
  vertexZ: number,
  radius: number | null,
  conic: number
): { t: number; point: Vec3; normal: Vec3 } | null {
  const px = origin.x
  const py = origin.y
  const pz = origin.z - vertexZ

  const isFlat = radius === null || !Number.isFinite(radius) || Math.abs(radius) > 1e8
  if (isFlat) {
    if (Math.abs(dir.z) < EPS) return null
    const t = -pz / dir.z
    const point: Vec3 = {
      x: origin.x + t * dir.x,
      y: origin.y + t * dir.y,
      z: vertexZ
    }
    const normal: Vec3 = dir.z >= 0 ? { x: 0, y: 0, z: -1 } : { x: 0, y: 0, z: 1 }
    return { t, point, normal }
  }

  const c = 1 / radius
  const kp1 = 1 + conic
  const A = c * (dir.x * dir.x + dir.y * dir.y + kp1 * dir.z * dir.z)
  const B = 2 * (c * (px * dir.x + py * dir.y + kp1 * pz * dir.z) - dir.z)
  const C = c * (px * px + py * py + kp1 * pz * pz) - 2 * pz

  let t: number | null = null

  if (Math.abs(A) < 1e-13) {
    if (Math.abs(B) < EPS) return null
    t = -C / B
  } else {
    const disc = B * B - 4 * A * C
    if (disc < 0) return null
    const sqrtDisc = Math.sqrt(Math.max(0, disc))

    // Numerically stable quadratic roots
    const q = -0.5 * (B + (B >= 0 ? sqrtDisc : -sqrtDisc))
    const candidates: number[] = []
    if (Math.abs(q) > EPS) {
      candidates.push(q / A)
      candidates.push(C / q)
    } else {
      candidates.push((-B + sqrtDisc) / (2 * A))
      candidates.push((-B - sqrtDisc) / (2 * A))
    }

    // Filter to the front vertex sheet of the conic: 1 - (1+k)*c*zLocal >= -1e-9
    const valid = candidates.filter((cand) => {
      if (!Number.isFinite(cand)) return false
      const zLocal = pz + cand * dir.z
      return 1 - kp1 * c * zLocal >= -1e-7
    })

    if (valid.length === 0) return null
    if (valid.length === 1) {
      t = valid[0]
    } else {
      // Pick the sheet intersection closest to the vertex plane / smallest |zLocal|
      valid.sort((t1, t2) => Math.abs(pz + t1 * dir.z) - Math.abs(pz + t2 * dir.z))
      t = valid[0]
    }
  }

  if (t === null || !Number.isFinite(t)) return null

  const lx = px + t * dir.x
  const ly = py + t * dir.y
  const lz = pz + t * dir.z

  // Gradient of F(x, y, z) = c*(x^2 + y^2) + c*(1+k)*z^2 - 2*z
  let normal = normalize3({
    x: c * lx,
    y: c * ly,
    z: c * kp1 * lz - 1
  })

  // Orient normal to oppose incoming ray direction (dot(dir, normal) < 0)
  if (dot3(dir, normal) > 0) {
    normal = { x: -normal.x, y: -normal.y, z: -normal.z }
  }

  return {
    t,
    point: { x: lx, y: ly, z: vertexZ + lz },
    normal
  }
}

/**
 * Exact paraxial ABCD ray trace for EFFL and BFL at a single wavelength.
 * Uses signed refractive index convention (n flips sign upon reflection).
 */
export function computeParaxialProperties(
  surfaces: OpticalSurface[],
  wavelength: WavelengthId
): {
  effl: number | null
  bfl: number | null
  paraxialFocusZ: number | null
  lastDirSign: number
} {
  if (surfaces.length === 0) {
    return { effl: null, bfl: null, paraxialFocusZ: null, lastDirSign: 1 }
  }

  const { surfaceZ } = getSurfacePositions(surfaces)

  // Trace paraxial marginal ray at height y = 1, slope u = 0 in air (n = +1)
  let y = 1.0
  let u = 0.0
  let nCur = 1.0
  let dirSign = 1

  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i]
    const c = s.radius !== null && Number.isFinite(s.radius) && Math.abs(s.radius) < 1e8 ? 1 / s.radius : 0

    if (s.material === 'MIRROR') {
      const nNext = -nCur
      // Paraxial refraction/reflection equation: n'*u' = n*u - y*(n' - n)*c
      u = (nCur * u - y * (nNext - nCur) * c) / nNext
      nCur = nNext
      dirSign = -dirSign
    } else {
      const nMag = getRefractiveIndex(s, wavelength)
      const nNext = dirSign * nMag
      u = (nCur * u - y * (nNext - nCur) * c) / nNext
      nCur = nNext
    }

    // Transfer to next surface vertex (except after last surface)
    if (i < surfaces.length - 1) {
      y = y + s.thickness * u
    }
  }

  if (Math.abs(u) < 1e-9) {
    return { effl: null, bfl: null, paraxialFocusZ: null, lastDirSign: dirSign }
  }

  // Distance from last surface vertex to paraxial focus along z
  const bfl = -y / u
  const lastVertexZ = surfaceZ[surfaces.length - 1]
  const paraxialFocusZ = lastVertexZ + bfl
  // Effective focal length: f = -y0 / (dirSign * u_final) so a converging lens OR concave mirror has positive EFFL
  const effl = -1.0 / (dirSign * u)

  return { effl, bfl, paraxialFocusZ, lastDirSign: dirSign }
}

/**
 * Compute entrance pupil axial position (relative to surface 0 vertex) so off-axis chief rays aim cleanly through the stop.
 */
function findStopAimZ(surfaces: OpticalSurface[], surfaceZ: number[]): number {
  const stopIdx = surfaces.findIndex((s) => s.isStop)
  if (stopIdx <= 0) return 0
  return surfaceZ[stopIdx]
}

/**
 * Trace one exact 3D skew ray through the entire optical prescription up to the image plane.
 */
export function traceSingleRay(
  prescription: OpticalPrescription,
  surfaceZ: number[],
  imagePlaneZ: number,
  wavelength: WavelengthId,
  fieldIndex: number,
  fieldAngleDeg: number,
  pupilX: number,
  pupilY: number
): TracedRay {
  const surfaces = prescription.surfaces
  const epRadius = prescription.source.entrancePupilDiameter / 2
  const thetaRad = (fieldAngleDeg * Math.PI) / 180

  const dir0 = normalize3({
    x: 0,
    y: Math.sin(thetaRad),
    z: Math.cos(thetaRad)
  })

  // Launch plane is positioned nicely upstream of surface 0 for clean visual entry
  const launchMargin = Math.max(18, epRadius * 1.1)
  const zStart = (surfaceZ[0] ?? 0) - launchMargin
  const stopZ = findStopAimZ(surfaces, surfaceZ)

  // Aim ray so that at z = stopZ (approx entrance pupil), unrefracted ray passes through (pupilX * epRadius, pupilY * epRadius)
  const targetX = pupilX * epRadius
  const targetY = pupilY * epRadius
  const dzAim = stopZ - zStart
  const origin0: Vec3 = {
    x: targetX - (dir0.x / dir0.z) * dzAim,
    y: targetY - (dir0.y / dir0.z) * dzAim,
    z: zStart
  }

  const points: RayPoint[] = [{ x: origin0.x, y: origin0.y, z: origin0.z, surfaceIndex: -1 }]

  let pos = origin0
  let dir = dir0
  let nCurrent = 1.0

  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i]
    const hit = intersectConicSurface(pos, dir, surfaceZ[i], s.radius, s.conic)
    if (!hit) {
      return {
        wavelength,
        fieldIndex,
        fieldAngleDeg,
        pupilX,
        pupilY,
        points,
        status: 'missed',
        clippedAtSurface: i,
        finalDir: dir
      }
    }

    const rHit = Math.hypot(hit.point.x, hit.point.y)
    const cosI = Math.min(1, Math.max(-1, -dot3(dir, hit.normal)))
    const incDeg = (Math.acos(Math.max(0, cosI)) * 180) / Math.PI

    if (rHit > s.semiDiameter + 1e-6) {
      points.push({
        x: hit.point.x,
        y: hit.point.y,
        z: hit.point.z,
        surfaceIndex: i,
        incidenceAngleDeg: incDeg
      })
      return {
        wavelength,
        fieldIndex,
        fieldAngleDeg,
        pupilX,
        pupilY,
        points,
        status: 'vignetted',
        clippedAtSurface: i,
        finalDir: dir
      }
    }

    if (s.material === 'MIRROR') {
      // Exact 3D reflection: D' = D - 2*(D·N)*N
      const dDotN = dot3(dir, hit.normal)
      const nextDir = normalize3({
        x: dir.x - 2 * dDotN * hit.normal.x,
        y: dir.y - 2 * dDotN * hit.normal.y,
        z: dir.z - 2 * dDotN * hit.normal.z
      })
      points.push({
        x: hit.point.x,
        y: hit.point.y,
        z: hit.point.z,
        surfaceIndex: i,
        incidenceAngleDeg: incDeg,
        refractedAngleDeg: incDeg
      })
      pos = hit.point
      dir = nextDir
      // Medium refractive index magnitude stays unchanged in reflective space
    } else {
      const nNext = getRefractiveIndex(s, wavelength)
      const mu = nCurrent / nNext
      const sin2T = mu * mu * Math.max(0, 1 - cosI * cosI)

      if (sin2T > 1.0) {
        points.push({
          x: hit.point.x,
          y: hit.point.y,
          z: hit.point.z,
          surfaceIndex: i,
          incidenceAngleDeg: incDeg
        })
        return {
          wavelength,
          fieldIndex,
          fieldAngleDeg,
          pupilX,
          pupilY,
          points,
          status: 'tir',
          clippedAtSurface: i,
          finalDir: dir
        }
      }

      const cosT = Math.sqrt(Math.max(0, 1 - sin2T))
      const factor = mu * cosI - cosT
      const nextDir = normalize3({
        x: mu * dir.x + factor * hit.normal.x,
        y: mu * dir.y + factor * hit.normal.y,
        z: mu * dir.z + factor * hit.normal.z
      })
      const refDeg = (Math.acos(Math.min(1, cosT)) * 180) / Math.PI

      points.push({
        x: hit.point.x,
        y: hit.point.y,
        z: hit.point.z,
        surfaceIndex: i,
        incidenceAngleDeg: incDeg,
        refractedAngleDeg: refDeg
      })

      pos = hit.point
      dir = nextDir
      nCurrent = nNext
    }
  }

  // Intersect flat image plane at z = imagePlaneZ
  if (Math.abs(dir.z) > EPS) {
    const tImg = (imagePlaneZ - pos.z) / dir.z
    if (Number.isFinite(tImg) && Math.abs(tImg) < 50000) {
      points.push({
        x: pos.x + tImg * dir.x,
        y: pos.y + tImg * dir.y,
        z: imagePlaneZ,
        surfaceIndex: surfaces.length
      })
    }
  }

  return {
    wavelength,
    fieldIndex,
    fieldAngleDeg,
    pupilX,
    pupilY,
    points,
    status: 'ok',
    finalDir: dir
  }
}

/**
 * Full real-time optical system evaluation:
 *   1. 2D meridional ray fan for canvas visualization
 *   2. Exact paraxial EFFL, BFL, F/#, NA, Airy radius, LCA
 *   3. Real marginal ray LSA
 *   4. 2D hexapolar/grid pupil sampling for exact RMS spot radius & Spot Diagram
 *   5. Transverse Ray Aberration Fan Δy'(py)
 *   6. Analytic best-focus image plane distance
 */
export function analyzeOpticalSystem(
  prescription: OpticalPrescription,
  options?: { fastMode?: boolean }
): SystemAnalysis {
  const { surfaces, source } = prescription
  const { surfaceZ, imagePlaneZ } = getSurfacePositions(surfaces)
  const activeWavelengths = source.activeWavelengths.length > 0 ? source.activeWavelengths : (['d'] as WavelengthId[])
  const fields = source.fieldAnglesDeg.length > 0 ? source.fieldAnglesDeg : [0]

  // 1. Paraxial properties at d, F, C
  const paraxD = computeParaxialProperties(surfaces, 'd')
  const paraxF = computeParaxialProperties(surfaces, 'F')
  const paraxC = computeParaxialProperties(surfaces, 'C')

  const effl = paraxD.effl
  const bfl = paraxD.bfl
  const fNumber = effl !== null && source.entrancePupilDiameter > 0 ? Math.abs(effl) / source.entrancePupilDiameter : null
  const na = fNumber !== null && fNumber > 0 ? 1 / (2 * fNumber) : null
  const airyRadiusUm = fNumber !== null ? 1.22 * (WAVELENGTHS.d.nm / 1000) * fNumber : null

  // Longitudinal Chromatic Aberration (C focus minus F focus, mm)
  const lcaMm =
    paraxC.paraxialFocusZ !== null && paraxF.paraxialFocusZ !== null
      ? paraxC.paraxialFocusZ - paraxF.paraxialFocusZ
      : null

  // Real marginal ray LSA at d-line (on-axis ray at pupilY = 0.96)
  let lsaMm: number | null = null
  const marginalRay = traceSingleRay(prescription, surfaceZ, imagePlaneZ, 'd', 0, 0, 0, 0.96)
  if (marginalRay.status === 'ok' && marginalRay.points.length >= 2 && paraxD.paraxialFocusZ !== null) {
    const pLastOptical = marginalRay.points[marginalRay.points.length - 2]
    const dFinal = marginalRay.finalDir
    if (Math.abs(dFinal.y) > 1e-8) {
      const zMarginalCross = pLastOptical.z - (pLastOptical.y * dFinal.z) / dFinal.y
      lsaMm = zMarginalCross - paraxD.paraxialFocusZ
    }
  }

  // 2. 2D layout rays (meridional fan)
  const rays2D: TracedRay[] = []
  const rayCount = Math.max(3, Math.min(25, source.rayCount))
  if (!options?.fastMode) {
    for (let fi = 0; fi < fields.length; fi++) {
      const angle = fields[fi]
      for (const wl of activeWavelengths) {
        for (let r = 0; r < rayCount; r++) {
          const py = rayCount === 1 ? 0 : -1 + (2 * r) / (rayCount - 1)
          rays2D.push(traceSingleRay(prescription, surfaceZ, imagePlaneZ, wl, fi, angle, 0, py * 0.96))
        }
      }
    }
  }

  // 3. 2D Pupil grid sampling for Spot Diagram, RMS spot radius & Best Focus computation
  const gridRadius = options?.fastMode ? 3 : 5
  const pupilCoords: Array<{ px: number; py: number }> = []
  for (let gx = -gridRadius; gx <= gridRadius; gx++) {
    for (let gy = -gridRadius; gy <= gridRadius; gy++) {
      const px = (gx / gridRadius) * 0.96
      const py = (gy / gridRadius) * 0.96
      if (px * px + py * py <= 0.96 * 0.96 + 1e-6) {
        pupilCoords.push({ px, py })
      }
    }
  }

  const spotSamples: SpotSample[] = []
  const centroidYUmByField: number[] = []
  const rmsUmByField: number[] = []
  let totalTraced = 0
  let totalOk = 0

  // For analytic best focus (on-axis rays minimizing sum of squared transverse errors)
  let bestFocusNum = 0
  let bestFocusDen = 0

  let onAxisRms = 9999
  let maxOffAxisRms: number | null = null

  for (let fi = 0; fi < fields.length; fi++) {
    const angle = fields[fi]
    const fieldHits: Array<{ xMm: number; yMm: number; wl: WavelengthId }> = []

    for (const wl of activeWavelengths) {
      for (const { px, py } of pupilCoords) {
        totalTraced++
        const ray = traceSingleRay(prescription, surfaceZ, imagePlaneZ, wl, fi, angle, px, py)
        if (ray.status === 'ok' && ray.points.length >= 2) {
          totalOk++
          const pImg = ray.points[ray.points.length - 1]
          fieldHits.push({ xMm: pImg.x, yMm: pImg.y, wl })

          if (fi === 0 && Math.abs(ray.finalDir.z) > 1e-6) {
            // Exact least-squares axial shift dz minimizing sum((x + sx*dz)^2 + (y + sy*dz)^2)
            const sx = ray.finalDir.x / ray.finalDir.z
            const sy = ray.finalDir.y / ray.finalDir.z
            const w = WAVELENGTHS[wl].weight
            bestFocusNum += w * (pImg.x * sx + pImg.y * sy)
            bestFocusDen += w * (sx * sx + sy * sy)
          }
        }
      }
    }

    if (fieldHits.length === 0) {
      centroidYUmByField.push(0)
      rmsUmByField.push(9999)
      if (fi === 0) onAxisRms = 9999
      else maxOffAxisRms = Math.max(maxOffAxisRms ?? 0, 9999)
      continue
    }

    // Centroid (chief reference) for this field
    let sumX = 0
    let sumY = 0
    for (const h of fieldHits) {
      sumX += h.xMm
      sumY += h.yMm
    }
    const cx = sumX / fieldHits.length
    const cy = sumY / fieldHits.length
    centroidYUmByField.push(cy * 1000)

    let sumR2 = 0
    for (const h of fieldHits) {
      const dxUm = (h.xMm - cx) * 1000
      const dyUm = (h.yMm - cy) * 1000
      sumR2 += dxUm * dxUm + dyUm * dyUm
      if (!options?.fastMode) {
        spotSamples.push({ xUm: dxUm, yUm: dyUm, wavelength: h.wl, fieldIndex: fi })
      }
    }
    const rmsUm = Math.sqrt(sumR2 / fieldHits.length)
    rmsUmByField.push(Number.isFinite(rmsUm) ? rmsUm : 9999)
    if (fi === 0) {
      onAxisRms = rmsUm
    } else {
      maxOffAxisRms = maxOffAxisRms === null ? rmsUm : Math.max(maxOffAxisRms, rmsUm)
    }
  }

  // Analytic best-focus last thickness
  let bestFocusThickness: number | null = null
  if (surfaces.length > 0 && bestFocusDen > 1e-10) {
    const dzOpt = -bestFocusNum / bestFocusDen
    const candidate = surfaces[surfaces.length - 1].thickness + dzOpt
    if (Number.isFinite(candidate) && Math.abs(candidate) < 5000) {
      bestFocusThickness = candidate
    }
  }

  // 4. Transverse Ray Aberration Fan Δy'(py) for primary field (and first off-axis field)
  const rayFan: RayFanSample[] = []
  if (!options?.fastMode) {
    const fanSteps = 21
    for (let fi = 0; fi < fields.length; fi++) {
      const angle = fields[fi]
      // Chief ray reference at d-line
      const chiefD = traceSingleRay(prescription, surfaceZ, imagePlaneZ, 'd', fi, angle, 0, 0)
      const chiefY =
        chiefD.status === 'ok' && chiefD.points.length > 0
          ? chiefD.points[chiefD.points.length - 1].y
          : (centroidYUmByField[fi] ?? 0) / 1000

      for (const wl of activeWavelengths) {
        for (let k = 0; k < fanSteps; k++) {
          const py = -0.96 + (1.92 * k) / (fanSteps - 1)
          const r = traceSingleRay(prescription, surfaceZ, imagePlaneZ, wl, fi, angle, 0, py)
          if (r.status === 'ok' && r.points.length > 0) {
            const yImg = r.points[r.points.length - 1].y
            rayFan.push({
              pupilPy: py / 0.96,
              deltaYUm: (yImg - chiefY) * 1000,
              wavelength: wl,
              fieldIndex: fi
            })
          }
        }
      }
    }
  }

  const totalTrackMm =
    surfaces.length === 0 ? 0 : Math.abs(imagePlaneZ - (surfaceZ[0] ?? 0))

  const metrics: OpticalMetrics = {
    effl,
    bfl,
    fNumber,
    na,
    rmsSpotUm: Number.isFinite(onAxisRms) ? onAxisRms : 9999,
    offAxisRmsSpotUm: maxOffAxisRms,
    airyRadiusUm,
    lsaMm,
    lcaMm,
    totalTrackMm,
    throughputPct: totalTraced > 0 ? (totalOk / totalTraced) * 100 : 0,
    imagePlaneZ,
    paraxialFocusZ: paraxD.paraxialFocusZ,
    bestFocusThickness,
    surfaceCount: surfaces.length
  }

  return {
    surfaceZ,
    rays2D,
    metrics,
    spotSamples,
    rayFan,
    centroidYUmByField,
    rmsUmByField
  }
}

/**
 * Exact incoherent circular-aperture Diffraction-Limit MTF:
 *   MTF_diff(ν) = (2/π) * (arccos(ν/ν_c) - (ν/ν_c) * sqrt(1 - (ν/ν_c)^2))
 */
export function diffractionMtfAt(freqLpMm: number, cutoffLpMm: number): number {
  if (freqLpMm <= 0) return 1
  if (!Number.isFinite(cutoffLpMm) || cutoffLpMm <= 0) return 0
  const s = freqLpMm / cutoffLpMm
  if (s >= 1) return 0
  return (2 / Math.PI) * (Math.acos(s) - s * Math.sqrt(Math.max(0, 1 - s * s)))
}

/**
 * Diffraction-Bounded Polychromatic Geometric MTF (Tangential & Sagittal) computed directly from
 * the 3D ray-traced spot diagram PSF via 1D Fourier transforms along Y (Tangential) and X (Sagittal),
 * bounded by the exact circular-aperture diffraction MTF envelope.
 */
export function computeMtfAnalysis(
  prescription: OpticalPrescription,
  analysis: SystemAnalysis,
  maxFreqLpMm = 100,
  steps = 40
): MtfAnalysis {
  const fNum = analysis.metrics.fNumber
  const activeWls =
    prescription.source.activeWavelengths.length > 0 ? prescription.source.activeWavelengths : (['d'] as WavelengthId[])
  // Weighted mean wavelength in mm
  let wSum = 0
  let lamSum = 0
  for (const wl of activeWls) {
    const spec = WAVELENGTHS[wl]
    wSum += spec.weight
    lamSum += spec.weight * (spec.nm * 1e-6)
  }
  const lambdaMm = wSum > 0 ? lamSum / wSum : WAVELENGTHS.d.nm * 1e-6
  const cutoffLpMm = fNum !== null && Number.isFinite(fNum) && fNum > 0 ? 1 / (lambdaMm * fNum) : null

  const frequenciesLpMm: number[] = []
  const diffractionLimit: number[] = []
  for (let i = 0; i <= steps; i++) {
    const f = (maxFreqLpMm * i) / steps
    frequenciesLpMm.push(f)
    diffractionLimit.push(cutoffLpMm !== null ? diffractionMtfAt(f, cutoffLpMm) : 0)
  }

  const evalFieldAxisAt = (
    samples: SpotSample[],
    axis: 'T' | 'S',
    freqLpMm: number
  ): number => {
    if (samples.length === 0 || cutoffLpMm === null) return 0
    const diff = diffractionMtfAt(freqLpMm, cutoffLpMm)
    if (diff <= 0) return 0
    if (freqLpMm <= 0) return 1
    let re = 0
    let im = 0
    let totalW = 0
    const twoPiF = 2 * Math.PI * freqLpMm
    for (const s of samples) {
      const w = WAVELENGTHS[s.wavelength].weight
      // Convert µm -> mm so phase = 2π * (lp/mm) * mm
      const coordMm = (axis === 'T' ? s.yUm : s.xUm) * 1e-3
      const phase = twoPiF * coordMm
      re += w * Math.cos(phase)
      im -= w * Math.sin(phase)
      totalW += w
    }
    if (totalW <= 0) return 0
    const geoMtf = Math.min(1, Math.hypot(re, im) / totalW)
    return Math.max(0, Math.min(1, geoMtf * diff))
  }

  const fieldAngles = prescription.source.fieldAnglesDeg.length > 0 ? prescription.source.fieldAnglesDeg : [0]
  const fields: MtfFieldCurve[] = fieldAngles.map((deg, fi) => {
    const samples = analysis.spotSamples.filter((s) => s.fieldIndex === fi)
    const tangential = frequenciesLpMm.map((f) => evalFieldAxisAt(samples, 'T', f))
    const sagittal = frequenciesLpMm.map((f) => evalFieldAxisAt(samples, 'S', f))
    return {
      fieldIndex: fi,
      fieldAngleDeg: deg,
      tangential,
      sagittal,
      mtf30T: samples.length > 0 && cutoffLpMm !== null ? evalFieldAxisAt(samples, 'T', 30) : null,
      mtf30S: samples.length > 0 && cutoffLpMm !== null ? evalFieldAxisAt(samples, 'S', 30) : null,
      mtf50T: samples.length > 0 && cutoffLpMm !== null ? evalFieldAxisAt(samples, 'T', 50) : null,
      mtf50S: samples.length > 0 && cutoffLpMm !== null ? evalFieldAxisAt(samples, 'S', 50) : null
    }
  })

  return {
    frequenciesLpMm,
    diffractionLimit,
    cutoffLpMm,
    fields
  }
}

export interface ViewportWorldBounds {
  leftZ: number
  rightZ: number
  topY: number
  botY: number
  padMm?: number
}

/**
 * Clip a post-screen ray extension starting at (originZ, originY) along (dirZ, dirY)
 * against the visible world-space viewport bounds (expanded by padMm).
 * Supports both forward refractive rays (dirZ > 0) and backward reflective rays (dirZ < 0).
 */
export function computePostScreenRayEnd(
  originZ: number,
  originY: number,
  dirZ: number,
  dirY: number,
  bounds: ViewportWorldBounds
): { z: number; y: number } | null {
  if (
    !Number.isFinite(originZ) ||
    !Number.isFinite(originY) ||
    !Number.isFinite(dirZ) ||
    !Number.isFinite(dirY) ||
    Math.hypot(dirY, dirZ) <= 1e-9
  ) {
    return null
  }

  const padMm = bounds.padMm ?? 0
  let tMax = Infinity
  if (dirZ > 1e-9) {
    tMax = Math.min(tMax, (bounds.rightZ + padMm - originZ) / dirZ)
  } else if (dirZ < -1e-9) {
    tMax = Math.min(tMax, (bounds.leftZ - padMm - originZ) / dirZ)
  }
  if (dirY > 1e-9) {
    tMax = Math.min(tMax, (bounds.topY + padMm - originY) / dirY)
  } else if (dirY < -1e-9) {
    tMax = Math.min(tMax, (bounds.botY - padMm - originY) / dirY)
  }

  if (!(tMax > 0) || !Number.isFinite(tMax)) return null
  return {
    z: originZ + tMax * dirZ,
    y: originY + tMax * dirY
  }
}

export interface DragImageThicknessParams {
  targetZ: number
  lastSurfaceZ: number
  currentThickness: number
  isMirrorSpace: boolean
  bestFocusThickness?: number | null
  snapToleranceMm?: number
}

/**
 * Convert a dragged image-plane world Z coordinate into a physically clamped last-surface thickness.
 * Preserves propagation space sign (refractive forward [5..400] mm vs reflective backward [-400..-5] mm),
 * and optionally snaps magnetically onto `bestFocusThickness` within `snapToleranceMm`.
 */
export function computeDraggedImageThickness(
  params: DragImageThicknessParams
): { thickness: number; snappedToFocus: boolean } | null {
  const { targetZ, lastSurfaceZ, currentThickness, isMirrorSpace, bestFocusThickness, snapToleranceMm = 0 } = params
  if (!Number.isFinite(targetZ) || !Number.isFinite(lastSurfaceZ) || !Number.isFinite(currentThickness)) {
    return null
  }

  const reflective = isMirrorSpace || currentThickness < 0
  const minT = reflective ? -400 : 5
  const maxT = reflective ? -5 : 400

  let clamped = Math.max(minT, Math.min(maxT, targetZ - lastSurfaceZ))
  let snappedToFocus = false

  if (
    snapToleranceMm > 0 &&
    bestFocusThickness != null &&
    Number.isFinite(bestFocusThickness) &&
    bestFocusThickness >= minT &&
    bestFocusThickness <= maxT &&
    Math.abs(clamped - bestFocusThickness) <= snapToleranceMm
  ) {
    clamped = bestFocusThickness
    snappedToFocus = true
  }

  return {
    thickness: Number(clamped.toFixed(2)),
    snappedToFocus
  }
}
