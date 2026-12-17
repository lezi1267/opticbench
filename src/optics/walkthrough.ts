import { getGlassEntry, isGlassMedium } from './glasses'
import { analyzeOpticalSystem } from './raytracer'
import { OpticalMetrics, OpticalPrescription } from './types'

export const TOTAL_WALKTHROUGH_STEPS = 8

export type WalkthroughActionType =
  | 'new_blank'
  | 'insert_singlet'
  | 'edit_surface'
  | 'zoom_focus'
  | 'insert_doublet'
  | 'run_optimize'
  | 'edit_fields'
  | 'save_design'
  | 'export_or_copy'
  | 'load_preset'
  | 'reset_project'

export interface WalkthroughAdvanceResult {
  completedCount: number
  advancedFrom: number | null
  rejectedReason?: 'preset_ignored' | 'wrong_lens_for_singlet' | 'optimize_targets_unmet' | null
}

export function isBlankBench(p: OpticalPrescription): boolean {
  return (
    p.surfaces.length === 1 &&
    p.surfaces[0].material === 'AIR' &&
    p.surfaces[0].radius === null
  )
}

export function hasSingleRefractiveLens(p: OpticalPrescription, metrics: OpticalMetrics): boolean {
  if (p.surfaces.length < 2) return false
  if (p.surfaces.some((s) => s.material === 'MIRROR')) return false
  const glassSurfaces = p.surfaces.filter((s) => isGlassMedium(s.material))
  if (glassSurfaces.length !== 1) return false
  return metrics.effl !== null && Number.isFinite(metrics.effl) && metrics.effl > 10 && metrics.effl < 500
}

export function hasFocusingRefractiveLens(p: OpticalPrescription, metrics: OpticalMetrics): boolean {
  if (p.surfaces.length < 2) return false
  const glassSurfaces = p.surfaces.filter((s) => isGlassMedium(s.material))
  if (glassSurfaces.length < 1) return false
  return metrics.effl !== null && Number.isFinite(metrics.effl) && metrics.effl > 10 && metrics.effl < 500
}

export function hasAchromaticGlassPair(p: OpticalPrescription): boolean {
  const glassSurfaces = p.surfaces.filter((s) => isGlassMedium(s.material))
  if (glassSurfaces.length < 2) return false
  const abbes = glassSurfaces.map((s) =>
    s.material === 'CUSTOM' ? (s.customVd ?? 58) : getGlassEntry(s.material).vd
  )
  const minV = Math.min(...abbes)
  const maxV = Math.max(...abbes)
  return maxV - minV >= 15
}

export function meetsDoubletOptimizeTargets(p: OpticalPrescription, metrics: OpticalMetrics): boolean {
  if (!hasAchromaticGlassPair(p)) return false
  if (metrics.effl === null || !Number.isFinite(metrics.effl) || Math.abs(metrics.effl - 100) > 5) return false
  if (metrics.lcaMm === null || !Number.isFinite(metrics.lcaMm) || Math.abs(metrics.lcaMm) >= 0.2) return false
  return Number.isFinite(metrics.rmsSpotUm) && metrics.rmsSpotUm < 35
}

export function hasOffAxisField(p: OpticalPrescription): boolean {
  return p.source.fieldAnglesDeg.some((deg) => Math.abs(deg) >= 2)
}

/**
 * Pure, strictly sequential step advancement function for the 8-step Guided Project.
 *
 * Rules:
 * - Only step index === `completedCount` can ever advance.
 * - Loading a preset (`load_preset`) NEVER advances any step.
 * - Earlier/later actions performed out of sequence are ignored (never banked).
 * - Each step verifies both the legitimate user action AND the actual optical state.
 */
export function evaluateWalkthroughAction(
  completedCount: number,
  action: WalkthroughActionType,
  prescription: OpticalPrescription,
  precomputedMetrics?: OpticalMetrics
): WalkthroughAdvanceResult {
  if (action === 'reset_project') {
    return { completedCount: 0, advancedFrom: null, rejectedReason: null }
  }

  if (completedCount < 0 || completedCount >= TOTAL_WALKTHROUGH_STEPS) {
    return { completedCount: Math.max(0, Math.min(TOTAL_WALKTHROUGH_STEPS, completedCount)), advancedFrom: null }
  }

  if (action === 'load_preset') {
    return { completedCount, advancedFrom: null, rejectedReason: 'preset_ignored' }
  }

  const getMetrics = (): OpticalMetrics =>
    precomputedMetrics ?? analyzeOpticalSystem(prescription, { fastMode: true }).metrics

  switch (completedCount) {
    case 0: {
      // Step 01: Start from a clean blank optical rail
      if ((action === 'new_blank' || action === 'edit_surface') && isBlankBench(prescription)) {
        return { completedCount: 1, advancedFrom: 0 }
      }
      return { completedCount, advancedFrom: null }
    }

    case 1: {
      // Step 02: Place a single refractive glass singlet (NOT doublet/mirror/preset)
      if (action === 'insert_singlet' || action === 'edit_surface') {
        const metrics = getMetrics()
        if (hasSingleRefractiveLens(prescription, metrics)) {
          return { completedCount: 2, advancedFrom: 1 }
        }
      }
      if (action === 'insert_doublet') {
        return { completedCount, advancedFrom: null, rejectedReason: 'wrong_lens_for_singlet' }
      }
      return { completedCount, advancedFrom: null }
    }

    case 2: {
      // Step 03: Zoom into the focus caustic to diagnose chromatic & spherical blur
      if (action === 'zoom_focus') {
        const metrics = getMetrics()
        if (hasFocusingRefractiveLens(prescription, metrics)) {
          return { completedCount: 3, advancedFrom: 2 }
        }
      }
      return { completedCount, advancedFrom: null }
    }

    case 3: {
      // Step 04: Build a Crown + Flint achromatic glass pair (ΔVd >= 15) with converging focus
      if (action === 'insert_doublet' || action === 'edit_surface') {
        const metrics = getMetrics()
        if (
          hasAchromaticGlassPair(prescription) &&
          metrics.effl !== null &&
          Number.isFinite(metrics.effl) &&
          metrics.effl > 20 &&
          metrics.effl < 300
        ) {
          return { completedCount: 4, advancedFrom: 3 }
        }
      }
      return { completedCount, advancedFrom: null }
    }

    case 4: {
      // Step 05: Run DLS Auto-Optimize to hit EFFL = 100±5 mm, |LCA| < 0.2 mm, RMS < 35 µm
      if (action === 'run_optimize') {
        const metrics = getMetrics()
        if (meetsDoubletOptimizeTargets(prescription, metrics)) {
          return { completedCount: 5, advancedFrom: 4 }
        }
        return { completedCount, advancedFrom: null, rejectedReason: 'optimize_targets_unmet' }
      }
      return { completedCount, advancedFrom: null }
    }

    case 5: {
      // Step 06: Add off-axis field angle (>= 2°) on the achromatic objective
      if (action === 'edit_fields') {
        if (hasAchromaticGlassPair(prescription) && hasOffAxisField(prescription)) {
          return { completedCount: 6, advancedFrom: 5 }
        }
      }
      return { completedCount, advancedFrom: null }
    }

    case 6: {
      // Step 07: Actually save the finished objective to My Designs library
      if (action === 'save_design') {
        if (hasAchromaticGlassPair(prescription)) {
          return { completedCount: 7, advancedFrom: 6 }
        }
      }
      return { completedCount, advancedFrom: null }
    }

    case 7: {
      // Step 08: Actually copy share link or export .zmx / .csv / .json / .png
      if (action === 'export_or_copy') {
        if (hasAchromaticGlassPair(prescription)) {
          return { completedCount: 8, advancedFrom: 7 }
        }
      }
      return { completedCount, advancedFrom: null }
    }

    default:
      return { completedCount, advancedFrom: null }
  }
}

export function createProjectStarterSinglet(): OpticalPrescription {
  const now = Date.now()
  return {
    id: `project-singlet-${now}`,
    title: 'Step 2 · Starter N-BK7 Singlet',
    titleZh: '第 2 步 · N-BK7 初始单透镜',
    description: 'Biconvex N-BK7 singlet placed on blank rail to observe chromatic and spherical aberration.',
    descriptionZh: '放置在空白导轨上的 N-BK7 双凸单透镜，用于观察初始色差与球差。',
    category: 'singlet',
    source: {
      entrancePupilDiameter: 24,
      fieldAnglesDeg: [0],
      rayCount: 9,
      activeWavelengths: ['F', 'd', 'C']
    },
    surfaces: [
      {
        id: `ps-${now}-1`,
        label: 'Lens Front',
        radius: 100,
        thickness: 6,
        semiDiameter: 16,
        conic: 0,
        material: 'N-BK7',
        isStop: true,
        varRadius: true
      },
      {
        id: `ps-${now}-2`,
        label: 'Lens Rear',
        radius: -100,
        thickness: 96,
        semiDiameter: 16,
        conic: 0,
        material: 'AIR',
        varRadius: true,
        varThickness: true
      }
    ]
  }
}

export function createProjectStarterDoublet(): OpticalPrescription {
  const now = Date.now()
  return {
    id: `project-doublet-${now}`,
    title: 'My 100mm Achromatic Objective',
    titleZh: '我的 100 mm 消色差望远物镜',
    description: 'Built step-by-step from blank bench using N-BK7 Crown + N-SF5 Flint.',
    descriptionZh: '从空白光学台一步步搭建的 N-BK7 冕牌 + N-SF5 火石消色差望远物镜。',
    category: 'doublet',
    source: {
      entrancePupilDiameter: 25,
      fieldAnglesDeg: [0],
      rayCount: 9,
      activeWavelengths: ['F', 'd', 'C']
    },
    surfaces: [
      {
        id: `pd-${now}-1`,
        label: 'Crown Front',
        radius: 74,
        thickness: 6,
        semiDiameter: 16,
        conic: 0,
        material: 'N-BK7',
        isStop: true,
        varRadius: true
      },
      {
        id: `pd-${now}-2`,
        label: 'Cemented Face',
        radius: -55,
        thickness: 2.5,
        semiDiameter: 16,
        conic: 0,
        material: 'N-SF5',
        varRadius: true
      },
      {
        id: `pd-${now}-3`,
        label: 'Flint Rear',
        radius: -190,
        thickness: 105,
        semiDiameter: 16,
        conic: 0,
        material: 'AIR',
        varRadius: true,
        varThickness: true
      }
    ]
  }
}
