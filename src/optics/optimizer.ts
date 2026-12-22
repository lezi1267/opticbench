import { getGlassEntry, isGlassMedium } from './glasses'
import { clonePrescription } from './presets'
import {
  analyzeOpticalSystem,
  auditLensGeometry,
  computeParaxialProperties,
  getSurfacePositions,
  traceSingleRay
} from './raytracer'
import { OpticalPrescription, WAVELENGTHS, WavelengthId } from './types'

export interface OptimizeOptions {
  targetEffl?: number | null
  minimizeLca?: boolean
  maxIterations?: number
}

export interface OptimizeResult {
  prescription: OpticalPrescription
  initialRmsUm: number
  finalRmsUm: number
  initialLcaMm: number | null
  finalLcaMm: number | null
  initialOffAxisRmsUm: number | null
  finalOffAxisRmsUm: number | null
  iterations: number
  improved: boolean
  variableCount: number
}

/**
 * Returns true only when the prescription contains at least two glass surfaces
 * with sufficiently different Abbe numbers (ΔVd >= 6), so chromatic cancellation
 * (F–C LCA minimization) is physically achievable. Same-glass multi-lens systems
 * such as N-BK7 + N-BK7 projector condensers return false.
 */
export function canMinimizeChromaticAberration(p: OpticalPrescription): boolean {
  const vds = p.surfaces
    .filter((s) => isGlassMedium(s.material))
    .map((s) => (s.material === 'CUSTOM' ? (s.customVd ?? 58) : getGlassEntry(s.material).vd))
  if (vds.length < 2) return false
  return Math.max(...vds) - Math.min(...vds) >= 6
}

interface VariableBinding {
  surfaceIndex: number
  kind: 'curvature' | 'thickness' | 'conic'
  diffStep: number
  min: number
  max: number
}

// Uniform area-accurate circular pupil grid matching exact RMS spot evaluation
const DLS_PUPIL_COORDS: Array<{ px: number; py: number }> = (() => {
  const coords: Array<{ px: number; py: number }> = []
  const rGrid = 3
  for (let gx = -rGrid; gx <= rGrid; gx++) {
    for (let gy = -rGrid; gy <= rGrid; gy++) {
      const px = (gx / rGrid) * 0.96
      const py = (gy / rGrid) * 0.96
      if (px * px + py * py <= 0.96 * 0.96 + 1e-6) {
        coords.push({ px, py })
      }
    }
  }
  return coords
})()

function collectVariables(p: OpticalPrescription): VariableBinding[] {
  const vars: VariableBinding[] = []
  p.surfaces.forEach((s, idx) => {
    if (s.varRadius) {
      // Keep curvature strictly within manufacturable hemisphere limit (|c| <= 0.90 / semiDiameter)
      const maxCurv = Math.min(0.09, 0.9 / Math.max(2, s.semiDiameter))
      vars.push({
        surfaceIndex: idx,
        kind: 'curvature',
        diffStep: 1e-5,
        min: -maxCurv,
        max: maxCurv
      })
    }
    if (s.varThickness) {
      const isMirrorSpace = s.thickness < 0
      const isGlass = isGlassMedium(s.material)
      vars.push({
        surfaceIndex: idx,
        kind: 'thickness',
        diffStep: 2e-3,
        min: isMirrorSpace ? -400 : idx === p.surfaces.length - 1 ? 5 : isGlass ? 1.0 : 0.8,
        max: isMirrorSpace ? -5 : 400
      })
    }
    if (s.varConic) {
      vars.push({
        surfaceIndex: idx,
        kind: 'conic',
        diffStep: 2e-4,
        min: -6,
        max: 4
      })
    }
  })
  return vars
}

function readVector(p: OpticalPrescription, vars: VariableBinding[]): number[] {
  return vars.map((v) => {
    const s = p.surfaces[v.surfaceIndex]
    if (v.kind === 'curvature') {
      return s.radius === null || !Number.isFinite(s.radius) || Math.abs(s.radius) > 1e6 ? 0 : 1 / s.radius
    }
    if (v.kind === 'thickness') return s.thickness
    return s.conic
  })
}

function applyVector(
  base: OpticalPrescription,
  vars: VariableBinding[],
  vec: number[],
  roundForOutput = false
): OpticalPrescription {
  const next = clonePrescription(base)
  vars.forEach((v, i) => {
    const clamped = Math.min(v.max, Math.max(v.min, vec[i]))
    const s = next.surfaces[v.surfaceIndex]
    if (v.kind === 'curvature') {
      if (Math.abs(clamped) < 1e-6) {
        s.radius = null
      } else {
        const r = 1 / clamped
        s.radius = roundForOutput ? Number(r.toFixed(3)) : r
      }
    } else if (v.kind === 'thickness') {
      s.thickness = roundForOutput ? Number(clamped.toFixed(3)) : clamped
    } else {
      s.conic = roundForOutput ? Number(clamped.toFixed(4)) : clamped
    }
  })
  return next
}

/**
 * Compute Zemax-style optical operand residual vector r(x):
 *  - Transverse ray errors (dx_um, dy_um) relative to chief/centroid across wavelengths & fields
 *  - EFFL target constraint operand
 *  - Paraxial F–C chromatic aberration (LCA) operand
 *  - Heavy penalty residuals if any ray clips or hits TIR
 */
function computeResidualVector(
  p: OpticalPrescription,
  opts: OptimizeOptions
): { residuals: number[]; cost: number; clipped: number } {
  const { surfaces, source } = p
  const { surfaceZ, imagePlaneZ } = getSurfacePositions(surfaces)
  const activeWls: WavelengthId[] = source.activeWavelengths.length > 0 ? source.activeWavelengths : ['d']
  const fields = source.fieldAnglesDeg.length > 0 ? source.fieldAnglesDeg : [0]

  const residuals: number[] = []
  let clipped = 0

  for (let fi = 0; fi < fields.length; fi++) {
    const angle = fields[fi]
    const fieldWeight = fi === 0 ? 1.0 : 0.85

    // Reference chief ray at d-line (or primary active wavelength)
    const refWl: WavelengthId = activeWls.includes('d') ? 'd' : activeWls[0]
    const chief = traceSingleRay(p, surfaceZ, imagePlaneZ, refWl, fi, angle, 0, 0)
    const refX = chief.status === 'ok' && chief.points.length > 0 ? chief.points[chief.points.length - 1].x : 0
    const refY = chief.status === 'ok' && chief.points.length > 0 ? chief.points[chief.points.length - 1].y : 0

    for (const wl of activeWls) {
      const wlWeight = Math.sqrt(WAVELENGTHS[wl].weight) * fieldWeight
      for (const { px, py } of DLS_PUPIL_COORDS) {
        const ray = traceSingleRay(p, surfaceZ, imagePlaneZ, wl, fi, angle, px, py)
        if (ray.status === 'ok' && ray.points.length > 0) {
          const hit = ray.points[ray.points.length - 1]
          residuals.push((hit.x - refX) * 1000 * wlWeight)
          residuals.push((hit.y - refY) * 1000 * wlWeight)
        } else {
          clipped++
          residuals.push(3000)
          residuals.push(3000)
        }
      }
    }
  }

  // Target EFFL operand (strong weight so DLS glides cleanly along constant-EFFL valley!)
  if (opts.targetEffl != null && Number.isFinite(opts.targetEffl)) {
    const paraxD = computeParaxialProperties(surfaces, 'd')
    if (paraxD.effl === null || !Number.isFinite(paraxD.effl)) {
      residuals.push(50000)
    } else {
      residuals.push((paraxD.effl - opts.targetEffl) * 180)
    }
  }

  // Longitudinal Chromatic Aberration (F - C) operand
  if (opts.minimizeLca) {
    const paraxF = computeParaxialProperties(surfaces, 'F')
    const paraxC = computeParaxialProperties(surfaces, 'C')
    if (paraxF.paraxialFocusZ !== null && paraxC.paraxialFocusZ !== null) {
      const lcaMm = paraxC.paraxialFocusZ - paraxF.paraxialFocusZ
      residuals.push(lcaMm * 1800)
    } else {
      residuals.push(20000)
    }
  }

  // Physical manufacturability constraints (Zemax MNEG glass edge thickness & MNCA air edge clearance)
  // Prevents self-intersecting "bowtie" lenses and mid-air glass collisions during optimization!
  const geom = auditLensGeometry(surfaces)
  for (const clr of geom.clearances) {
    const minAllowed = clr.isGlass ? 0.75 : 0.5
    if (clr.invalidSag || clr.minClearanceMm === null) {
      residuals.push(35000)
    } else if (clr.minClearanceMm < minAllowed) {
      residuals.push((minAllowed - clr.minClearanceMm) * 14000)
    } else {
      residuals.push(0)
    }
  }

  let sumSq = 0
  for (let i = 0; i < residuals.length; i++) {
    sumSq += residuals[i] * residuals[i]
  }
  const cost = Number.isFinite(sumSq) ? 0.5 * sumSq : 1e18
  return { residuals, cost, clipped }
}

/**
 * Solve small dense linear system A * x = b using Gaussian elimination with partial pivoting.
 */
function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length
  const M = A.map((row, i) => [...row, b[i]])

  for (let col = 0; col < n; col++) {
    let pivotRow = col
    let maxAbs = Math.abs(M[col][col])
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col])
      if (v > maxAbs) {
        maxAbs = v
        pivotRow = r
      }
    }
    if (maxAbs < 1e-18) return null
    if (pivotRow !== col) {
      const tmp = M[col]
      M[col] = M[pivotRow]
      M[pivotRow] = tmp
    }

    const pivot = M[col][col]
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c]
      }
    }
  }

  const x = new Array<number>(n).fill(0)
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n]
    for (let c = r + 1; c < n; c++) {
      sum -= M[r][c] * x[c]
    }
    x[r] = sum / M[r][r]
    if (!Number.isFinite(x[r])) return null
  }
  return x
}

/**
 * True Damped Least-Squares (Levenberg–Marquardt DLS) Optical Optimizer.
 * Computes the finite-difference Jacobian J = ∂r/∂x of transverse ray errors + EFFL/LCA operands,
 * solving (J^T J + λ diag(J^T J)) Δx = -J^T r with adaptive multiplicative damping.
 * Converges cleanly along narrow constant-EFFL valleys (e.g. Coddington best-form bending) in < 35 ms.
 */
export function optimizePrescription(
  input: OpticalPrescription,
  options: OptimizeOptions = {}
): OptimizeResult {
  const vars = collectVariables(input)
  // Evaluate initial metrics with full pupil sampling so reported RMS matches UI telemetry identically
  const initialAnalysis = analyzeOpticalSystem(input)
  const initialRmsUm = initialAnalysis.metrics.rmsSpotUm
  const initialLcaMm = initialAnalysis.metrics.lcaMm
  const initialOffAxisRmsUm = initialAnalysis.metrics.offAxisRmsSpotUm
  const initialThroughput = initialAnalysis.metrics.throughputPct
  const initialEffl = initialAnalysis.metrics.effl

  // If no variables marked, snap image plane thickness analytically to best focus
  if (vars.length === 0) {
    const next = clonePrescription(input)
    if (next.surfaces.length > 0 && initialAnalysis.metrics.bestFocusThickness !== null) {
      next.surfaces[next.surfaces.length - 1].thickness = Number(
        initialAnalysis.metrics.bestFocusThickness.toFixed(3)
      )
    }
    const finalAnalysis = analyzeOpticalSystem(next)
    const finalRmsUm = finalAnalysis.metrics.rmsSpotUm
    const finalOffAxis = finalAnalysis.metrics.offAxisRmsSpotUm
    const rmsImproved = initialRmsUm - finalRmsUm >= Math.max(0.25, initialRmsUm * 0.015)
    const offAxisImproved =
      initialOffAxisRmsUm !== null &&
      finalOffAxis !== null &&
      initialOffAxisRmsUm - finalOffAxis >= Math.max(0.4, initialOffAxisRmsUm * 0.015)
    const improved = rmsImproved || offAxisImproved
    return {
      prescription: improved ? next : clonePrescription(input),
      initialRmsUm,
      finalRmsUm: improved ? finalRmsUm : initialRmsUm,
      initialLcaMm,
      finalLcaMm: improved ? finalAnalysis.metrics.lcaMm : initialLcaMm,
      initialOffAxisRmsUm,
      finalOffAxisRmsUm: improved ? finalOffAxis : initialOffAxisRmsUm,
      iterations: 1,
      improved,
      variableCount: 0
    }
  }

  const maxIter = Math.min(options.maxIterations ?? 45, 80)
  const n = vars.length
  let x = readVector(input, vars)
  let curEval = computeResidualVector(applyVector(input, vars, x, false), options)
  const initialCost = curEval.cost

  let lambda = 1e-2
  let iterations = 0

  for (let iter = 0; iter < maxIter; iter++) {
    iterations = iter + 1
    const r0 = curEval.residuals
    const m = r0.length

    // Build Jacobian columns J[:, j] using central differences
    const J: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(0))
    for (let j = 0; j < n; j++) {
      const h = vars[j].diffStep
      const xPlus = [...x]
      const xMinus = [...x]
      xPlus[j] = Math.min(vars[j].max, x[j] + h)
      xMinus[j] = Math.max(vars[j].min, x[j] - h)
      const actualSpan = xPlus[j] - xMinus[j]
      if (actualSpan < 1e-12) continue

      const rPlus = computeResidualVector(applyVector(input, vars, xPlus, false), options).residuals
      const rMinus = computeResidualVector(applyVector(input, vars, xMinus, false), options).residuals
      for (let i = 0; i < m; i++) {
        J[j][i] = (rPlus[i] - rMinus[i]) / actualSpan
      }
    }

    // Compute J^T J (n × n) and g = -J^T r (n)
    const JtJ: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0))
    const negGrad = new Array<number>(n).fill(0)
    for (let j = 0; j < n; j++) {
      let gVal = 0
      for (let i = 0; i < m; i++) {
        gVal -= J[j][i] * r0[i]
      }
      negGrad[j] = gVal
      for (let k = j; k < n; k++) {
        let sum = 0
        for (let i = 0; i < m; i++) {
          sum += J[j][i] * J[k][i]
        }
        JtJ[j][k] = sum
        JtJ[k][j] = sum
      }
    }

    // Try damping steps until improvement or damping cap reached
    let accepted = false
    for (let tries = 0; tries < 10; tries++) {
      const A = JtJ.map((row, r) =>
        row.map((val, c) => (r === c ? val + lambda * Math.max(val, 1e-4) + 1e-9 : val))
      )
      const delta = solveLinearSystem(A, negGrad)
      if (!delta) {
        lambda = Math.min(lambda * 10, 1e8)
        continue
      }

      // Limit single-step excursion for physical stability
      const candidate = x.map((val, j) => {
        const maxJump = vars[j].kind === 'curvature' ? 0.015 : vars[j].kind === 'conic' ? 0.6 : 25
        const step = Math.max(-maxJump, Math.min(maxJump, delta[j]))
        return Math.min(vars[j].max, Math.max(vars[j].min, val + step))
      })

      const candEval = computeResidualVector(applyVector(input, vars, candidate, false), options)
      if (candEval.cost < curEval.cost - 1e-9) {
        const relImprove = (curEval.cost - candEval.cost) / Math.max(curEval.cost, 1e-9)
        x = candidate
        curEval = candEval
        lambda = Math.max(lambda * 0.35, 1e-7)
        accepted = true
        if (relImprove < 1e-6 && curEval.cost < 10) {
          iter = maxIter
        }
        break
      } else {
        lambda = Math.min(lambda * 5, 1e8)
      }
    }

    if (!accepted) break
  }

  const candidatePrescription = applyVector(input, vars, x, true)
  const finalAnalysis = analyzeOpticalSystem(candidatePrescription)
  const finalRmsUm = finalAnalysis.metrics.rmsSpotUm
  const finalLcaMm = finalAnalysis.metrics.lcaMm
  const finalOffAxis = finalAnalysis.metrics.offAxisRmsSpotUm
  const finalThroughput = finalAnalysis.metrics.throughputPct
  const finalEffl = finalAnalysis.metrics.effl

  const costImproved = curEval.cost < initialCost - 1e-4
  const rmsImproved = initialRmsUm - finalRmsUm >= Math.max(0.25, initialRmsUm * 0.015)
  const offAxisImproved =
    initialOffAxisRmsUm !== null &&
    finalOffAxis !== null &&
    initialOffAxisRmsUm - finalOffAxis >= Math.max(0.4, initialOffAxisRmsUm * 0.015)
  const lcaImproved =
    Boolean(options.minimizeLca) &&
    initialLcaMm !== null &&
    finalLcaMm !== null &&
    Math.abs(initialLcaMm) - Math.abs(finalLcaMm) >= 0.01
  const throughputImproved = finalThroughput - initialThroughput >= 0.5
  const efflImproved =
    options.targetEffl != null &&
    initialEffl !== null &&
    finalEffl !== null &&
    Math.abs(initialEffl - options.targetEffl) - Math.abs(finalEffl - options.targetEffl) >= 0.5
  const improved =
    costImproved &&
    (rmsImproved || offAxisImproved || lcaImproved || throughputImproved || efflImproved)

  return {
    prescription: improved ? candidatePrescription : clonePrescription(input),
    initialRmsUm,
    finalRmsUm: improved ? finalRmsUm : initialRmsUm,
    initialLcaMm,
    finalLcaMm: improved ? finalLcaMm : initialLcaMm,
    initialOffAxisRmsUm,
    finalOffAxisRmsUm: improved ? finalOffAxis : initialOffAxisRmsUm,
    iterations,
    improved,
    variableCount: vars.length
  }
}
