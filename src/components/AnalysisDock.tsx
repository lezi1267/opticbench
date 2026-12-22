import { useMemo, useState } from 'react'
import { Activity, CircleDot, FlaskConical, Info, LineChart } from 'lucide-react'
import { COPY, Locale, localizeMaterialName, localizeWavelengthLabel } from '../i18n'
import { GLASS_CATALOG } from '../optics/glasses'
import { ConceptId } from '../optics/glossary'
import { computeMtfAnalysis } from '../optics/raytracer'
import {
  OpticalPrescription,
  SystemAnalysis,
  WAVELENGTHS,
  WAVELENGTH_ORDER,
  WavelengthId,
  getFieldColor
} from '../optics/types'

export type AnalysisTab = 'spot' | 'mtf' | 'fan' | 'abbe'

interface AnalysisDockProps {
  prescription: OpticalPrescription
  analysis: SystemAnalysis
  selectedSurfaceIndex: number
  activeTab: AnalysisTab
  onTabChange: (tab: AnalysisTab) => void
  onAssignGlass: (surfaceIndex: number, glassId: string) => void
  onOpenConcept: (id: ConceptId) => void
  theme: 'dark' | 'light'
  locale: Locale
}

export function AnalysisDock({
  prescription,
  analysis,
  selectedSurfaceIndex,
  activeTab,
  onTabChange,
  onAssignGlass,
  onOpenConcept,
  theme,
  locale
}: AnalysisDockProps) {
  const [fieldIdx, setFieldIdx] = useState(0)
  const [spotWlFilter, setSpotWlFilter] = useState<'all' | WavelengthId>('all')
  const [mtfMaxFreq, setMtfMaxFreq] = useState<50 | 100 | 200>(100)
  const t = COPY[locale]
  const isDark = theme === 'dark'
  const tab = activeTab

  const activeFieldIndex = Math.min(fieldIdx, Math.max(0, prescription.source.fieldAnglesDeg.length - 1))
  const activeSurface = prescription.surfaces[selectedSurfaceIndex] ?? prescription.surfaces[0]
  const activeWls =
    prescription.source.activeWavelengths.length > 0 ? prescription.source.activeWavelengths : (['d'] as WavelengthId[])
  const effectiveSpotWlFilter: 'all' | WavelengthId =
    spotWlFilter !== 'all' && activeWls.includes(spotWlFilter) ? spotWlFilter : 'all'

  return (
    <section className="flex h-[214px] shrink-0 flex-col border-t border-[var(--border-strong)] bg-[var(--bg-panel)]">
      {/* Hairline Ruled Tab Header */}
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-chrome)] px-3">
        <div className="flex h-full min-w-0 items-center overflow-x-auto whitespace-nowrap">
          {(
            [
              { id: 'spot', icon: CircleDot, label: t.analysis.spotDiagram },
              { id: 'mtf', icon: LineChart, label: t.analysis.mtfCurve },
              { id: 'fan', icon: Activity, label: t.analysis.rayFan },
              { id: 'abbe', icon: FlaskConical, label: t.analysis.abbeMap }
            ] as const
          ).map((item) => {
            const Icon = item.icon
            const isActive = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex h-full shrink-0 items-center gap-1.5 border-b-2 px-2.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border-[var(--accent-vermilion)] bg-[var(--bg-panel)] text-[var(--text-primary)] font-semibold'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            )
          })}
          <button
            type="button"
            onClick={() =>
              onOpenConcept(tab === 'spot' ? 'spotDiagram' : tab === 'mtf' ? 'mtf' : tab === 'fan' ? 'rayFan' : 'abbe')
            }
            className="ml-1 shrink-0 p-1 text-[var(--text-muted)] hover:text-[var(--accent-vermilion)]"
            title={locale === 'zh' ? '查看当前图表原理' : 'Explain this diagnostic plate'}
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2 text-xs text-[var(--text-secondary)]">
          {tab === 'abbe' && activeSurface ? (
            <span
              className="hidden whitespace-nowrap text-[11px] sm:inline"
              title={t.analysis.clickGlassHint}
            >
              {locale === 'zh'
                ? `点击节点替换面 #${selectedSurfaceIndex + 1}`
                : `Click glass → #${selectedSurfaceIndex + 1}`}
            </span>
          ) : tab === 'mtf' ? (
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <div className="inline-flex border border-[var(--border-subtle)]">
                {([50, 100, 200] as const).map((freq) => (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => setMtfMaxFreq(freq)}
                    className={`font-mono-num px-1.5 py-0.5 text-[11px] ${
                      mtfMaxFreq === freq
                        ? 'bg-[var(--accent-primary)] font-semibold text-[var(--accent-primary-ink)]'
                        : 'bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {freq}
                  </button>
                ))}
              </div>
              <span className="font-mono-num text-[10.5px] text-[var(--text-muted)]">lp/mm</span>
            </div>
          ) : (
            <>
              {prescription.source.fieldAnglesDeg.length > 1 && (
                <div className="flex items-center border border-[var(--border-subtle)]">
                  {prescription.source.fieldAnglesDeg.map((deg, idx) => (
                    <button
                      key={`${deg}-${idx}`}
                      type="button"
                      onClick={() => setFieldIdx(idx)}
                      className={`font-mono-num inline-flex items-center gap-1 whitespace-nowrap px-1.5 py-0.5 text-[11px] ${
                        activeFieldIndex === idx
                          ? 'bg-[var(--accent-primary)] font-semibold text-[var(--accent-primary-ink)]'
                          : 'bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span
                        className="inline-block h-2 w-2 shrink-0"
                        style={{ backgroundColor: getFieldColor(idx, isDark) }}
                      />
                      <span>{deg === 0 ? '0°' : `${deg > 0 ? '+' : ''}${deg}°`}</span>
                    </button>
                  ))}
                </div>
              )}
              {tab === 'fan' && (
                <div className="hidden items-center gap-2 font-mono-num text-[11px] md:flex">
                  {WAVELENGTH_ORDER.filter((w) => activeWls.includes(w)).map((w) => (
                    <span
                      key={w}
                      className="flex items-center gap-1 whitespace-nowrap"
                      title={localizeWavelengthLabel(w, locale)}
                    >
                      <span
                        className="inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: isDark ? WAVELENGTHS[w].color : WAVELENGTHS[w].lightModeColor }}
                      />
                      <span>{locale === 'zh' ? (w === 'F' ? '蓝 F' : w === 'd' ? '黄 d' : '红 C') : w}</span>
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Plate Content */}
      <div className="flex-1 overflow-hidden px-3.5 py-2.5">
        {tab === 'spot' && (
          <SpotDiagramView
            prescription={prescription}
            analysis={analysis}
            fieldIndex={activeFieldIndex}
            wlFilter={effectiveSpotWlFilter}
            onWlFilterChange={setSpotWlFilter}
            isDark={isDark}
            locale={locale}
            onOpenConcept={onOpenConcept}
          />
        )}
        {tab === 'mtf' && (
          <MtfView
            prescription={prescription}
            analysis={analysis}
            maxFreqLpMm={mtfMaxFreq}
            isDark={isDark}
            locale={locale}
          />
        )}
        {tab === 'fan' && (
          <RayFanView
            analysis={analysis}
            fieldIndex={activeFieldIndex}
            activeWavelengths={activeWls}
            isDark={isDark}
            locale={locale}
          />
        )}
        {tab === 'abbe' && (
          <AbbeMapView
            prescription={prescription}
            selectedSurfaceIndex={selectedSurfaceIndex}
            onAssignGlass={onAssignGlass}
            isDark={isDark}
            locale={locale}
          />
        )}
      </div>
    </section>
  )
}

function SpotDiagramView({
  prescription,
  analysis,
  fieldIndex,
  wlFilter,
  onWlFilterChange,
  isDark,
  locale,
  onOpenConcept
}: {
  prescription: OpticalPrescription
  analysis: SystemAnalysis
  fieldIndex: number
  wlFilter: 'all' | WavelengthId
  onWlFilterChange: (wl: 'all' | WavelengthId) => void
  isDark: boolean
  locale: Locale
  onOpenConcept: (id: ConceptId) => void
}) {
  const t = COPY[locale]
  const activeWls =
    prescription.source.activeWavelengths.length > 0 ? prescription.source.activeWavelengths : (['d'] as WavelengthId[])
  const fieldDeg = prescription.source.fieldAnglesDeg[fieldIndex] ?? 0
  const allFieldSamples = analysis.spotSamples.filter((s) => s.fieldIndex === fieldIndex)
  const samples = wlFilter === 'all' ? allFieldSamples : allFieldSamples.filter((s) => s.wavelength === wlFilter)
  const airy = analysis.metrics.airyRadiusUm ?? 5

  let maxR = Math.max(airy * 1.4, 10)
  for (const s of allFieldSamples) {
    maxR = Math.max(maxR, Math.abs(s.xUm), Math.abs(s.yUm))
  }
  const boxRadius = maxR * 1.18
  const svgSize = 152
  const half = svgSize / 2
  const scale = (half - 10) / boxRadius

  // Exact RMS for the selected field (and selected wavelength if isolated!)
  const rms = useMemo(() => {
    if (wlFilter === 'all') {
      return analysis.rmsUmByField[fieldIndex] ?? analysis.metrics.rmsSpotUm
    }
    if (samples.length === 0) return 9999
    let sumX = 0
    let sumY = 0
    for (const s of samples) {
      sumX += s.xUm
      sumY += s.yUm
    }
    const cx = sumX / samples.length
    const cy = sumY / samples.length
    let sumR2 = 0
    for (const s of samples) {
      const dx = s.xUm - cx
      const dy = s.yUm - cy
      sumR2 += dx * dx + dy * dy
    }
    return Math.sqrt(sumR2 / samples.length)
  }, [wlFilter, samples, analysis.rmsUmByField, analysis.metrics.rmsSpotUm, fieldIndex])

  const isDiffractionLimited = analysis.metrics.airyRadiusUm !== null && rms <= analysis.metrics.airyRadiusUm

  return (
    <div className="flex h-full items-center gap-4">
      <div className="relative shrink-0">
        <svg
          width={svgSize}
          height={svgSize}
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          className="block border border-[var(--border-strong)] bg-[var(--bg-bench)]"
        >
          <line x1={0} y1={half} x2={svgSize} y2={half} stroke={isDark ? '#302E29' : '#D2C9B8'} strokeWidth={1} />
          <line x1={half} y1={0} x2={half} y2={svgSize} stroke={isDark ? '#302E29' : '#D2C9B8'} strokeWidth={1} />
          {analysis.metrics.airyRadiusUm !== null && (
            <circle
              cx={half}
              cy={half}
              r={Math.min(half - 6, analysis.metrics.airyRadiusUm * scale)}
              fill="none"
              stroke={isDark ? '#4EA87D' : '#1E6B4B'}
              strokeWidth={1.3}
              strokeDasharray="3 2"
            />
          )}
          {samples.map((s, idx) => (
            <circle
              key={idx}
              cx={half + s.xUm * scale}
              cy={half - s.yUm * scale}
              r={1.9}
              fill={isDark ? WAVELENGTHS[s.wavelength].color : WAVELENGTHS[s.wavelength].lightModeColor}
              fillOpacity={0.88}
            />
          ))}
          <text
            x={5}
            y={12}
            textAnchor="start"
            fontSize="9"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            fill={getFieldColor(fieldIndex, isDark)}
          >
            {fieldDeg === 0 ? '0°' : `${fieldDeg > 0 ? '+' : ''}${fieldDeg}°`}
          </text>
          <text
            x={svgSize - 5}
            y={svgSize - 5}
            textAnchor="end"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            fill={isDark ? '#827D72' : '#484F56'}
          >
            ±{boxRadius >= 100 ? boxRadius.toFixed(0) : boxRadius.toFixed(1)} µm
          </text>
        </svg>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 text-xs">
        {/* Explicit Wavelength Legend + Click-to-Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-subtle)] pb-1.5">
          <span className="text-[10.5px] font-medium whitespace-nowrap text-[var(--text-muted)]">
            {locale === 'zh' ? '点列波长：' : 'Wavelengths:'}
          </span>
          <button
            type="button"
            onClick={() => onWlFilterChange('all')}
            className={`px-1.5 py-0.5 text-[10.5px] font-medium whitespace-nowrap transition-colors ${
              wlFilter === 'all'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-bench)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {locale === 'zh' ? '全部' : 'All'}
          </button>
          {WAVELENGTH_ORDER.filter((w) => activeWls.includes(w)).map((w) => {
            const selected = wlFilter === w
            const col = isDark ? WAVELENGTHS[w].color : WAVELENGTHS[w].lightModeColor
            const shortWl =
              locale === 'zh'
                ? w === 'F'
                  ? '蓝 F'
                  : w === 'd'
                    ? '黄 d'
                    : '红 C'
                : `${w} ${Math.round(WAVELENGTHS[w].nm)}`
            return (
              <button
                key={w}
                type="button"
                onClick={() => onWlFilterChange(selected ? 'all' : w)}
                className={`font-mono-num inline-flex items-center gap-1 whitespace-nowrap px-1.5 py-0.5 text-[10.5px] transition-colors ${
                  selected
                    ? 'border border-[var(--accent-vermilion)] bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)]'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-bench)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title={
                  locale === 'zh'
                    ? `点击单独查看 ${localizeWavelengthLabel(w, locale)} 点列`
                    : `Isolate ${WAVELENGTHS[w].label}`
                }
              >
                <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: col }} />
                <span>{shortWl}</span>
              </button>
            )
          })}
          {analysis.metrics.airyRadiusUm !== null && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap pl-1 text-[10.5px] text-[var(--accent-emerald)]">
              <span className="inline-block w-3 border-t border-dashed border-[var(--accent-emerald)]" />
              <span>{locale === 'zh' ? '艾里斑' : 'Airy'}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onOpenConcept('rms')}
              className="whitespace-nowrap text-[11px] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
            >
              {t.metrics.rms}
              {wlFilter !== 'all' ? ` (${wlFilter})` : ''}
            </button>
            <div className="font-mono-num whitespace-nowrap text-sm font-semibold text-[var(--text-primary)]">
              {rms < 1000 ? `${rms.toFixed(2)} µm` : `${(rms / 1000).toFixed(2)} mm`}
            </div>
          </div>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onOpenConcept('airy')}
              className="whitespace-nowrap text-[11px] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
            >
              {t.metrics.airy}
            </button>
            <div className="font-mono-num whitespace-nowrap text-sm font-semibold text-[var(--accent-emerald)]">
              {analysis.metrics.airyRadiusUm !== null ? `${analysis.metrics.airyRadiusUm.toFixed(2)} µm` : '—'}
            </div>
          </div>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onOpenConcept('lca')}
              className="whitespace-nowrap text-[11px] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
            >
              {t.metrics.lca}
            </button>
            <div className="font-mono-num whitespace-nowrap text-sm font-medium text-[var(--text-primary)]">
              {analysis.metrics.lcaMm !== null ? `${analysis.metrics.lcaMm.toFixed(3)} mm` : '—'}
            </div>
          </div>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onOpenConcept('lsa')}
              className="whitespace-nowrap text-[11px] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
            >
              {t.metrics.lsa}
            </button>
            <div className="font-mono-num whitespace-nowrap text-sm font-medium text-[var(--text-primary)]">
              {analysis.metrics.lsaMm !== null ? `${analysis.metrics.lsaMm.toFixed(3)} mm` : '—'}
            </div>
          </div>
        </div>

        {isDiffractionLimited && (
          <div className="inline-flex w-fit items-center border border-[var(--accent-emerald)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-emerald)]">
            {t.metrics.diffractionLimited}
          </div>
        )}
      </div>

      <div className="hidden w-[256px] shrink-0 flex-col justify-center border-l border-[var(--border-subtle)] pl-4 text-xs min-[1360px]:flex">
        <div className="mb-2 whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {locale === 'zh' ? '光学像质基准对比' : 'Diffraction & Track Register'}
        </div>
        <div className="space-y-2">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
              <span className="whitespace-nowrap text-[var(--text-secondary)]">
                {locale === 'zh' ? 'RMS / 艾里斑' : 'RMS / Airy'}
              </span>
              <span className="font-mono-num whitespace-nowrap font-semibold text-[var(--text-primary)]">
                {analysis.metrics.airyRadiusUm ? `${(rms / analysis.metrics.airyRadiusUm).toFixed(2)}×` : '—'}
              </span>
            </div>
            <div className="h-1.5 w-full bg-[var(--bg-elevated)]">
              <div
                className="h-full transition-all"
                style={{
                  width: `${Math.min(100, Math.max(6, analysis.metrics.airyRadiusUm ? (analysis.metrics.airyRadiusUm / Math.max(rms, 0.1)) * 100 : 20))}%`,
                  backgroundColor: isDiffractionLimited ? 'var(--accent-emerald)' : 'var(--accent-primary)'
                }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="whitespace-nowrap text-[var(--text-muted)]">
              {locale === 'zh' ? '数值孔径 / 总长' : 'NA / Track'}
            </span>
            <span className="font-mono-num whitespace-nowrap text-[var(--text-secondary)]">
              {analysis.metrics.na !== null ? `NA ${analysis.metrics.na.toFixed(3)}` : 'NA —'} ·{' '}
              {analysis.metrics.totalTrackMm.toFixed(1)} mm
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="whitespace-nowrap text-[var(--text-muted)]">
              {locale === 'zh' ? '最佳像距建议' : 'Best Focus Dist'}
            </span>
            <span className="font-mono-num whitespace-nowrap font-semibold text-[var(--accent-vermilion)]">
              {analysis.metrics.bestFocusThickness !== null
                ? `${analysis.metrics.bestFocusThickness.toFixed(2)} mm`
                : '—'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

function MtfView({
  prescription,
  analysis,
  maxFreqLpMm,
  isDark,
  locale
}: {
  prescription: OpticalPrescription
  analysis: SystemAnalysis
  maxFreqLpMm: number
  isDark: boolean
  locale: Locale
}) {
  const mtf = useMemo(
    () => computeMtfAnalysis(prescription, analysis, maxFreqLpMm, 40),
    [prescription, analysis, maxFreqLpMm]
  )

  if (mtf.cutoffLpMm === null) {
    return (
      <div className="flex h-full items-center justify-center border border-dashed border-[var(--border-strong)] bg-[var(--bg-bench)] px-4 text-xs text-[var(--text-secondary)]">
        {locale === 'zh'
          ? '当前为空白光学台（暂无聚焦光焦度），请先添加单透镜、双合镜或反射镜，或从左侧方案库载入预设即可查看实时 MTF 曲线。'
          : 'No focusing element on the bench yet — add a singlet, doublet, or mirror (or open a preset from the Library) to inspect MTF contrast curves.'}
      </div>
    )
  }

  const width = 480
  const height = 152
  const padL = 38
  const padR = 14
  const padT = 12
  const padB = 30
  const plotW = width - padL - padR
  const plotH = height - padT - padB

  const xOf = (f: number) => padL + (f / maxFreqLpMm) * plotW
  const yOf = (val: number) => padT + (1 - Math.max(0, Math.min(1, val))) * plotH

  const buildPath = (vals: number[]) =>
    vals
      .map((v, i) => `${i === 0 ? 'M' : 'L'} ${xOf(mtf.frequenciesLpMm[i]).toFixed(1)} ${yOf(v).toFixed(1)}`)
      .join(' ')

  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(maxFreqLpMm * r))
  const yTicks = [0, 0.2, 0.4, 0.6, 0.8, 1.0]

  return (
    <div className="flex h-full items-center gap-4">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[152px] w-[52%] min-w-[280px] max-w-[460px] shrink-0 border border-[var(--border-strong)] bg-[var(--bg-bench)]"
      >
        {yTicks.map((yt) => (
          <g key={yt}>
            <line
              x1={padL}
              y1={yOf(yt)}
              x2={width - padR}
              y2={yOf(yt)}
              stroke={yt === 0 ? (isDark ? '#47443C' : '#B4AB98') : isDark ? '#2B2924' : '#E2DBD0'}
              strokeWidth={1}
            />
            <text
              x={padL - 5}
              y={yOf(yt) + 3}
              textAnchor="end"
              fontSize="8.5"
              fontFamily="JetBrains Mono, monospace"
              fill={isDark ? '#827D72' : '#484F56'}
            >
              {yt.toFixed(1)}
            </text>
          </g>
        ))}

        {xTicks.map((xt) => (
          <g key={xt}>
            <line
              x1={xOf(xt)}
              y1={padT}
              x2={xOf(xt)}
              y2={height - padB}
              stroke={xt === 0 ? (isDark ? '#47443C' : '#B4AB98') : isDark ? '#2B2924' : '#E2DBD0'}
              strokeWidth={1}
            />
            <text
              x={xOf(xt)}
              y={height - 16}
              textAnchor="middle"
              fontSize="8.5"
              fontFamily="JetBrains Mono, monospace"
              fill={isDark ? '#827D72' : '#484F56'}
            >
              {xt}
            </text>
          </g>
        ))}

        <text
          x={padL + plotW / 2}
          y={height - 4}
          textAnchor="middle"
          fontSize="8"
          fontFamily="JetBrains Mono, monospace"
          fill={isDark ? '#827D72' : '#70757B'}
        >
          {locale === 'zh' ? '空间频率 (lp/mm)' : 'Spatial Frequency (lp/mm)'}
        </text>

        {/* Diffraction Limit Envelope */}
        <path
          d={buildPath(mtf.diffractionLimit)}
          fill="none"
          stroke={isDark ? '#B4AFA3' : '#171A1C'}
          strokeOpacity={0.55}
          strokeWidth={1.3}
          strokeDasharray="2 2.5"
        />

        {/* Per-Field Tangential (Solid) & Sagittal (Dashed) Curves */}
        {mtf.fields.map((fc) => {
          const color = getFieldColor(fc.fieldIndex, isDark)
          return (
            <g key={fc.fieldIndex}>
              <path d={buildPath(fc.tangential)} fill="none" stroke={color} strokeWidth={1.85} />
              <path
                d={buildPath(fc.sagittal)}
                fill="none"
                stroke={color}
                strokeWidth={1.5}
                strokeDasharray="5 3"
                strokeOpacity={0.85}
              />
            </g>
          )
        })}
      </svg>

      {/* Right-Side Quantitative MTF Summary */}
      <div className="flex min-w-0 flex-1 flex-col justify-between self-stretch py-0.5 text-xs">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-1">
            <div className="flex flex-wrap items-center gap-2.5 text-[10.5px] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-3.5 border-t-2 border-[var(--text-primary)]" />
                <span>{locale === 'zh' ? '子午 T' : 'Tangential (T)'}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-3.5 border-t-2 border-dashed border-[var(--text-primary)]" />
                <span>{locale === 'zh' ? '弧矢 S' : 'Sagittal (S)'}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                <span className="inline-block w-3.5 border-t border-dotted border-[var(--text-muted)]" />
                <span>{locale === 'zh' ? '衍射极限' : 'Diff. Limit'}</span>
              </span>
            </div>
            <span className="font-mono-num whitespace-nowrap text-[10.5px] text-[var(--text-muted)]">
              ν<sub>c</sub> ≈ {Math.round(mtf.cutoffLpMm)} lp/mm
            </span>
          </div>

          <div className="mt-1.5 max-h-[82px] overflow-y-auto">
            <table className="w-full text-left text-[11px]">
              <thead>
                <tr className="text-[10px] text-[var(--text-muted)]">
                  <th className="whitespace-nowrap py-0.5 pr-3 font-medium">{locale === 'zh' ? '视场' : 'Field'}</th>
                  <th className="whitespace-nowrap py-0.5 pr-3 font-medium">30 lp/mm (T/S)</th>
                  <th className="whitespace-nowrap py-0.5 font-medium">50 lp/mm (T/S)</th>
                </tr>
              </thead>
              <tbody className="font-mono-num">
                {mtf.fields.map((fc) => (
                  <tr key={fc.fieldIndex} className="border-t border-[var(--border-subtle)]/60">
                    <td className="whitespace-nowrap py-0.5 pr-3">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                        <span
                          className="inline-block h-2 w-2 shrink-0"
                          style={{ backgroundColor: getFieldColor(fc.fieldIndex, isDark) }}
                        />
                        {fc.fieldAngleDeg === 0
                          ? '0°'
                          : `${fc.fieldAngleDeg > 0 ? '+' : ''}${fc.fieldAngleDeg}°`}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-0.5 pr-3 text-[var(--text-primary)]">
                      {fc.mtf30T !== null && fc.mtf30S !== null
                        ? `${Math.round(fc.mtf30T * 100)}% / ${Math.round(fc.mtf30S * 100)}%`
                        : '—'}
                    </td>
                    <td className="whitespace-nowrap py-0.5 text-[var(--text-secondary)]">
                      {fc.mtf50T !== null && fc.mtf50S !== null
                        ? `${Math.round(fc.mtf50T * 100)}% / ${Math.round(fc.mtf50S * 100)}%`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-[10px] leading-snug text-[var(--text-muted)]">
          {locale === 'zh'
            ? '估算方法：3D 实追迹多波长点列 PSF 傅里叶变换 × 圆形光阑衍射极限（供趋势与锐度快速参考）。'
            : 'Method: Polychromatic 3D ray-traced PSF Fourier transform × circular diffraction MTF.'}
        </p>
      </div>
    </div>
  )
}

function RayFanView({
  analysis,
  fieldIndex,
  activeWavelengths,
  isDark,
  locale
}: {
  analysis: SystemAnalysis
  fieldIndex: number
  activeWavelengths: Array<'F' | 'd' | 'C'>
  isDark: boolean
  locale: Locale
}) {
  const samples = analysis.rayFan.filter((r) => r.fieldIndex === fieldIndex)
  let maxAbsY = 10
  for (const s of samples) {
    maxAbsY = Math.max(maxAbsY, Math.abs(s.deltaYUm))
  }
  const yLim = maxAbsY * 1.15
  const width = 520
  const height = 148
  const padL = 52
  const padR = 16
  const padT = 14
  const padB = 22
  const plotW = width - padL - padR
  const plotH = height - padT - padB

  const xOf = (py: number) => padL + ((py + 1) / 2) * plotW
  const yOf = (dy: number) => padT + ((yLim - dy) / (2 * yLim)) * plotH

  return (
    <div className="flex h-full items-center justify-center">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[148px] w-full max-w-[640px] border border-[var(--border-strong)] bg-[var(--bg-bench)]"
      >
        <line
          x1={padL}
          y1={yOf(0)}
          x2={width - padR}
          y2={yOf(0)}
          stroke={isDark ? '#47443C' : '#B4AB98'}
          strokeWidth={1}
        />
        <line
          x1={xOf(0)}
          y1={padT}
          x2={xOf(0)}
          y2={height - padB}
          stroke={isDark ? '#47443C' : '#B4AB98'}
          strokeWidth={1}
        />

        {WAVELENGTH_ORDER.filter((w) => activeWavelengths.includes(w)).map((wl) => {
          const pts = samples
            .filter((s) => s.wavelength === wl)
            .sort((a, b) => a.pupilPy - b.pupilPy)
          if (pts.length < 2) return null
          const d = pts
            .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(p.pupilPy).toFixed(1)} ${yOf(p.deltaYUm).toFixed(1)}`)
            .join(' ')
          return (
            <path
              key={wl}
              d={d}
              fill="none"
              stroke={isDark ? WAVELENGTHS[wl].color : WAVELENGTHS[wl].lightModeColor}
              strokeWidth={1.8}
            />
          )
        })}

        <text
          x={padL - 6}
          y={padT + 8}
          textAnchor="end"
          fontSize="9"
          fontFamily="JetBrains Mono, monospace"
          fill={isDark ? '#827D72' : '#484F56'}
        >
          +{yLim >= 100 ? yLim.toFixed(0) : yLim.toFixed(1)} µm
        </text>
        <text
          x={padL - 6}
          y={height - padB}
          textAnchor="end"
          fontSize="9"
          fontFamily="JetBrains Mono, monospace"
          fill={isDark ? '#827D72' : '#484F56'}
        >
          -{yLim >= 100 ? yLim.toFixed(0) : yLim.toFixed(1)} µm
        </text>
        <text
          x={xOf(0)}
          y={height - 6}
          textAnchor="middle"
          fontSize="9"
          fontFamily="JetBrains Mono, monospace"
          fill={isDark ? '#827D72' : '#484F56'}
        >
          {locale === 'zh' ? '归一化入瞳坐标 Py (−1.0 … +1.0)' : 'Normalized Pupil Py (−1.0 … +1.0)'}
        </text>
      </svg>
    </div>
  )
}

function AbbeMapView({
  prescription,
  selectedSurfaceIndex,
  onAssignGlass,
  isDark,
  locale
}: {
  prescription: OpticalPrescription
  selectedSurfaceIndex: number
  onAssignGlass: (surfaceIndex: number, glassId: string) => void
  isDark: boolean
  locale: Locale
}) {
  const [hovered, setHovered] = useState<string | null>(null)
  const glasses = GLASS_CATALOG.filter((g) => g.category !== 'air' && g.category !== 'mirror')
  const usedIds = new Set(prescription.surfaces.map((s) => s.material))
  const activeGlassId = prescription.surfaces[selectedSurfaceIndex]?.material

  const width = 560
  const height = 148
  const padL = 44
  const padR = 16
  const padT = 18
  const padB = 22

  const xOf = (vd: number) => padL + ((100 - vd) / (100 - 20)) * (width - padL - padR)
  const yOf = (nd: number) => padT + ((1.9 - nd) / (1.9 - 1.4)) * (height - padT - padB)

  const hoveredEntry = glasses.find((g) => g.id === hovered)
  const activeEntry = glasses.find((g) => g.id === activeGlassId)
  const detailEntry = hoveredEntry ?? activeEntry ?? null
  const activeSurface = prescription.surfaces[selectedSurfaceIndex] ?? prescription.surfaces[0]
  const categoryLabel = (category: string): string => {
    if (category === 'flint') return locale === 'zh' ? '火石' : 'Flint'
    if (category === 'ed') return 'ED'
    if (category === 'crown') return locale === 'zh' ? '冕牌' : 'Crown'
    if (category === 'polymer') return locale === 'zh' ? '树脂' : 'Polymer'
    return category
  }

  return (
    <div className="flex h-full items-center gap-4">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[148px] w-full max-w-[640px] border border-[var(--border-strong)] bg-[var(--bg-bench)]"
      >
        {[90, 70, 50, 30].map((vd) => (
          <g key={vd}>
            <line
              x1={xOf(vd)}
              y1={padT}
              x2={xOf(vd)}
              y2={height - padB}
              stroke={vd === 50 ? (isDark ? '#6E685C' : '#9B927F') : isDark ? '#2B2924' : '#E2DBD0'}
              strokeDasharray={vd === 50 ? '3 3' : undefined}
            />
            <text
              x={xOf(vd)}
              y={height - 7}
              textAnchor="middle"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
              fill={isDark ? '#827D72' : '#484F56'}
            >
              Vd {vd}
            </text>
          </g>
        ))}

        {[1.45, 1.6, 1.75, 1.85].map((nd) => (
          <g key={nd}>
            <line
              x1={padL}
              y1={yOf(nd)}
              x2={width - padR}
              y2={yOf(nd)}
              stroke={isDark ? '#2B2924' : '#E2DBD0'}
            />
            <text
              x={padL - 6}
              y={yOf(nd) + 3}
              textAnchor="end"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
              fill={isDark ? '#827D72' : '#484F56'}
            >
              {nd.toFixed(2)}
            </text>
          </g>
        ))}

        <text x={padL + 8} y={11} fontSize="8.5" fill={isDark ? '#827D72' : '#70757B'}>
          {locale === 'zh' ? '冕牌 / 萤石 ED' : 'CROWN / ED'}
        </text>
        <text x={width - padR - 8} y={11} textAnchor="end" fontSize="8.5" fill={isDark ? '#827D72' : '#70757B'}>
          {locale === 'zh' ? '火石玻璃' : 'FLINT'}
        </text>

        {/* Pass 1: Glass Scatter Nodes */}
        {glasses.map((g) => {
          const cx = xOf(g.vd)
          const cy = yOf(g.nd)
          const isActive = g.id === activeGlassId
          const isUsed = usedIds.has(g.id)
          const color =
            g.category === 'flint'
              ? isDark
                ? '#E2A028'
                : '#B87A14'
              : g.category === 'ed'
                ? isDark
                  ? '#4EA87D'
                  : '#1E6B4B'
                : isDark
                  ? '#7BB2E0'
                  : '#15293E'
          return (
            <g
              key={g.id}
              className="cursor-pointer"
              onMouseEnter={() => setHovered(g.id)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onAssignGlass(selectedSurfaceIndex, g.id)}
            >
              {isActive && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={8.5}
                  fill="none"
                  stroke={isDark ? '#E06149' : '#C2412D'}
                  strokeWidth={1.6}
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isActive ? 4.6 : isUsed ? 4.2 : 3.4}
                fill={color}
                stroke={isDark ? '#141412' : '#F5F2EB'}
                strokeWidth={1.1}
              />
            </g>
          )
        })}

        {/* Pass 2: Top-Layer Labels with Subtle Pill Backing to Prevent Dot Overlap */}
        {glasses
          .filter((g) => g.id === activeGlassId || usedIds.has(g.id) || hovered === g.id || g.id === 'N-BK7' || g.id === 'N-SF5' || g.id === 'CAF2')
          .sort((a, b) => {
            const rank = (id: string) => (id === hovered ? 3 : id === activeGlassId ? 2 : usedIds.has(id) ? 1 : 0)
            return rank(a.id) - rank(b.id)
          })
          .map((g) => {
            const cx = xOf(g.vd)
            const cy = yOf(g.nd)
            const isActive = g.id === activeGlassId
            const isHovered = hovered === g.id
            const labelText = localizeMaterialName(g.id, locale)
            const alignLeft = cx > width - 110 || g.id === 'N-BK7'
            const dy = g.id === 'N-BK7' ? -9 : cy < padT + 20 ? 12 : -8
            const pillW = Math.max(30, labelText.length * 6.2 + 8)
            const pillH = 13
            const lx = alignLeft ? Math.max(padL + 2, cx - pillW - 6) : Math.min(width - padR - pillW - 2, cx + 7)
            const ly = Math.max(padT + 2, Math.min(height - padB - pillH - 2, cy + dy - pillH / 2))
            const highlighted = isActive || isHovered
            return (
              <g key={`lbl-${g.id}`} className="pointer-events-none">
                <rect
                  x={lx}
                  y={ly}
                  width={pillW}
                  height={pillH}
                  rx={1.5}
                  fill={isDark ? 'rgba(20, 20, 18, 0.88)' : 'rgba(245, 242, 235, 0.92)'}
                  stroke={
                    highlighted
                      ? isDark
                        ? '#E06149'
                        : '#C2412D'
                      : isDark
                        ? 'rgba(130, 125, 114, 0.35)'
                        : 'rgba(122, 112, 92, 0.35)'
                  }
                  strokeWidth={highlighted ? 1 : 0.7}
                />
                <text
                  x={lx + pillW / 2}
                  y={ly + 9.5}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight={highlighted ? 700 : 500}
                  fontFamily="JetBrains Mono, monospace"
                  fill={highlighted ? (isDark ? '#EFECE4' : '#171A1C') : isDark ? '#B4AFA3' : '#484F56'}
                >
                  {labelText}
                </text>
              </g>
            )
          })}
      </svg>

      <div className="hidden min-w-[210px] max-w-[300px] flex-1 flex-col justify-center border border-[var(--border-subtle)] bg-[var(--bg-bench)] px-3 py-2 text-xs lg:flex">
        {detailEntry ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span
                className={`font-mono-num text-[9.5px] font-semibold uppercase tracking-wider ${
                  hoveredEntry ? 'text-[var(--accent-vermilion)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {hoveredEntry
                  ? locale === 'zh'
                    ? '悬停预览'
                    : 'Hover Preview'
                  : locale === 'zh'
                    ? `当前面 #${selectedSurfaceIndex + 1}`
                    : `Surface #${selectedSurfaceIndex + 1}`}
              </span>
              <span
                className={`shrink-0 border px-1.5 py-0.5 text-[9.5px] font-semibold ${
                  detailEntry.category === 'flint'
                    ? 'border-[var(--accent-amber)] text-[var(--accent-amber)]'
                    : detailEntry.category === 'ed'
                      ? 'border-[var(--accent-emerald)] text-[var(--accent-emerald)]'
                      : 'border-[var(--border-strong)] text-[var(--text-secondary)]'
                }`}
              >
                {categoryLabel(detailEntry.category)}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-mono-num text-[13px] font-semibold text-[var(--text-primary)]">
                {localizeMaterialName(detailEntry.id, locale)}
              </span>
              <span className="font-mono-num text-[10.5px] font-medium text-[var(--accent-vermilion)]">
                n<sub>d</sub> {detailEntry.nd.toFixed(5)} · V<sub>d</sub> {detailEntry.vd.toFixed(2)}
              </span>
            </div>
            <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-[var(--text-secondary)]">
              {locale === 'zh' ? detailEntry.descriptionZh : detailEntry.description}
            </p>
            <div className="mt-1 text-[10px] leading-snug text-[var(--text-muted)]">
              {locale === 'zh'
                ? `点击任意节点替换表面 #${selectedSurfaceIndex + 1}`
                : `Click any node to assign to Surface #${selectedSurfaceIndex + 1}`}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-num text-[9.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {locale === 'zh' ? `当前面 #${selectedSurfaceIndex + 1}` : `Surface #${selectedSurfaceIndex + 1}`}
              </span>
            </div>
            <div className="mt-1 font-mono-num text-[13px] font-semibold text-[var(--text-primary)]">
              {activeSurface
                ? localizeMaterialName(activeSurface.material, locale, activeSurface.customNd)
                : locale === 'zh'
                  ? '空气'
                  : 'Air'}
            </div>
            <p className="mt-1 text-[10.5px] leading-snug text-[var(--text-muted)]">
              {locale === 'zh' ? (
                <>悬停查看折射率与色散；点击任意节点替换表面 #{selectedSurfaceIndex + 1}</>
              ) : (
                <>
                  Hover a node to inspect n<sub>d</sub> &amp; V<sub>d</sub>; click any node to assign to Surface #
                  {selectedSurfaceIndex + 1}
                </>
              )}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
