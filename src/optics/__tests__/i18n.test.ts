import { describe, expect, it } from 'vitest'
import {
  localizeBackendError,
  localizeMaterialName,
  localizeSurfaceLabel,
  localizeWavelengthLabel
} from '../../i18n'
import { OPTICAL_CHALLENGES } from '../challenges'
import { GLASS_CATALOG } from '../glasses'
import { K12_PRESETS, PRESET_LENSES, createBlankPrescription } from '../presets'
import { createProjectStarterDoublet, createProjectStarterSinglet } from '../walkthrough'

const HAS_CJK = /[\u4e00-\u9fff]/

describe('Chinese localization completeness', () => {
  it('translates every built-in preset, K-12, walkthrough, and challenge starter surface label into Chinese', () => {
    const allPrescriptions = [
      createBlankPrescription(),
      createProjectStarterSinglet(),
      createProjectStarterDoublet(),
      ...PRESET_LENSES,
      ...K12_PRESETS,
      ...OPTICAL_CHALLENGES.map((c) => c.starter)
    ]

    for (const p of allPrescriptions) {
      expect(p.titleZh, `Missing titleZh on ${p.id}`).toBeTruthy()
      expect(HAS_CJK.test(p.titleZh!), `titleZh on ${p.id} should contain Chinese`).toBe(true)
      expect(p.descriptionZh, `Missing descriptionZh on ${p.id}`).toBeTruthy()

      for (const s of p.surfaces) {
        const zh = localizeSurfaceLabel(s.label, 'zh')
        expect(HAS_CJK.test(zh), `Surface label "${s.label}" (${p.id}) was not translated: "${zh}"`).toBe(true)
      }
    }

    expect(localizeSurfaceLabel('Surface 4', 'zh')).toBe('表面 4')
    expect(localizeSurfaceLabel('我的自定义镜面', 'zh')).toBe('我的自定义镜面')
  })

  it('localizes materials, glass descriptions, wavelengths, and backend errors in Chinese', () => {
    for (const g of GLASS_CATALOG) {
      expect(HAS_CJK.test(g.descriptionZh), `Missing Chinese description for ${g.id}`).toBe(true)
    }
    expect(localizeMaterialName('AIR', 'zh')).toBe('空气')
    expect(localizeMaterialName('MIRROR', 'zh')).toBe('反射镜')
    expect(localizeMaterialName('FUSED_SILICA', 'zh')).toBe('熔融石英')
    expect(localizeMaterialName('POLYCARB', 'zh')).toBe('聚碳酸酯')
    expect(localizeMaterialName('CAF2', 'zh')).toBe('CaF2')
    expect(localizeMaterialName('N-BK7', 'zh')).toBe('N-BK7')

    expect(localizeWavelengthLabel('F', 'zh')).toContain('蓝')
    expect(localizeWavelengthLabel('d', 'zh')).toContain('黄')
    expect(localizeWavelengthLabel('C', 'zh')).toContain('红')

    expect(HAS_CJK.test(localizeBackendError('Invalid email or password.', 'zh'))).toBe(true)
    expect(HAS_CJK.test(localizeBackendError('Cloud backend is not configured in this local preview.', 'zh'))).toBe(
      true
    )
  })
})
