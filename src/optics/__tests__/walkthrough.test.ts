import { describe, expect, it } from 'vitest'
import { optimizePrescription } from '../optimizer'
import { PRESET_LENSES, clonePrescription, createBlankPrescription } from '../presets'
import { analyzeOpticalSystem } from '../raytracer'
import {
  TOTAL_WALKTHROUGH_STEPS,
  createProjectStarterDoublet,
  createProjectStarterSinglet,
  evaluateWalkthroughAction,
  isEngineerGuidePrescriptionId
} from '../walkthrough'

describe('Guided Project strict sequential walkthrough state machine', () => {
  it('blocks skipping steps or cheating via presets before or during the project', () => {
    const fraunhofer = clonePrescription(PRESET_LENSES[0])
    const cooke = clonePrescription(PRESET_LENSES[2])

    // Starting at 0: doing future actions on default preset advances NOTHING
    expect(evaluateWalkthroughAction(0, 'zoom_focus', fraunhofer).completedCount).toBe(0)
    expect(evaluateWalkthroughAction(0, 'run_optimize', fraunhofer).completedCount).toBe(0)
    expect(evaluateWalkthroughAction(0, 'edit_fields', cooke).completedCount).toBe(0)
    expect(evaluateWalkthroughAction(0, 'save_design', fraunhofer).completedCount).toBe(0)
    expect(evaluateWalkthroughAction(0, 'export_or_copy', fraunhofer).completedCount).toBe(0)
    expect(evaluateWalkthroughAction(0, 'load_preset', fraunhofer).completedCount).toBe(0)

    // Complete Step 01 legitimately
    const blank = createBlankPrescription()
    const after1 = evaluateWalkthroughAction(0, 'new_blank', blank)
    expect(after1.completedCount).toBe(1)

    // On Step 02: loading a preset (even singlet or doublet or Cooke) MUST NOT advance!
    expect(evaluateWalkthroughAction(1, 'load_preset', PRESET_LENSES[1]).completedCount).toBe(1)
    expect(evaluateWalkthroughAction(1, 'load_preset', fraunhofer).completedCount).toBe(1)
    expect(evaluateWalkthroughAction(1, 'load_preset', cooke).completedCount).toBe(1)

    // On Step 02: inserting a doublet directly or jumping to zoom/optimize/save/export MUST NOT advance!
    const starterDoublet = createProjectStarterDoublet()
    const badDoublet = evaluateWalkthroughAction(1, 'insert_doublet', starterDoublet)
    expect(badDoublet.completedCount).toBe(1)
    expect(badDoublet.rejectedReason).toBe('wrong_lens_for_singlet')
    expect(evaluateWalkthroughAction(1, 'zoom_focus', blank).completedCount).toBe(1)
    expect(evaluateWalkthroughAction(1, 'save_design', fraunhofer).completedCount).toBe(1)
    expect(evaluateWalkthroughAction(1, 'export_or_copy', fraunhofer).completedCount).toBe(1)
  })

  it('completes all 8 steps strictly in order via the guided workflow including real DLS convergence', () => {
    let step = 0

    // Step 01: New Blank Bench
    const blank = createBlankPrescription()
    step = evaluateWalkthroughAction(step, 'new_blank', blank).completedCount
    expect(step).toBe(1)

    // Step 02: Insert N-BK7 Singlet
    const singlet = createProjectStarterSinglet()
    step = evaluateWalkthroughAction(step, 'insert_singlet', singlet).completedCount
    expect(step).toBe(2)

    // Trying to skip Step 03 (Diagnose Blur) directly to Step 04 (Doublet) is blocked
    const starterDoublet = createProjectStarterDoublet()
    expect(evaluateWalkthroughAction(step, 'insert_doublet', starterDoublet).completedCount).toBe(2)

    // Step 03: Zoom into focus
    step = evaluateWalkthroughAction(step, 'zoom_focus', singlet).completedCount
    expect(step).toBe(3)

    // Trying to cheat Step 04 by loading Fraunhofer preset is blocked
    expect(evaluateWalkthroughAction(step, 'load_preset', PRESET_LENSES[0]).completedCount).toBe(3)

    // Step 04: Build Crown + Flint starter doublet
    step = evaluateWalkthroughAction(step, 'insert_doublet', starterDoublet).completedCount
    expect(step).toBe(4)

    // Step 05: Running optimize on a plain singlet fails Step 05 targets
    const badOpt = optimizePrescription(singlet, { targetEffl: 100, minimizeLca: true, maxIterations: 30 })
    const failedStep5 = evaluateWalkthroughAction(step, 'run_optimize', badOpt.prescription)
    expect(failedStep5.completedCount).toBe(4)
    expect(failedStep5.rejectedReason).toBe('optimize_targets_unmet')

    // Step 05: Real DLS Optimize on starter doublet hits EFFL=100±5, |LCA|<0.2, RMS<35
    const optRes = optimizePrescription(starterDoublet, {
      targetEffl: 100,
      minimizeLca: true,
      maxIterations: 45
    })
    const optMetrics = analyzeOpticalSystem(optRes.prescription, { fastMode: true }).metrics
    expect(optMetrics.effl).not.toBeNull()
    expect(Math.abs((optMetrics.effl ?? 0) - 100)).toBeLessThanOrEqual(5)
    expect(Math.abs(optMetrics.lcaMm ?? 99)).toBeLessThan(0.2)
    expect(optMetrics.rmsSpotUm).toBeLessThan(35)

    step = evaluateWalkthroughAction(step, 'run_optimize', optRes.prescription, optMetrics).completedCount
    expect(step).toBe(5)

    // Step 06: Adding only 0° field does NOT pass; adding 0° / 5° passes
    expect(evaluateWalkthroughAction(step, 'edit_fields', optRes.prescription).completedCount).toBe(5)
    const withFields = {
      ...optRes.prescription,
      source: { ...optRes.prescription.source, fieldAnglesDeg: [0, 5] }
    }
    step = evaluateWalkthroughAction(step, 'edit_fields', withFields).completedCount
    expect(step).toBe(6)

    // Trying to skip Step 07 (Save) directly to Step 08 (Export) is blocked
    expect(evaluateWalkthroughAction(step, 'export_or_copy', withFields).completedCount).toBe(6)

    // Step 07: Save design
    step = evaluateWalkthroughAction(step, 'save_design', withFields).completedCount
    expect(step).toBe(7)

    // Step 08: Export / Copy link
    step = evaluateWalkthroughAction(step, 'export_or_copy', withFields).completedCount
    expect(step).toBe(TOTAL_WALKTHROUGH_STEPS)

    // Reset returns to 0 cleanly
    expect(evaluateWalkthroughAction(step, 'reset_project', withFields).completedCount).toBe(0)
  })

  it('allows completing Step 04 + Step 05 manually by converting the Step 02 singlet into a cemented N-BK7 + N-SF5 doublet', () => {
    const singlet = createProjectStarterSinglet()
    // User manually adds a 3rd surface and changes Surface #2 to N-SF5 (flint)
    const manualDoublet = {
      ...singlet,
      surfaces: [
        singlet.surfaces[0],
        { ...singlet.surfaces[1], thickness: 3, material: 'N-SF5', radius: -55 },
        {
          id: 'manual-s3',
          label: 'Surface 3',
          radius: -180,
          thickness: 98,
          semiDiameter: 16,
          conic: 0,
          material: 'AIR',
          varRadius: true,
          varThickness: true
        }
      ]
    }
    expect(evaluateWalkthroughAction(3, 'edit_surface', manualDoublet).completedCount).toBe(4)

    const optRes = optimizePrescription(manualDoublet, {
      targetEffl: 100,
      minimizeLca: true,
      maxIterations: 45
    })
    const res5 = evaluateWalkthroughAction(4, 'run_optimize', optRes.prescription)
    expect(res5.completedCount).toBe(5)
  })

  it('keeps the Engineer Guide eligible across all generated walkthrough starter IDs while staying hidden on unrelated presets', () => {
    const starterSinglet = createProjectStarterSinglet()
    const starterDoublet = createProjectStarterDoublet()
    const optDoublet = optimizePrescription(starterDoublet, {
      targetEffl: 100,
      minimizeLca: true,
      maxIterations: 25
    }).prescription

    expect(isEngineerGuidePrescriptionId('bk7-singlet')).toBe(true)
    expect(isEngineerGuidePrescriptionId('achromatic-doublet')).toBe(true)
    expect(isEngineerGuidePrescriptionId('walkthrough-blank')).toBe(true)
    expect(isEngineerGuidePrescriptionId(starterSinglet.id)).toBe(true)
    expect(isEngineerGuidePrescriptionId(starterDoublet.id)).toBe(true)
    expect(isEngineerGuidePrescriptionId(optDoublet.id)).toBe(true)

    expect(isEngineerGuidePrescriptionId(createBlankPrescription().id)).toBe(false)
    expect(isEngineerGuidePrescriptionId('cooke-triplet')).toBe(false)
    expect(isEngineerGuidePrescriptionId('parabolic-telescope')).toBe(false)
    expect(isEngineerGuidePrescriptionId('myopia-eye')).toBe(false)
  })
})
