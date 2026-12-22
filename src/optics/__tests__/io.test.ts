import { describe, expect, it } from 'vitest'
import { appendExploreElement } from '../exploreBuilder'
import {
  buildShareUrl,
  decodePrescriptionFromHash,
  encodePrescriptionToHash,
  formatExportPlateFooter,
  resolveHashShareTarget
} from '../io'
import { createBlankPrescription } from '../presets'
import { analyzeOpticalSystem } from '../raytracer'
import type { OpticalMetrics, OpticalPrescription } from '../types'

function stackedExplorePrescription(): OpticalPrescription {
  const one = appendExploreElement(createBlankPrescription(), 'convex').prescription
  return appendExploreElement(one, 'concave').prescription
}

function sampleMetrics(overrides: Partial<OpticalMetrics> = {}): OpticalMetrics {
  return {
    effl: 100,
    bfl: 95.5,
    fNumber: 4,
    na: 0.125,
    rmsSpotUm: 12.345,
    offAxisRmsSpotUm: 18.2,
    airyRadiusUm: 3.5,
    lsaMm: 0.1234,
    lcaMm: -0.4567,
    totalTrackMm: 140,
    throughputPct: 91.6,
    imagePlaneZ: 120,
    paraxialFocusZ: 118,
    bestFocusThickness: 96.2,
    surfaceCount: 4,
    ...overrides
  }
}

describe('buildShareUrl', () => {
  const prescription = stackedExplorePrescription()
  const hash = encodePrescriptionToHash(prescription)
  const origin = 'https://opticbench.example'

  it('builds a local Workbench hash link', () => {
    expect(buildShareUrl(origin, prescription)).toBe(`${origin}/#s=${hash}`)
    expect(buildShareUrl(origin, prescription, { mode: 'workbench', publicSlug: null })).toBe(
      `${origin}/#s=${hash}`
    )
    expect(buildShareUrl(origin, prescription, { mode: 'workbench', publicSlug: '' })).toBe(
      `${origin}/#s=${hash}`
    )
  })

  it('builds an Explore hash link on /?mode=explore', () => {
    expect(buildShareUrl(origin, prescription, { mode: 'explore' })).toBe(
      `${origin}/?mode=explore#s=${hash}`
    )
    expect(buildShareUrl(origin, prescription, { mode: 'explore', publicSlug: null })).toBe(
      `${origin}/?mode=explore#s=${hash}`
    )
  })

  it('builds a public cloud slug link in Workbench mode', () => {
    expect(buildShareUrl(origin, prescription, { mode: 'workbench', publicSlug: 'my-doublet' })).toBe(
      `${origin}/share/my-doublet`
    )
    expect(buildShareUrl(origin, prescription, { publicSlug: 'space slug/1' })).toBe(
      `${origin}/share/space%20slug%2F1`
    )
  })

  it('ignores the public cloud slug in Explore mode', () => {
    expect(
      buildShareUrl(origin, prescription, { mode: 'explore', publicSlug: 'my-doublet' })
    ).toBe(`${origin}/?mode=explore#s=${hash}`)
  })
})

describe('resolveHashShareTarget', () => {
  it('detects Explore mode from the query string', () => {
    expect(resolveHashShareTarget('/', '?mode=explore')).toBe('explore')
    expect(resolveHashShareTarget('/', '?foo=1&mode=K12')).toBe('explore')
    expect(resolveHashShareTarget('/', '?mode=Explorer')).toBe('explore')
    expect(resolveHashShareTarget('/', '?mode=kids')).toBe('explore')
  })

  it('detects Explore mode from the pathname', () => {
    expect(resolveHashShareTarget('/explore', '')).toBe('explore')
    expect(resolveHashShareTarget('/explore/', '?mode=workbench')).toBe('explore')
    expect(resolveHashShareTarget('/explore/lab', '')).toBe('explore')
  })

  it('defaults to Workbench for other routes and unknown modes', () => {
    expect(resolveHashShareTarget('/', '')).toBe('workbench')
    expect(resolveHashShareTarget('/', '?mode=workbench')).toBe('workbench')
    expect(resolveHashShareTarget('/', '?mode=unknown')).toBe('workbench')
    expect(resolveHashShareTarget('/labs', '')).toBe('workbench')
    expect(resolveHashShareTarget('/gallery', '?mode=labs')).toBe('workbench')
  })
})

describe('share hash round-trip', () => {
  it('round-trips a stacked 2-element Explore prescription losslessly', () => {
    const prescription = stackedExplorePrescription()
    expect(prescription.surfaces).toHaveLength(4)
    expect(prescription.title).toBe('Custom Optical Bench (2 Elements)')
    expect(prescription.titleZh).toBe('自由组合光路（2 组元件）')

    const decoded = decodePrescriptionFromHash(encodePrescriptionToHash(prescription))
    expect(decoded).not.toBeNull()
    expect(decoded).toEqual(prescription)
  })

  it('returns null for malformed hash payloads', () => {
    expect(decodePrescriptionFromHash('not-valid-base64!')).toBeNull()
  })
})

describe('formatExportPlateFooter', () => {
  const prescription = stackedExplorePrescription()
  prescription.title = 'Stacked Lens Lab'
  prescription.titleZh = '叠加透镜实验'

  it('formats Explore footers in English and Chinese', () => {
    const en = formatExportPlateFooter(prescription, sampleMetrics(), 'en', 'explore')
    expect(en).toEqual({
      titleLine: 'Stacked Lens Lab',
      modeBadge: 'Explore Mode',
      metricsLine: 'Focal Length 100.0 mm · Clarity 12.3 µm · Rainbow Edge 0.46 mm · Beam 24 mm',
      brandLine: 'OpticBench · Exact 3D Snell Ray-Tracing'
    })

    const zh = formatExportPlateFooter(prescription, sampleMetrics(), 'zh', 'explore')
    expect(zh).toEqual({
      titleLine: '叠加透镜实验',
      modeBadge: '探索模式',
      metricsLine: '焦距 100.0 mm · 清晰度 12.3 µm · 彩虹色边 0.46 mm · 光束 24 mm',
      brandLine: 'OpticBench · 3D 精确光学追踪'
    })
  })

  it('formats Workbench footers in English and Chinese', () => {
    const en = formatExportPlateFooter(prescription, sampleMetrics(), 'en', 'workbench')
    expect(en).toEqual({
      titleLine: 'Stacked Lens Lab',
      modeBadge: 'Engineer Mode',
      metricsLine: 'EFFL 100.0 mm · F/4.0 · RMS 12.3 µm · LCA -0.457 mm · LSA 0.123 mm · Throughput 92%',
      brandLine: 'OpticBench · Exact 3D Snell Ray-Tracing'
    })

    const zh = formatExportPlateFooter(prescription, sampleMetrics(), 'zh', 'workbench')
    expect(zh).toEqual({
      titleLine: '叠加透镜实验',
      modeBadge: '工程模式',
      metricsLine: 'EFFL 100.0 mm · F/4.0 · RMS 12.3 µm · LCA -0.457 mm · LSA 0.123 mm · 透过率 92%',
      brandLine: 'OpticBench · 3D 精确光学追踪'
    })
  })

  it('switches RMS to millimeters at 1000 µm and clamps throughput', () => {
    const explore = formatExportPlateFooter(
      prescription,
      sampleMetrics({ rmsSpotUm: 1250, throughputPct: 135 }),
      'en',
      'explore'
    )
    expect(explore.metricsLine).toContain('Clarity 1.25 mm')

    const workbench = formatExportPlateFooter(
      prescription,
      sampleMetrics({ rmsSpotUm: 1000, throughputPct: -12 }),
      'zh',
      'workbench'
    )
    expect(workbench.metricsLine).toContain('RMS 1.00 mm')
    expect(workbench.metricsLine).toContain('透过率 0%')
  })

  it('renders em-dashes for null or non-finite metrics', () => {
    const nullMetrics = sampleMetrics({
      effl: null,
      fNumber: null,
      lcaMm: null,
      lsaMm: null,
      rmsSpotUm: Number.NaN,
      throughputPct: Number.NaN
    })

    expect(formatExportPlateFooter(prescription, nullMetrics, 'en', 'explore').metricsLine).toBe(
      'Focal Length — · Clarity — · Rainbow Edge — · Beam 24 mm'
    )
    expect(formatExportPlateFooter(prescription, nullMetrics, 'zh', 'explore').metricsLine).toBe(
      '焦距 — · 清晰度 — · 彩虹色边 — · 光束 24 mm'
    )
    expect(formatExportPlateFooter(prescription, nullMetrics, 'en', 'workbench').metricsLine).toBe(
      'EFFL — · — · RMS — · LCA — · LSA — · Throughput —'
    )
    expect(formatExportPlateFooter(prescription, nullMetrics, 'zh', 'workbench').metricsLine).toBe(
      'EFFL — · — · RMS — · LCA — · LSA — · 透过率 —'
    )
  })

  it('falls back to localized default titles when a title is missing', () => {
    const blank = createBlankPrescription()
    blank.title = ''
    delete blank.titleZh

    expect(formatExportPlateFooter(blank, sampleMetrics(), 'en', 'workbench').titleLine).toBe(
      'OpticBench Lab'
    )
    expect(formatExportPlateFooter(blank, sampleMetrics(), 'zh', 'explore').titleLine).toBe(
      'OpticBench 实验'
    )
  })

  it('formats real analyzed Explore metrics and applies two decimals below 10 µm', () => {
    const analysis = analyzeOpticalSystem(prescription)
    const footer = formatExportPlateFooter(prescription, analysis.metrics, 'en', 'explore')
    expect(footer.metricsLine).toMatch(
      /^Focal Length \d+\.\d mm · Clarity \d+\.\d{1,2} µm · Rainbow Edge \d+\.\d\d mm · Beam 24 mm$/
    )
    expect(footer.titleLine).toBe('Stacked Lens Lab')

    const subTen = formatExportPlateFooter(prescription, sampleMetrics({ rmsSpotUm: 3.456 }), 'en', 'explore')
    expect(subTen.metricsLine).toContain('Clarity 3.46 µm')
  })
})
