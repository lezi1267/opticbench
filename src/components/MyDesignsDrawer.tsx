import { useEffect, useState } from 'react'
import { Camera, Eye, Globe, Lock, Save, Trash2, X } from 'lucide-react'
import { COPY, Locale } from '../i18n'
import { AuthUser, StoredDesign, StoredSnapshot, isCloudBackendConfigured } from '../lib/backend'
import { OpticalMetrics, OpticalPrescription } from '../optics/types'

interface MyDesignsDrawerProps {
  open: boolean
  onClose: () => void
  user: AuthUser | null
  onOpenAuth: () => void
  currentPrescription: OpticalPrescription
  currentMetrics: OpticalMetrics
  designs: StoredDesign[]
  snapshots: StoredSnapshot[]
  activeGhostId: string | number | null
  onSaveDesign: (
    title: string,
    description: string,
    isPublic: boolean,
    publishAnonymously: boolean
  ) => Promise<void>
  onLoadDesign: (design: StoredDesign) => void
  onTogglePublic: (design: StoredDesign) => Promise<void>
  onDeleteDesign: (design: StoredDesign) => Promise<void>
  onCaptureSnapshot: (label: string) => Promise<void>
  onSelectGhostSnapshot: (snap: StoredSnapshot | null) => void
  locale: Locale
}

export function MyDesignsDrawer({
  open,
  onClose,
  user,
  onOpenAuth,
  currentPrescription,
  designs,
  snapshots,
  activeGhostId,
  onSaveDesign,
  onLoadDesign,
  onTogglePublic,
  onDeleteDesign,
  onCaptureSnapshot,
  onSelectGhostSnapshot,
  locale
}: MyDesignsDrawerProps) {
  const defaultTitle =
    locale === 'zh' && currentPrescription.titleZh ? currentPrescription.titleZh : currentPrescription.title
  const [title, setTitle] = useState(defaultTitle)
  const [description, setDescription] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [publishAnonymously, setPublishAnonymously] = useState(false)
  const [saving, setSaving] = useState(false)
  const t = COPY[locale]
  const cloudConfigured = isCloudBackendConfigured()

  useEffect(() => {
    if (open) {
      setTitle(defaultTitle)
    }
  }, [open, currentPrescription.id, defaultTitle])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onSaveDesign(title.trim() || defaultTitle, description.trim(), isPublic, isPublic && publishAnonymously)
      setDescription('')
      setPublishAnonymously(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.drawer.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-strong)] bg-[var(--bg-panel)] animate-reveal"
        style={{ boxShadow: 'var(--shadow-popover)' }}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-strong)] bg-[var(--bg-chrome)] px-4 py-3">
          <h2 className="font-serif-plate text-base font-semibold text-[var(--text-primary)]">{t.drawer.title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={locale === 'zh' ? '关闭我的方案抽屉' : 'Close saved designs drawer'}
            className="p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          {cloudConfigured && !user && (
            <div className="border border-[var(--accent-primary)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-primary)]">
              <p className="leading-relaxed">{t.drawer.signInPrompt}</p>
              <button
                type="button"
                onClick={onOpenAuth}
                className="mt-2 bg-[var(--accent-primary)] px-3 py-1 font-semibold text-[var(--accent-primary-ink)] hover:bg-[var(--accent-primary-hover)]"
              >
                {t.signIn}
              </button>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-2.5 border-b border-[var(--border-subtle)] pb-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {t.drawer.saveCurrent}
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.drawer.designName}
              className="w-full border border-[var(--border-strong)] bg-[var(--bg-bench)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              required
            />
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.drawer.designDesc}
              className="w-full border border-[var(--border-strong)] bg-[var(--bg-bench)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            />
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => {
                  setIsPublic(e.target.checked)
                  if (!e.target.checked) setPublishAnonymously(false)
                }}
                className="accent-[var(--accent-vermilion)]"
              />
              <span>{t.drawer.makePublic}</span>
            </label>
            {isPublic && (
              <label className="ml-5 flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={publishAnonymously}
                  onChange={(e) => setPublishAnonymously(e.target.checked)}
                  className="accent-[var(--accent-vermilion)]"
                />
                <span>
                  {locale === 'zh'
                    ? '匿名发布（公开显示为「匿名作者」，隐藏昵称）'
                    : 'Publish anonymously (display as "Anonymous Builder")'}
                </span>
              </label>
            )}
            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-1.5 bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-[var(--accent-primary-ink)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? t.drawer.saving : t.drawer.saveBtn}</span>
            </button>
          </form>

          <div className="space-y-2.5 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {t.drawer.snapshotsTitle}
              </span>
              <button
                type="button"
                onClick={() =>
                  onCaptureSnapshot(
                    locale === 'zh'
                      ? `快照 ${new Date().toLocaleTimeString('zh-CN')}`
                      : `Snapshot ${new Date().toLocaleTimeString()}`
                  )
                }
                className="flex items-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                <Camera className="h-3 w-3" />
                <span>{t.drawer.takeSnapshot}</span>
              </button>
            </div>
            {snapshots.length === 0 ? (
              <div className="text-[11px] text-[var(--text-muted)]">
                {locale === 'zh'
                  ? '在修改参数或运行自动优化前捕获快照，即可在画布上叠加虚线残影对比前后光路变化。'
                  : 'Capture a snapshot before editing or running Auto-Optimize to compare rays side-by-side.'}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] bg-[var(--bg-bench)]">
                {snapshots.map((snap) => {
                  const isActive = activeGhostId === snap.id
                  return (
                    <div key={snap.id} className="flex items-center justify-between gap-2 px-2.5 py-2 text-xs">
                      <div className="min-w-0">
                        <div className="truncate font-medium text-[var(--text-primary)]">{snap.label}</div>
                        <div className="font-mono-num text-[10px] text-[var(--text-muted)]">
                          {locale === 'zh' ? '光斑 ' : 'RMS '}
                          {snap.metrics.rmsSpotUm != null ? `${snap.metrics.rmsSpotUm.toFixed(1)} µm` : '—'} ·{' '}
                          {locale === 'zh' ? '焦距 ' : 'EFFL '}
                          {snap.metrics.effl != null ? `${snap.metrics.effl.toFixed(1)} mm` : '—'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectGhostSnapshot(isActive ? null : snap)}
                        className={`flex shrink-0 items-center gap-1 border px-2 py-1 text-[11px] font-medium ${
                          isActive
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Eye className="h-3 w-3" />
                        <span>{isActive ? t.drawer.stopGhost : t.drawer.compareGhost}</span>
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {t.myDesigns} ({designs.length})
            </div>
            {designs.length === 0 ? (
              <div className="text-xs text-[var(--text-muted)]">{t.drawer.emptyDesigns}</div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-strong)] bg-[var(--bg-bench)]">
                {designs.map((d) => (
                  <div key={d.id} className="p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[var(--text-primary)]">{d.title}</div>
                        <div className="font-mono-num mt-0.5 text-[11px] text-[var(--text-muted)]">
                          {locale === 'zh' ? '焦距 ' : 'EFFL '}
                          {d.metrics.effl != null ? `${d.metrics.effl.toFixed(1)}mm` : '—'} ·{' '}
                          {locale === 'zh' ? '光斑 ' : 'RMS '}
                          {d.metrics.rmsSpotUm != null ? `${d.metrics.rmsSpotUm.toFixed(1)}µm` : '—'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTogglePublic(d)}
                        className={`flex items-center gap-1 border px-1.5 py-0.5 text-[10px] font-semibold ${
                          d.is_public
                            ? 'border-[var(--accent-emerald)] text-[var(--accent-emerald)]'
                            : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        {d.is_public ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                        <span>{d.is_public ? t.drawer.publicBadge : t.drawer.privateBadge}</span>
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadDesign(d)
                          onClose()
                        }}
                        className="flex-1 border border-[var(--border-strong)] bg-[var(--bg-panel)] py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                      >
                        {t.drawer.load}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDesign(d)}
                        className="border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-muted)] hover:border-[var(--accent-crimson)] hover:text-[var(--accent-crimson)]"
                        title={t.drawer.delete}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
