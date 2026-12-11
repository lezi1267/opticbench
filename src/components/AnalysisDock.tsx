import { useState } from 'react'
import { Activity, CircleDot, FlaskConical, Info } from 'lucide-react'
import { COPY, Locale } from '../i18n'
import { GLASS_CATALOG } from '../optics/glasses'
import { ConceptId } from '../optics/glossary'
import { OpticalPrescription, SystemAnalysis, WAVELENGTHS, WAVELENGTH_ORDER } from '../optics/types'

export type AnalysisTab = 'spot' | 'fan' | 'abbe'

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
  const t = COPY[locale]
  const isDark = theme === 'dark'
  const tab = activeTab

  const activeFieldIndex = Math.min(fieldIdx, Math.max(0, prescription.source.fieldAnglesDeg.length - 1))
  const activeSurface = prescription.surfaces[selectedSurfaceIndex] ?? prescription.surfaces[0]

  return (
    <section className="flex h-[206px] shrink-0 flex-col border-t border-[var(--border-strong)] bg-[var(--bg-panel)]">
      {/* Hairline Ruled Tab Header */}
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-chrome)] px-3">
        <div className="flex h-full shrink-0 items-center whitespace-nowrap">
          {(
            [
              { id: 'spot', icon: CircleDot, label: t.analysis.spotDiagram },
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
                className={`flex h-full items-center gap-1.5 border-b-2 px-3 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border-[var(--accent-vermilion)] bg-[var(--bg-panel)] text-[var(--text-primary)] font-semibold'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => onOpenConcept(tab === 'spot' ? 'spotDiagram' : tab === 'fan' ? 'rayFan' : 'abbe')}
            className="ml-1.5 p-1 text-[var(--text-muted)] hover:text-[var(--accent-vermilion)]"
            title={locale === 'zh' ? '查看当前图表原理' : 'Explain this diagnostic plate'}
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          {tab === 'abbe' && activeSurface ? (
            <span className="hidden sm:inline">
              {t.analysis.clickGlassHint} ({t.analysis.selectedSurface} #{selectedSurfaceIndex + 1})
            </span>
          ) : prescription.source.fieldAnglesDeg.length > 1 ? (
            <div className="flex items-center border border-[var(--border-subtle)]">
              {prescription.source.fieldAnglesDeg.map((deg, idx) => (
                <button
                  key={`${deg}-${idx}`}
                  type="button"
                  onClick={() => setFieldIdx(idx)}
                  className={`font-mono-num px-2 py-0.5 text-[11px] ${
                    activeFieldIndex === idx
                      ? 'bg-[var(--accent-primary)] font-semibold text-[var(--accent-primary-ink)]'
                      : 'bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {deg === 0 ? t.analysis.onAxis : `${deg}°`}
                </button>
              ))}
            </div>
          ) : (
            <div className="hidden items-center gap-3 font-mono-num text-[11px] md:flex">
              {WAVELENGTH_ORDER.filter((w) => prescription.source.activeWavelengths.includes(w)).map((w) => (
                <span key={w} className="flex items-center gap-1.5">
                  <span
                    className="inline-block h-2 w-2"
                    style={{ backgroundColor: isDark ? WAVELENGTHS[w].color : WAVELENGTHS[w].lightModeColor }}
                  />
                  <span>{WAVELENGTHS[w].label}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Plate Content */}
      <div className="flex-1 overflow-hidden px-3.5 py-2.5">
        {tab === 'spot' && (
          <SpotDiagramView
            analysis={analysis}
            fieldIndex={activeFieldIndex}
            isDark={isDark}
            locale={locale}
            onOpenConcept={onOpenConcept}
          />
        )}
        {tab === 'fan' && (
          <RayFanView
            analysis={analysis}
            fieldIndex={activeFieldIndex}
            activeWavelengths={prescription.source.activeWavelengths}
            isDark={isDark}
          />
        )}
        {tab === 'abbe' && (
          <AbbeMapView
            prescription={prescription}
            selectedSurfaceIndex={selectedSurfaceIndex}
            onAssignGlass={onAssignGlass}
            isDark={isDark}
          />
        )}
      </div>
    </section>
  )
}

function SpotDiagramView({
  analysis,
  fieldIndex,
  isDark,
  locale,
  onOpenConcept
}: {
  analysis: SystemAnalysis
  fieldIndex: number
  isDark: boolean
  locale: Locale
  onOpenConcept: (id: ConceptId) => void
}) {
  const t = COPY[locale]
  const samples = analysis.spotSamples.filter((s) => s.fieldIndex === fieldIndex)
  const airy = analysis.metrics.airyRadiusUm ?? 5

  let maxR = Math.max(airy * 1.4, 10)
  for (const s of samples) {
    maxR = Math.max(maxR, Math.abs(s.xUm), Math.abs(s.yUm))
  }
  const boxRadius = maxR * 1.18
  const svgSize = 148
  const half = svgSize / 2
  const scale = (half - 10) / boxRadius

  const rms =
    fieldIndex === 0
      ? analysis.metrics.rmsSpotUm
      : (analysis.metrics.offAxisRmsSpotUm ?? analysis.metrics.rmsSpotUm)
  const isDiffractionLimited = analysis.metrics.airyRadiusUm !== null && rms <= analysis.metrics.airyRadiusUm

  return (
    <div className="flex h-full items-center gap-6">
      <svg
        width={svgSize}
        height={svgSize}
        viewBox={`0 0 ${svgSize} ${svgSize}`}
        className="shrink-0 border border-[var(--border-strong)] bg-[var(--bg-bench)]"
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
            r={1.85}
            fill={isDark ? WAVELENGTHS[s.wavelength].color : WAVELENGTHS[s.wavelength].lightModeColor}
            fillOpacity={0.86}
          />
        ))}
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

      <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-xs">
        <div>
          <button
            type="button"
            onClick={() => onOpenConcept('rms')}
            className="text-[11px] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
          >
            {t.metrics.rms}
          </button>
          <div className="font-mono-num text-base font-semibold text-[var(--text-primary)]">
            {rms < 1000 ? `${rms.toFixed(2)} µm` : `${(rms / 1000).toFixed(2)} mm`}
          </div>
        </div>
        <div>
          <button
            type="button"
            onClick={() => onOpenConcept('airy')}
            className="text-[11px] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
          >
            {t.metrics.airy}
          </button>
          <div className="font-mono-num text-base font-semibold text-[var(--accent-emerald)]">
            {analysis.metrics.airyRadiusUm !== null ? `${analysis.metrics.airyRadiusUm.toFixed(2)} µm` : '—'}
          </div>
        </div>
        <div>
          <button
            type="button"
            onClick={() => onOpenConcept('lca')}
            className="text-[11px] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
          >
            {t.metrics.lca}
          </button>
          <div className="font-mono-num text-sm font-medium text-[var(--text-primary)]">
            {analysis.metrics.lcaMm !== null ? `${analysis.metrics.lcaMm.toFixed(3)} mm` : '—'}
          </div>
        </div>
        <div>
          <button
            type="button"
            onClick={() => onOpenConcept('lsa')}
            className="text-[11px] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
          >
            {t.metrics.lsa}
          </button>
          <div className="font-mono-num text-sm font-medium text-[var(--text-primary)]">
            {analysis.metrics.lsaMm !== null ? `${analysis.metrics.lsaMm.toFixed(3)} mm` : '—'}
          </div>
        </div>
        {isDiffractionLimited && (
          <div className="col-span-2 mt-0.5 inline-flex w-fit items-center border border-[var(--accent-emerald)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-emerald)]">
            {t.metrics.diffractionLimited}
          </div>
        )}
      </div>

      <div className="hidden flex-1 flex-col justify-center border-l border-[var(--border-subtle)] pl-6 text-xs xl:flex">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {locale === 'zh' ? '光学像质基准对比' : 'Diffraction & Track Register'}
        </div>
        <div className="space-y-2">
          <div>
            <div className="mb-1 flex justify-between text-[11px]">
              <span className="text-[var(--text-secondary)]">
                {locale === 'zh' ? 'RMS / 艾里斑比值' : 'RMS / Airy Ratio'}
              </span>
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">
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
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-muted)]">
              {locale === 'zh' ? '数值孔径 NA / 总长' : 'Numerical Aperture / Track'}
            </span>
            <span className="font-mono-num text-[var(--text-secondary)]">
              NA {analysis.metrics.na !== null ? analysis.metrics.na.toFixed(3) : '—'} ·{' '}
              {analysis.metrics.totalTrackMm.toFixed(1)} mm
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-muted)]">
              {locale === 'zh' ? '最佳聚焦像距建议' : 'Optimal Focus Distance'}
            </span>
            <span className="font-mono-num font-semibold text-[var(--accent-vermilion)]">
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

function RayFanView({
  analysis,
  fieldIndex,
  activeWavelengths,
  isDark
}: {
  analysis: SystemAnalysis
  fieldIndex: number
  activeWavelengths: Array<'F' | 'd' | 'C'>
  isDark: boolean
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
          Normalized Pupil Py (−1.0 … +1.0)
        </text>
      </svg>
    </div>
  )
}

function AbbeMapView({
  prescription,
  selectedSurfaceIndex,
  onAssignGlass,
  isDark
}: {
  prescription: OpticalPrescription
  selectedSurfaceIndex: number
  onAssignGlass: (surfaceIndex: number, glassId: string) => void
  isDark: boolean
}) {
  const [hovered, setHovered] = useState<string | null>(null)
  const glasses = GLASS_CATALOG.filter((g) => g.category !== 'air' && g.category !== 'mirror')
  const usedIds = new Set(prescription.surfaces.map((s) => s.material))
  const activeGlassId = prescription.surfaces[selectedSurfaceIndex]?.material

  const width = 560
  const height = 148
  const padL = 44
  const padR = 16
  const padT = 14
  const padB = 22

  const xOf = (vd: number) => padL + ((100 - vd) / (100 - 20)) * (width - padL - padR)
  const yOf = (nd: number) => padT + ((1.9 - nd) / (1.9 - 1.4)) * (height - padT - padB)

  const hoveredEntry = glasses.find((g) => g.id === hovered)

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

        <text x={xOf(82)} y={padT + 10} fontSize="8.5" fill={isDark ? '#827D72' : '#70757B'}>
          CROWN / ED
        </text>
        <text x={xOf(36)} y={padT + 10} fontSize="8.5" fill={isDark ? '#827D72' : '#70757B'}>
          FLINT
        </text>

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
              {(isActive || isUsed || hovered === g.id || g.id === 'N-BK7' || g.id === 'N-SF5' || g.id === 'CAF2') && (
                <text
                  x={cx + 7}
                  y={cy + 3}
                  fontSize="9"
                  fontWeight={isActive ? 700 : 500}
                  fontFamily="JetBrains Mono, monospace"
                  fill={isActive ? (isDark ? '#EFECE4' : '#171A1C') : isDark ? '#B4AFA3' : '#484F56'}
                >
                  {g.name}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      <div className="hidden w-48 shrink-0 flex-col justify-center text-xs lg:flex">
        {hoveredEntry ? (
          <>
            <div className="font-mono-num text-sm font-semibold text-[var(--text-primary)]">{hoveredEntry.name}</div>
            <div className="font-mono-num mt-1 text-[11px] font-medium text-[var(--accent-vermilion)]">
              n_d = {hoveredEntry.nd.toFixed(5)} · V_d = {hoveredEntry.vd.toFixed(2)}
            </div>
            <p className="mt-1 text-[11px] leading-snug text-[var(--text-secondary)]">{hoveredEntry.description}</p>
          </>
        ) : (
          <div className="text-[11px] leading-relaxed text-[var(--text-muted)]">
            Hover a glass on the Schott-style Abbe diagram to inspect n_d & V_d. Click any point to assign directly to
            Surface #{selectedSurfaceIndex + 1}.
          </div>
        )}
      </div>
    </div>
  )
}
