import { useState } from 'react'
import { Info, Plus, Sparkles, Trash2, X } from 'lucide-react'
import { COPY, Locale, localizeMaterialName, localizeSurfaceLabel } from '../i18n'
import { GLASS_CATALOG } from '../optics/glasses'
import { ConceptId } from '../optics/glossary'
import { WalkthroughActionType } from '../optics/walkthrough'
import {
  OpticalMetrics,
  OpticalPrescription,
  OpticalSurface,
  WAVELENGTHS,
  WAVELENGTH_ORDER,
  WavelengthId
} from '../optics/types'

interface LensDataEditorProps {
  prescription: OpticalPrescription
  metrics: OpticalMetrics
  selectedSurfaceIndex: number
  onSelectSurface: (index: number) => void
  onChangePrescription: (next: OpticalPrescription, action?: WalkthroughActionType) => void
  onAutoFocus: () => void
  onOpenGallery?: () => void
  onOpenConcept: (id: ConceptId) => void
  theme: 'dark' | 'light'
  locale: Locale
}

export function LensDataEditor({
  prescription,
  metrics,
  selectedSurfaceIndex,
  onSelectSurface,
  onChangePrescription,
  onAutoFocus,
  onOpenGallery,
  onOpenConcept,
  theme,
  locale
}: LensDataEditorProps) {
  const t = COPY[locale]
  const isDark = theme === 'dark'
  const [newFieldInput, setNewFieldInput] = useState('10')
  const safeIdx = Math.max(0, Math.min(selectedSurfaceIndex, prescription.surfaces.length - 1))
  const activeSurf = prescription.surfaces[safeIdx]
  const isLastActive = safeIdx === prescription.surfaces.length - 1

  const updateSurface = (idx: number, patch: Partial<OpticalSurface>) => {
    const surfaces = prescription.surfaces.map((s, i) => (i === idx ? { ...s, ...patch } : s))
    onChangePrescription({ ...prescription, surfaces }, 'edit_surface')
  }

  const setStopSurface = (idx: number) => {
    const surfaces = prescription.surfaces.map((s, i) => ({ ...s, isStop: i === idx }))
    onChangePrescription({ ...prescription, surfaces }, 'edit_surface')
  }

  const removeSurface = (idx: number) => {
    if (prescription.surfaces.length <= 1) return
    const surfaces = prescription.surfaces.filter((_, i) => i !== idx)
    onChangePrescription({ ...prescription, surfaces }, 'edit_surface')
    onSelectSurface(Math.max(0, Math.min(safeIdx, surfaces.length - 1)))
  }

  const addSurface = () => {
    const idx = prescription.surfaces.length
    const nextSurf: OpticalSurface = {
      id: `s-${Date.now()}`,
      label: `Surface ${idx + 1}`,
      radius: null,
      thickness: 40,
      semiDiameter: 16,
      conic: 0,
      material: 'AIR',
      varRadius: true,
      varThickness: true
    }
    const prev = prescription.surfaces.map((s, i) =>
      i === idx - 1 ? { ...s, thickness: Math.min(s.thickness, 15) } : s
    )
    onChangePrescription({ ...prescription, surfaces: [...prev, nextSurf] }, 'edit_surface')
    onSelectSurface(idx)
  }

  const addSingletElement = () => {
    const now = Date.now()
    const isBlankStopOnly =
      prescription.surfaces.length === 1 &&
      prescription.surfaces[0].material === 'AIR' &&
      prescription.surfaces[0].radius === null
    const sFront: OpticalSurface = {
      id: `s-${now}-a`,
      label: 'Lens Front',
      radius: 100,
      thickness: 6,
      semiDiameter: 16,
      conic: 0,
      material: 'N-BK7',
      isStop: isBlankStopOnly,
      varRadius: true
    }
    const sRear: OpticalSurface = {
      id: `s-${now}-b`,
      label: 'Lens Rear',
      radius: -100,
      thickness: 96,
      semiDiameter: 16,
      conic: 0,
      material: 'AIR',
      varRadius: true,
      varThickness: true
    }
    if (isBlankStopOnly) {
      onChangePrescription({ ...prescription, surfaces: [sFront, sRear] }, 'insert_singlet')
      onSelectSurface(0)
      return
    }
    const idx = prescription.surfaces.length
    const prev = prescription.surfaces.map((s, i) =>
      i === idx - 1 ? { ...s, thickness: Math.min(Math.max(6, s.thickness), 16) } : s
    )
    onChangePrescription({ ...prescription, surfaces: [...prev, sFront, sRear] }, 'insert_singlet')
    onSelectSurface(idx)
  }

  const addDoubletElement = () => {
    const now = Date.now()
    const isBlankStopOnly =
      prescription.surfaces.length === 1 &&
      prescription.surfaces[0].material === 'AIR' &&
      prescription.surfaces[0].radius === null
    const s1: OpticalSurface = {
      id: `s-${now}-d1`,
      label: 'Crown Front',
      radius: 60,
      thickness: 6,
      semiDiameter: 16,
      conic: 0,
      material: 'N-BK7',
      isStop: isBlankStopOnly,
      varRadius: true
    }
    const s2: OpticalSurface = {
      id: `s-${now}-d2`,
      label: 'Cemented Face',
      radius: -45,
      thickness: 2.5,
      semiDiameter: 16,
      conic: 0,
      material: 'N-SF5',
      varRadius: true
    }
    const s3: OpticalSurface = {
      id: `s-${now}-d3`,
      label: 'Flint Rear',
      radius: -140,
      thickness: 96,
      semiDiameter: 16,
      conic: 0,
      material: 'AIR',
      varRadius: true,
      varThickness: true
    }
    if (isBlankStopOnly) {
      onChangePrescription({ ...prescription, surfaces: [s1, s2, s3] }, 'insert_doublet')
      onSelectSurface(0)
      return
    }
    const idx = prescription.surfaces.length
    const prev = prescription.surfaces.map((s, i) =>
      i === idx - 1 ? { ...s, thickness: Math.min(Math.max(6, s.thickness), 16) } : s
    )
    onChangePrescription({ ...prescription, surfaces: [...prev, s1, s2, s3] }, 'insert_doublet')
    onSelectSurface(idx)
  }

  const addMirrorElement = () => {
    const now = Date.now()
    const isBlankStopOnly =
      prescription.surfaces.length === 1 &&
      prescription.surfaces[0].material === 'AIR' &&
      prescription.surfaces[0].radius === null
    const mSurf: OpticalSurface = {
      id: `s-${now}-m`,
      label: 'Concave Mirror',
      radius: -200,
      thickness: -100,
      semiDiameter: 22,
      conic: -1,
      material: 'MIRROR',
      isStop: isBlankStopOnly,
      varRadius: true,
      varThickness: true,
      varConic: true
    }
    if (isBlankStopOnly) {
      onChangePrescription({ ...prescription, surfaces: [mSurf] }, 'edit_surface')
      onSelectSurface(0)
      return
    }
    const idx = prescription.surfaces.length
    const prev = prescription.surfaces.map((s, i) =>
      i === idx - 1 ? { ...s, thickness: Math.min(Math.max(15, Math.abs(s.thickness)), 40) } : s
    )
    onChangePrescription({ ...prescription, surfaces: [...prev, mSurf] }, 'edit_surface')
    onSelectSurface(idx)
  }

  const toggleWavelength = (wl: WavelengthId) => {
    const cur = prescription.source.activeWavelengths
    const exists = cur.includes(wl)
    if (exists && cur.length === 1) return
    const next = exists ? cur.filter((w) => w !== wl) : WAVELENGTH_ORDER.filter((w) => w === wl || cur.includes(w))
    onChangePrescription({
      ...prescription,
      source: { ...prescription.source, activeWavelengths: next }
    })
  }

  const setFieldMode = (angles: number[]) => {
    onChangePrescription(
      {
        ...prescription,
        source: { ...prescription.source, fieldAnglesDeg: angles }
      },
      'edit_fields'
    )
  }

  const addCustomField = () => {
    const val = Number(newFieldInput)
    if (!Number.isFinite(val) || val < -45 || val > 45) return
    const rounded = Number(val.toFixed(1))
    if (prescription.source.fieldAnglesDeg.some((a) => Math.abs(a - rounded) < 0.05)) return
    const next = [...prescription.source.fieldAnglesDeg, rounded].sort((a, b) => a - b)
    setFieldMode(next)
  }

  const removeFieldAngle = (idxToRemove: number) => {
    if (prescription.source.fieldAnglesDeg.length <= 1) return
    setFieldMode(prescription.source.fieldAnglesDeg.filter((_, i) => i !== idxToRemove))
  }

  const activeCurvature =
    !activeSurf || activeSurf.radius === null || !Number.isFinite(activeSurf.radius) || Math.abs(activeSurf.radius) > 1e6
      ? 0
      : 1 / activeSurf.radius

  return (
    <aside className="flex h-full w-full flex-col border-l border-[var(--border-strong)] bg-[var(--bg-panel)] lg:w-[412px] lg:shrink-0">
      {/* 1. Compact Beam & Spectral Source Ledger */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-chrome)] px-3.5 py-2.5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {t.editor.sourceTitle}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onOpenConcept('fraunhofer')}
              className="p-0.5 text-[var(--text-muted)] hover:text-[var(--accent-vermilion)]"
              title={locale === 'zh' ? '夫琅和费 F/d/C 谱线原理' : 'What are Fraunhofer F/d/C lines?'}
            >
              <Info className="h-3.5 w-3.5" />
            </button>
            <div className="flex border border-[var(--border-strong)] bg-[var(--bg-panel)]">
              {WAVELENGTH_ORDER.map((wl) => {
                const active = prescription.source.activeWavelengths.includes(wl)
                const color = isDark ? WAVELENGTHS[wl].color : WAVELENGTHS[wl].lightModeColor
                return (
                  <button
                    key={wl}
                    type="button"
                    onClick={() => toggleWavelength(wl)}
                    className={`font-mono-num flex items-center gap-1 border-r border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-semibold last:border-r-0 ${
                      active ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)] opacity-45'
                    }`}
                  >
                    <span className="h-2 w-2" style={{ backgroundColor: color }} />
                    <span>{wl}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-12 items-center gap-3 text-[11px]">
          <div className="col-span-7">
            <div className="mb-1 flex items-center justify-between">
              <button
                type="button"
                onClick={() => onOpenConcept('epd')}
                className="text-[var(--text-secondary)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
              >
                {locale === 'zh' ? '入瞳直径 (mm)' : 'EPD (mm)'}
              </button>
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                {prescription.source.entrancePupilDiameter.toFixed(0)}
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={60}
              step={1}
              value={prescription.source.entrancePupilDiameter}
              onChange={(e) =>
                onChangePrescription({
                  ...prescription,
                  source: { ...prescription.source, entrancePupilDiameter: Number(e.target.value) }
                })
              }
              className="bench-slider"
            />
          </div>

          <div className="col-span-5">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">{locale === 'zh' ? '光扇光线数' : 'Rays / Fan'}</span>
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                {prescription.source.rayCount}
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={19}
              step={2}
              value={prescription.source.rayCount}
              onChange={(e) =>
                onChangePrescription({
                  ...prescription,
                  source: { ...prescription.source, rayCount: Number(e.target.value) }
                })
              }
              className="bench-slider"
            />
          </div>
        </div>

        {/* Dedicated Multi-Field Angle Editor */}
        <div className="mt-2.5 border-t border-[var(--border-subtle)] pt-2 text-[11px]">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onOpenConcept('field')}
              className="font-medium text-[var(--text-secondary)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
            >
              {locale === 'zh' ? '视场角 (°)' : 'Field Angles (°)'}
            </button>
            <div className="flex items-center gap-1 text-[10px]">
              {[
                { label: '0°', angles: [0] },
                { label: '0°/7°/14°', angles: [0, 7, 14] },
                { label: '±10°', angles: [-10, 0, 10] }
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setFieldMode(preset.angles)}
                  className="font-mono-num border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-1.5 py-0.5 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {prescription.source.fieldAnglesDeg.map((deg, i) => (
              <span
                key={`${deg}-${i}`}
                className="font-mono-num inline-flex items-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-panel)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-primary)]"
              >
                <span>
                  {deg > 0 ? '+' : ''}
                  {deg}°
                </span>
                {prescription.source.fieldAnglesDeg.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeFieldAngle(i)}
                    className="text-[var(--text-muted)] hover:text-[var(--accent-crimson)]"
                    aria-label={locale === 'zh' ? `移除 ${deg}° 视场` : `Remove ${deg} degree field`}
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                )}
              </span>
            ))}

            <div className="ml-auto flex items-center">
              <input
                type="number"
                min={-45}
                max={45}
                step={1}
                value={newFieldInput}
                onChange={(e) => setNewFieldInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addCustomField()
                  }
                }}
                aria-label={locale === 'zh' ? '自定义视场角度数' : 'Custom field angle degrees'}
                className="font-mono-num w-14 border border-[var(--border-strong)] bg-[var(--bg-panel)] px-1.5 py-0.5 text-right text-[11px] text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={addCustomField}
                className="flex items-center gap-0.5 border border-l-0 border-[var(--border-strong)] bg-[var(--accent-primary)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-primary-ink)] hover:bg-[var(--accent-primary-hover)]"
              >
                <Plus className="h-2.5 w-2.5" />
                <span>{locale === 'zh' ? '加视场' : 'Add°'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Authentic Zemax-Style Lens Data Editor Spreadsheet */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[var(--border-subtle)] px-3.5 py-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-primary)]">
          {t.editor.surfacesTitle} ({prescription.surfaces.length})
        </span>
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={addSingletElement}
            className="flex items-center gap-0.5 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <Plus className="h-2.5 w-2.5" />
            <span>{t.editor.addLens}</span>
          </button>
          <button
            type="button"
            onClick={addDoubletElement}
            className="flex items-center gap-0.5 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <Plus className="h-2.5 w-2.5" />
            <span>{t.editor.addDoublet}</span>
          </button>
          <button
            type="button"
            onClick={addMirrorElement}
            className="flex items-center gap-0.5 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <Plus className="h-2.5 w-2.5" />
            <span>{t.editor.addMirror}</span>
          </button>
          <button
            type="button"
            onClick={addSurface}
            className="flex items-center gap-0.5 border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <Plus className="h-2.5 w-2.5" />
            <span>{t.editor.addSurface}</span>
          </button>
        </div>
      </div>

      <div className="min-h-[140px] flex-1 overflow-y-auto border-b border-[var(--border-strong)]">
        <table className="w-full border-collapse text-left text-[11px]">
          <thead className="sticky top-0 z-10 border-b border-[var(--border-strong)] bg-[var(--bg-chrome)] text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <tr>
              <th className="w-7 px-2 py-1.5">#</th>
              <th className="px-1.5 py-1.5">{locale === 'zh' ? '表面' : 'Surf'}</th>
              <th className="px-1.5 py-1.5 text-right">
                <button
                  type="button"
                  onClick={() => onOpenConcept('radius')}
                  className="underline decoration-dotted underline-offset-2 hover:text-[var(--accent-vermilion)]"
                >
                  R (mm)
                </button>
              </th>
              <th className="px-1.5 py-1.5 text-right">
                <button
                  type="button"
                  onClick={() => onOpenConcept('thickness')}
                  className="underline decoration-dotted underline-offset-2 hover:text-[var(--accent-vermilion)]"
                >
                  d (mm)
                </button>
              </th>
              <th className="px-1.5 py-1.5">
                <button
                  type="button"
                  onClick={() => onOpenConcept('abbe')}
                  className="underline decoration-dotted underline-offset-2 hover:text-[var(--accent-vermilion)]"
                >
                  {locale === 'zh' ? '材料' : 'Glass'}
                </button>
              </th>
              <th className="px-1.5 py-1.5 text-right">
                <button
                  type="button"
                  onClick={() => onOpenConcept('conic')}
                  className="underline decoration-dotted underline-offset-2 hover:text-[var(--accent-vermilion)]"
                >
                  k
                </button>
              </th>
              <th
                className="w-8 px-1 py-1.5 text-center"
                title={locale === 'zh' ? '优化变量（R 半径 / d 厚度 / k 非球面）' : 'Optimization variables (R / d / k)'}
              >
                {locale === 'zh' ? '变量' : 'V'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] font-mono-num">
            {prescription.surfaces.map((s, idx) => {
              const isSelected = idx === safeIdx
              const varFlags = `${s.varRadius ? 'R' : ''}${s.varThickness ? 'd' : ''}${s.varConic ? 'k' : ''}`
              return (
                <tr
                  key={s.id}
                  onClick={() => onSelectSurface(idx)}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)]'
                      : 'hover:bg-[var(--bg-hover)]/50 text-[var(--text-secondary)]'
                  }`}
                >
                  <td className="px-2 py-2">
                    <span
                      className={`inline-block w-4 text-center text-[10px] font-semibold ${
                        isSelected ? 'bg-[var(--accent-vermilion)] text-white' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                  </td>
                  <td className="max-w-[92px] truncate px-1.5 py-2 font-sans text-[11px] text-[var(--text-primary)]">
                    <span>{localizeSurfaceLabel(s.label, locale)}</span>
                    {s.isStop && (
                      <span
                        className="font-mono-num ml-1 text-[9px] font-bold text-[var(--accent-vermilion)]"
                        title={locale === 'zh' ? '孔径光阑' : 'Aperture Stop'}
                      >
                        {locale === 'zh' ? '[光阑]' : '[S]'}
                      </span>
                    )}
                  </td>
                  <td className="px-1.5 py-2 text-right">
                    {s.radius === null ? '∞' : s.radius.toFixed(1)}
                  </td>
                  <td className="px-1.5 py-2 text-right">{s.thickness.toFixed(2)}</td>
                  <td className="max-w-[74px] truncate px-1.5 py-2 text-[10px]">
                    {localizeMaterialName(s.material, locale, s.customNd)}
                  </td>
                  <td className="px-1.5 py-2 text-right">{Math.abs(s.conic) < 1e-4 ? '0' : s.conic.toFixed(2)}</td>
                  <td className="px-1 py-2 text-center text-[10px] font-semibold text-[var(--accent-primary)]">
                    {varFlags || '·'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {prescription.surfaces.length === 1 &&
          prescription.surfaces[0].material === 'AIR' &&
          prescription.surfaces[0].radius === null && (
            <div className="mx-3 my-3 border border-dashed border-[var(--border-strong)] bg-[var(--bg-bench)] px-3 py-2.5 text-[11px] text-[var(--text-secondary)]">
              <div className="font-semibold text-[var(--text-primary)]">
                {locale === 'zh' ? '空白光学导轨已就绪' : 'Blank Optical Rail Ready'}
              </div>
              <p className="mt-0.5 leading-relaxed text-[var(--text-muted)]">
                {locale === 'zh'
                  ? '当前暂无聚焦元件，可一键放入标准透镜开始实时光线追迹，或直接打开经典镜头库：'
                  : 'Drop in an optical element to begin live ray tracing, or inspect a reference objective:'}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={addSingletElement}
                  className="border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-2 py-1 text-[10.5px] font-semibold text-[var(--accent-primary-ink)] hover:bg-[var(--accent-primary-hover)]"
                >
                  {locale === 'zh' ? '+ 放一片单透镜' : '+ Insert Singlet'}
                </button>
                <button
                  type="button"
                  onClick={addDoubletElement}
                  className="border border-[var(--border-strong)] bg-[var(--bg-panel)] px-2 py-1 text-[10.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  {locale === 'zh' ? '+ 双合消色差镜' : '+ Achromatic Doublet'}
                </button>
                {onOpenGallery && (
                  <button
                    type="button"
                    onClick={onOpenGallery}
                    className="border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 py-1 text-[10.5px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    {locale === 'zh' ? '浏览经典镜头库 →' : 'Browse Library →'}
                  </button>
                )}
              </div>
            </div>
          )}
      </div>

      {/* 3. Pinned Vernier Fine-Tuner for Selected Surface */}
      {activeSurf && (
        <div className="shrink-0 bg-[var(--bg-bench)] px-3.5 pt-3 pb-4">
          <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="font-mono-num shrink-0 bg-[var(--accent-vermilion)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                {locale === 'zh' ? `面 ${safeIdx + 1}` : `S${safeIdx + 1}`}
              </span>
              <input
                type="text"
                value={localizeSurfaceLabel(activeSurf.label, locale)}
                onChange={(e) => updateSurface(safeIdx, { label: e.target.value })}
                className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
                aria-label={locale === 'zh' ? '当前选中表面名称' : 'Selected surface label'}
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStopSurface(safeIdx)}
                className={`font-mono-num border px-1.5 py-0.5 text-[10px] font-semibold ${
                  activeSurf.isStop
                    ? 'border-[var(--accent-vermilion)] bg-[var(--accent-vermilion)] text-white'
                    : 'border-[var(--border-strong)] bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.editor.stop}
              </button>
              {prescription.surfaces.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSurface(safeIdx)}
                  title={t.editor.removeSurface}
                  className="border border-[var(--border-subtle)] p-1 text-[var(--text-muted)] hover:border-[var(--accent-crimson)] hover:text-[var(--accent-crimson)]"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {/* Radius R Vernier */}
          <div className="mb-2.5">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <button
                type="button"
                onClick={() => onOpenConcept('radius')}
                className="text-[var(--text-secondary)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
              >
                {t.editor.radius}
              </button>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step={0.5}
                  value={activeSurf.radius === null ? '' : Number(activeSurf.radius.toFixed(2))}
                  placeholder="∞"
                  onChange={(e) => {
                    const raw = e.target.value.trim()
                    if (raw === '') {
                      updateSurface(safeIdx, { radius: null })
                      return
                    }
                    const num = Number(raw)
                    if (Number.isFinite(num) && Math.abs(num) >= 2) {
                      updateSurface(safeIdx, { radius: num })
                    }
                  }}
                  className="font-mono-num w-20 border border-[var(--border-strong)] bg-[var(--bg-panel)] px-1.5 py-0.5 text-right text-[11px] text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => updateSurface(safeIdx, { radius: null })}
                  className="border border-[var(--border-strong)] bg-[var(--bg-panel)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  title={t.editor.planar}
                >
                  ∞
                </button>
              </div>
            </div>
            <input
              type="range"
              min={-0.05}
              max={0.05}
              step={0.0002}
              value={Math.max(-0.05, Math.min(0.05, activeCurvature))}
              onChange={(e) => {
                const c = Number(e.target.value)
                updateSurface(safeIdx, {
                  radius: Math.abs(c) < 0.0004 ? null : Number((1 / c).toFixed(2))
                })
              }}
              className="bench-slider"
            />
          </div>

          {/* Thickness / Image Distance Vernier */}
          <div className="mb-2.5">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <button
                type="button"
                onClick={() => onOpenConcept(isLastActive ? 'bfl' : 'thickness')}
                className="text-[var(--text-secondary)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
              >
                {isLastActive ? t.editor.imageDist : t.editor.thickness}
              </button>
              <div className="flex items-center gap-1">
                {isLastActive && metrics.bestFocusThickness !== null && (
                  <button
                    type="button"
                    onClick={onAutoFocus}
                    className="flex items-center gap-1 border border-[var(--accent-primary)] bg-[var(--bg-panel)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-ink)]"
                  >
                    <Sparkles className="h-2.5 w-2.5" />
                    <span>{t.autoFocus}</span>
                  </button>
                )}
                <input
                  type="number"
                  step={0.5}
                  value={Number(activeSurf.thickness.toFixed(2))}
                  onChange={(e) => {
                    const num = Number(e.target.value)
                    if (Number.isFinite(num)) updateSurface(safeIdx, { thickness: num })
                  }}
                  className="font-mono-num w-20 border border-[var(--border-strong)] bg-[var(--bg-panel)] px-1.5 py-0.5 text-right text-[11px] text-[var(--text-primary)]"
                />
              </div>
            </div>
            <input
              type="range"
              min={activeSurf.material === 'MIRROR' || activeSurf.thickness < 0 ? -260 : isLastActive ? 5 : 0.5}
              max={activeSurf.material === 'MIRROR' || activeSurf.thickness < 0 ? -5 : isLastActive ? 220 : 40}
              step={0.25}
              value={activeSurf.thickness}
              onChange={(e) => updateSurface(safeIdx, { thickness: Number(e.target.value) })}
              className="bench-slider"
            />
          </div>

          {/* Material + Semi-Diam + Conic */}
          <div className="grid grid-cols-12 gap-2 text-[11px]">
            <div className="col-span-6">
              <button
                type="button"
                onClick={() => onOpenConcept('abbe')}
                className="mb-0.5 block text-[10px] text-[var(--text-muted)] underline decoration-dotted underline-offset-2 hover:text-[var(--accent-vermilion)]"
              >
                {t.editor.material}
              </button>
              <select
                value={activeSurf.material}
                onChange={(e) => updateSurface(safeIdx, { material: e.target.value })}
                className="font-mono-num w-full border border-[var(--border-strong)] bg-[var(--bg-panel)] px-1.5 py-1 text-[11px] text-[var(--text-primary)]"
              >
                <optgroup label={locale === 'zh' ? '基础介质' : 'Basic'}>
                  <option value="AIR">{locale === 'zh' ? '空气 (n=1.000)' : 'Air (n=1.000)'}</option>
                  <option value="MIRROR">{locale === 'zh' ? '反射镜（全反射）' : 'Mirror (Reflective)'}</option>
                  <option value="CUSTOM">{locale === 'zh' ? '自定义玻璃 (nd / Vd)' : 'Custom (nd / Vd)'}</option>
                </optgroup>
                <optgroup label={locale === 'zh' ? '超低色散 / 萤石玻璃' : 'ED / Fluorite'}>
                  {GLASS_CATALOG.filter((g) => g.category === 'ed').map((g) => (
                    <option key={g.id} value={g.id}>
                      {localizeMaterialName(g.id, locale)} ({g.nd.toFixed(2)} / V{g.vd.toFixed(0)})
                    </option>
                  ))}
                </optgroup>
                <optgroup label={locale === 'zh' ? '冕牌玻璃' : 'Crown Glasses'}>
                  {GLASS_CATALOG.filter((g) => g.category === 'crown').map((g) => (
                    <option key={g.id} value={g.id}>
                      {localizeMaterialName(g.id, locale)} ({g.nd.toFixed(2)} / V{g.vd.toFixed(0)})
                    </option>
                  ))}
                </optgroup>
                <optgroup label={locale === 'zh' ? '火石玻璃' : 'Flint Glasses'}>
                  {GLASS_CATALOG.filter((g) => g.category === 'flint').map((g) => (
                    <option key={g.id} value={g.id}>
                      {localizeMaterialName(g.id, locale)} ({g.nd.toFixed(2)} / V{g.vd.toFixed(0)})
                    </option>
                  ))}
                </optgroup>
                <optgroup label={locale === 'zh' ? '光学树脂' : 'Optical Polymers'}>
                  {GLASS_CATALOG.filter((g) => g.category === 'polymer').map((g) => (
                    <option key={g.id} value={g.id}>
                      {localizeMaterialName(g.id, locale)} ({g.nd.toFixed(2)} / V{g.vd.toFixed(0)})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="col-span-3">
              <label className="mb-0.5 block text-[10px] text-[var(--text-muted)]">{t.editor.semiDiam}</label>
              <input
                type="number"
                min={2}
                max={80}
                step={1}
                value={activeSurf.semiDiameter}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  if (Number.isFinite(v) && v >= 2) updateSurface(safeIdx, { semiDiameter: v })
                }}
                className="font-mono-num w-full border border-[var(--border-strong)] bg-[var(--bg-panel)] px-1.5 py-1 text-right text-[11px] text-[var(--text-primary)]"
              />
            </div>

            <div className="col-span-3">
              <button
                type="button"
                onClick={() => onOpenConcept('conic')}
                className="mb-0.5 block text-[10px] text-[var(--text-muted)] underline decoration-dotted underline-offset-2 hover:text-[var(--accent-vermilion)]"
              >
                {t.editor.conic}
              </button>
              <input
                type="number"
                min={-8}
                max={6}
                step={0.05}
                value={Number(activeSurf.conic.toFixed(3))}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  if (Number.isFinite(v)) updateSurface(safeIdx, { conic: v })
                }}
                className="font-mono-num w-full border border-[var(--border-strong)] bg-[var(--bg-panel)] px-1.5 py-1 text-right text-[11px] text-[var(--text-primary)]"
              />
            </div>
          </div>

          {activeSurf.material === 'CUSTOM' && (
            <div className="mt-2 grid grid-cols-2 gap-2 border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-2">
              <div>
                <div className="mb-0.5 flex justify-between text-[10px]">
                  <span className="text-[var(--text-muted)]">{t.editor.customNd}</span>
                  <span className="font-mono-num text-[var(--text-primary)]">
                    {(activeSurf.customNd ?? 1.52).toFixed(3)}
                  </span>
                </div>
                <input
                  type="range"
                  min={1.35}
                  max={2.0}
                  step={0.005}
                  value={activeSurf.customNd ?? 1.52}
                  onChange={(e) => updateSurface(safeIdx, { customNd: Number(e.target.value) })}
                  className="bench-slider"
                />
              </div>
              <div>
                <div className="mb-0.5 flex justify-between text-[10px]">
                  <span className="text-[var(--text-muted)]">{t.editor.customVd}</span>
                  <span className="font-mono-num text-[var(--text-primary)]">
                    {(activeSurf.customVd ?? 58).toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={95}
                  step={0.5}
                  value={activeSurf.customVd ?? 58}
                  onChange={(e) => updateSurface(safeIdx, { customVd: Number(e.target.value) })}
                  className="bench-slider"
                />
              </div>
            </div>
          )}

          {/* Optimizer Variables */}
          <div className="mt-2.5 flex items-center gap-3.5 text-[10px] text-[var(--text-secondary)]">
            <span className="font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {locale === 'zh' ? '优化变量' : 'Optimize:'}
            </span>
            <label className="flex cursor-pointer items-center gap-1 hover:text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={Boolean(activeSurf.varRadius)}
                onChange={(e) => updateSurface(safeIdx, { varRadius: e.target.checked })}
                className="accent-[var(--accent-vermilion)]"
              />
              <span>{t.editor.varR}</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1 hover:text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={Boolean(activeSurf.varThickness)}
                onChange={(e) => updateSurface(safeIdx, { varThickness: e.target.checked })}
                className="accent-[var(--accent-vermilion)]"
              />
              <span>{t.editor.varT}</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1 hover:text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={Boolean(activeSurf.varConic)}
                onChange={(e) => updateSurface(safeIdx, { varConic: e.target.checked })}
                className="accent-[var(--accent-vermilion)]"
              />
              <span>{t.editor.varK}</span>
            </label>
          </div>
        </div>
      )}
    </aside>
  )
}
