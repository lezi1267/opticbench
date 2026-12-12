import { describe, expect, it } from 'vitest'
import { GLOSSARY_ORDER, OPTICAL_CONCEPTS } from '../glossary'
import {
  K12_PRESETS,
  applyMyopiaGlasses,
  clonePrescription,
  isMyopiaEyeModel,
  isMyopiaGlassesWearing
} from '../presets'
import { analyzeOpticalSystem } from '../raytracer'

describe('K-12 Explorer everyday optical physics models', () => {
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

  it('provides plain-language everyday analogies (EN & ZH) for all 18 optical concepts', () => {
    expect(GLOSSARY_ORDER.length).toBe(18)
    for (const id of GLOSSARY_ORDER) {
      const c = OPTICAL_CONCEPTS[id]
      expect(c.analogy.trim().length).toBeGreaterThan(15)
      expect(c.analogyZh.trim().length).toBeGreaterThan(8)
    }
  })
})
