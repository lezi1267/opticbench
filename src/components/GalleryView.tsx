import { Cloud, GitFork, Globe, GraduationCap, Microscope, Play, UploadCloud } from 'lucide-react'
import { COPY, Locale } from '../i18n'
import { StoredDesign, isCloudBackendConfigured } from '../lib/backend'
import { K12_PRESETS, PRESET_LENSES } from '../optics/presets'
import { analyzeOpticalSystem } from '../optics/raytracer'
import { OpticalPrescription } from '../optics/types'
import { MiniRayPreview } from './MiniRayPreview'

interface GalleryViewProps {
  publicDesigns: StoredDesign[]
  loading: boolean
  onOpenPrescription: (p: OpticalPrescription, designMeta?: StoredDesign) => void
  onOpenExplorePreset: (p: OpticalPrescription) => void
  onForkDesign: (design: StoredDesign) => void
  onOpenPublishDrawer: () => void
  theme: 'dark' | 'light'
  locale: Locale
}

export function GalleryView({
  publicDesigns,
  loading,
  onOpenPrescription,
  onOpenExplorePreset,
  onForkDesign,
  onOpenPublishDrawer,
  theme,
  locale
}: GalleryViewProps) {
  const t = COPY[locale]
  const cloudConfigured = isCloudBackendConfigured()
  const showCommunityFirst = loading || publicDesigns.length > 0

  const communitySection = (
    <section className={showCommunityFirst ? 'mb-9' : 'mt-9'}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          <Globe className="h-3.5 w-3.5 text-[var(--accent-emerald)]" />
          <span>{locale === 'zh' ? '社区公开发布方案' : 'Community Published Plates'}</span>
        </h2>
        <span className="font-mono-num text-xs text-[var(--text-muted)]">{publicDesigns.length}</span>
      </div>

      {loading ? (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-panel)] p-6 text-center text-xs text-[var(--text-muted)]">
          {locale === 'zh'
            ? '正在从 AWS Amplify 云端加载社区公开方案...'
            : 'Loading public optical designs from AWS Amplify Cloud...'}
        </div>
      ) : publicDesigns.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-[var(--border-strong)] bg-[var(--bg-panel)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          <span>{t.gallery.emptyPublic}</span>
          <button
            type="button"
            onClick={onOpenPublishDrawer}
            className="inline-flex shrink-0 items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
          >
            <UploadCloud className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>{t.gallery.publishMine}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 border-l border-t border-[var(--border-strong)] md:grid-cols-2 lg:grid-cols-3">
          {publicDesigns.map((d) => (
            <article
              key={d.id}
              className="flex flex-col justify-between border-b border-r border-[var(--border-strong)] bg-[var(--bg-panel)] p-5 transition-colors hover:bg-[var(--bg-elevated)]/40"
            >
              <div>
                <MiniRayPreview prescription={d.prescription} theme={theme} />
                <h3 className="font-serif-plate mt-3 text-base font-semibold text-[var(--text-primary)]">
                  {locale === 'zh' && d.prescription.titleZh && d.title === d.prescription.title
                    ? d.prescription.titleZh
                    : d.title}
                </h3>
                <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {locale === 'zh' && d.author_name === 'Local Builder' ? '本地创作者' : d.author_name} ·{' '}
                  {d.prescription.surfaces.length} {locale === 'zh' ? '个表面' : 'surfaces'}
                </div>
                {d.description && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-[var(--text-secondary)]">{d.description}</p>
                )}

                <div className="font-mono-num mt-3 flex flex-wrap gap-3 text-[11px] text-[var(--text-secondary)]">
                  <span>
                    {locale === 'zh' ? '焦距 ' : 'EFFL '}
                    {d.metrics.effl != null ? `${d.metrics.effl.toFixed(1)}mm` : '—'}
                  </span>
                  <span>
                    {locale === 'zh' ? '光斑 ' : 'RMS '}
                    {d.metrics.rmsSpotUm != null ? `${d.metrics.rmsSpotUm.toFixed(1)}µm` : '—'}
                  </span>
                  <span>
                    {d.fork_count} {t.gallery.forks}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  onClick={() => onOpenPrescription(d.prescription, d)}
                  className="flex flex-1 items-center justify-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <Play className="h-3 w-3" />
                  <span>{t.gallery.openBench}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onForkDesign(d)}
                  className="flex flex-1 items-center justify-center gap-1 bg-[var(--accent-primary)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-primary-ink)] hover:bg-[var(--accent-primary-hover)]"
                >
                  <GitFork className="h-3 w-3" />
                  <span>{t.gallery.forkRemix}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--bg-bench)] px-5 py-7 sm:px-9">
      <div className="mx-auto max-w-6xl">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-strong)] pb-5">
          <div className="max-w-2xl">
            <h1 className="font-serif-plate text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              {t.gallery.heading}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">{t.gallery.subtitle}</p>
            <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <Cloud className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>{cloudConfigured ? t.gallery.cloudLive : t.gallery.localNote}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenPublishDrawer}
            className="flex items-center gap-1.5 bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-primary-ink)] transition-colors hover:bg-[var(--accent-primary-hover)]"
          >
            <UploadCloud className="h-4 w-4" />
            <span>{t.gallery.publishMine}</span>
          </button>
        </div>

        {/* Community Published Designs (top when populated or loading; reference presets own first fold when empty) */}
        {showCommunityFirst && communitySection}

        {/* Built-In Engineering Reference Presets */}
        <section className="mb-9">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <Microscope className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>{locale === 'zh' ? '专业光学镜头预设库' : 'Engineering Reference Presets'}</span>
            </h2>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">{PRESET_LENSES.length}</span>
          </div>
          <div className="grid grid-cols-1 border-l border-t border-[var(--border-strong)] md:grid-cols-2 lg:grid-cols-3">
            {PRESET_LENSES.map((p) => {
              const m = analyzeOpticalSystem(p, { fastMode: true }).metrics
              const isStarter = p.id === 'bk7-singlet'
              return (
                <article
                  key={p.id}
                  className="flex flex-col justify-between border-b border-r border-[var(--border-strong)] bg-[var(--bg-panel)] p-5 transition-colors hover:bg-[var(--bg-elevated)]/40"
                >
                  <div>
                    <MiniRayPreview prescription={p} theme={theme} />
                    <div className="mt-3 flex items-start justify-between gap-2">
                      <h3 className="font-serif-plate text-base font-semibold text-[var(--text-primary)]">
                        {locale === 'zh' && p.titleZh ? p.titleZh : p.title}
                      </h3>
                      <span
                        className={`shrink-0 border px-1.5 py-0.5 text-[10px] font-semibold ${
                          isStarter
                            ? 'border-[var(--accent-amber)] text-[var(--accent-amber)]'
                            : 'border-[var(--accent-emerald)] text-[var(--accent-emerald)]'
                        }`}
                      >
                        {isStarter
                          ? locale === 'zh'
                            ? '教学起点'
                            : 'Starter'
                          : locale === 'zh'
                            ? '已收敛基准'
                            : 'Reference'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {locale === 'zh' && p.descriptionZh ? p.descriptionZh : p.description}
                    </p>
                    <div className="font-mono-num mt-3 flex flex-wrap gap-3 text-[11px] text-[var(--text-secondary)]">
                      <span>
                        {locale === 'zh' ? '焦距 ' : 'EFFL '}
                        {m.effl != null ? `${m.effl.toFixed(1)}mm` : '—'}
                      </span>
                      <span>{m.fNumber != null ? `F/${m.fNumber.toFixed(1)}` : '—'}</span>
                      <span>
                        {locale === 'zh' ? '光斑 ' : 'RMS '}
                        {m.rmsSpotUm.toFixed(1)}µm
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                    <button
                      type="button"
                      onClick={() => onOpenPrescription(p)}
                      className="flex w-full items-center justify-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-ink)]"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{t.gallery.openBench}</span>
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        {/* Built-In Everyday & K-12 Optics Models */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <GraduationCap className="h-3.5 w-3.5 text-[var(--accent-vermilion)]" />
              <span>{locale === 'zh' ? '中小学趣味光学模型' : 'Everyday & K-12 Exploration Models'}</span>
            </h2>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">{K12_PRESETS.length}</span>
          </div>
          <div className="grid grid-cols-1 border-l border-t border-[var(--border-strong)] md:grid-cols-2 lg:grid-cols-3">
            {K12_PRESETS.map((p) => {
              const m = analyzeOpticalSystem(p, { fastMode: true }).metrics
              return (
                <article
                  key={p.id}
                  className="flex flex-col justify-between border-b border-r border-[var(--border-strong)] bg-[var(--bg-panel)] p-5 transition-colors hover:bg-[var(--bg-elevated)]/40"
                >
                  <div>
                    <MiniRayPreview prescription={p} theme={theme} />
                    <div className="mt-3 flex items-start justify-between gap-2">
                      <h3 className="font-serif-plate text-base font-semibold text-[var(--text-primary)]">
                        {locale === 'zh' && p.titleZh ? p.titleZh : p.title}
                      </h3>
                      <span className="shrink-0 border border-[var(--accent-amber)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-amber)]">
                        {locale === 'zh' ? '互动实验' : 'Interactive'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {locale === 'zh' && p.descriptionZh ? p.descriptionZh : p.description}
                    </p>
                    <div className="font-mono-num mt-3 flex flex-wrap gap-3 text-[11px] text-[var(--text-secondary)]">
                      <span>
                        {locale === 'zh' ? '焦距 ' : 'EFFL '}
                        {m.effl != null ? `${m.effl.toFixed(1)}mm` : '—'}
                      </span>
                      <span>{m.fNumber != null ? `F/${m.fNumber.toFixed(1)}` : '—'}</span>
                      <span>
                        {locale === 'zh' ? '光斑 ' : 'RMS '}
                        {m.rmsSpotUm < 1000 ? `${m.rmsSpotUm.toFixed(0)}µm` : `${(m.rmsSpotUm / 1000).toFixed(2)}mm`}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                    <button
                      type="button"
                      onClick={() => onOpenExplorePreset(p)}
                      className="flex w-full items-center justify-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-vermilion)] hover:text-white"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{locale === 'zh' ? '在探索模式打开' : 'Open in Explore'}</span>
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        {!showCommunityFirst && communitySection}
      </div>
    </div>
  )
}
