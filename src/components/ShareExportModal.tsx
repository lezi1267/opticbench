import { useRef, useState } from 'react'
import { Check, Copy, Download, FileCode2, FileSpreadsheet, Image as ImageIcon, Upload, X } from 'lucide-react'
import { COPY, Locale } from '../i18n'
import { StoredDesign } from '../lib/backend'
import { downloadTextFile, encodePrescriptionToHash, exportToCsv, exportToZmx } from '../optics/io'
import { OpticalPrescription } from '../optics/types'

interface ShareExportModalProps {
  open: boolean
  onClose: () => void
  prescription: OpticalPrescription
  activeCloudDesign: StoredDesign | null
  onExportPng: () => string | null
  onImportPrescription: (p: OpticalPrescription) => void
  onExportCompleted?: (kind: 'copy' | 'zmx' | 'csv' | 'json' | 'png') => void
  locale: Locale
}

export function ShareExportModal({
  open,
  onClose,
  prescription,
  activeCloudDesign,
  onExportPng,
  onImportPrescription,
  onExportCompleted,
  locale
}: ShareExportModalProps) {
  const [copied, setCopied] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const urlInputRef = useRef<HTMLInputElement | null>(null)
  const t = COPY[locale]

  if (!open) return null

  const baseUrl = `${window.location.origin}`
  const shareUrl =
    activeCloudDesign && activeCloudDesign.is_public && !activeCloudDesign.id.startsWith('local-')
      ? `${baseUrl}/share/${activeCloudDesign.slug}`
      : `${baseUrl}/#s=${encodePrescriptionToHash(prescription)}`

  const safeSlug =
    prescription.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'opticbench-lens'

  const handleCopy = async () => {
    let ok = false
    try {
      await navigator.clipboard.writeText(shareUrl)
      ok = true
    } catch {
      if (urlInputRef.current) {
        urlInputRef.current.select()
        ok = document.execCommand('copy')
      }
    }
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
      onExportCompleted?.('copy')
    }
  }

  const handlePngDownload = () => {
    const dataUrl = onExportPng()
    if (!dataUrl) return
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `${safeSlug}.png`
    document.body.appendChild(a)
    a.click()
    a.remove()
    onExportCompleted?.('png')
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null)
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as OpticalPrescription
      if (!parsed || !Array.isArray(parsed.surfaces) || !parsed.source) {
        throw new Error(
          locale === 'zh'
            ? '无效的 OpticBench 光学处方 JSON 格式。'
            : 'Invalid OpticBench prescription JSON structure.'
        )
      }
      onImportPrescription(parsed)
      onClose()
    } catch (err) {
      setImportError(
        err instanceof Error
          ? err.message
          : locale === 'zh'
            ? '解析 JSON 文件失败。'
            : 'Failed to parse JSON file.'
      )
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div
        className="w-full max-w-lg border border-[var(--border-strong)] bg-[var(--bg-panel)] p-5 animate-reveal"
        style={{ boxShadow: 'var(--shadow-popover)' }}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <h2 className="font-serif-plate text-base font-semibold text-[var(--text-primary)]">{t.share.title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={locale === 'zh' ? '关闭分享与导出窗口' : 'Close share & export modal'}
            className="p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {t.share.linkTitle}
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {activeCloudDesign?.is_public ? t.share.linkDescCloud : t.share.linkDescLocal}
          </p>
          <div className="mt-2 flex gap-2">
            <input
              ref={urlInputRef}
              type="text"
              readOnly
              value={shareUrl}
              className="font-mono-num flex-1 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)]"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="flex shrink-0 items-center gap-1.5 bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary-ink)] hover:bg-[var(--accent-primary-hover)]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? t.share.copied : t.share.copyLink}</span>
            </button>
          </div>
        </div>

        <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
          <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {t.share.exportTitle}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                downloadTextFile(`${safeSlug}.zmx`, exportToZmx(prescription))
                onExportCompleted?.('zmx')
              }}
              className="flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <FileCode2 className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>{t.share.exportZmx}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                downloadTextFile(`${safeSlug}.csv`, exportToCsv(prescription), 'text/csv;charset=utf-8')
                onExportCompleted?.('csv')
              }}
              className="flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <FileSpreadsheet className="h-4 w-4 text-[var(--accent-emerald)]" />
              <span>{t.share.exportCsv}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                downloadTextFile(
                  `${safeSlug}.json`,
                  JSON.stringify(prescription, null, 2),
                  'application/json;charset=utf-8'
                )
                onExportCompleted?.('json')
              }}
              className="flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Download className="h-4 w-4 text-[var(--accent-amber)]" />
              <span>{t.share.exportJson}</span>
            </button>

            <button
              type="button"
              onClick={handlePngDownload}
              className="flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <ImageIcon className="h-4 w-4 text-[var(--accent-vermilion)]" />
              <span>{t.share.exportPng}</span>
            </button>
          </div>

          <div className="mt-3">
            <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImportFile} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center justify-center gap-1.5 border border-dashed border-[var(--border-strong)] py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{t.share.importJson}</span>
            </button>
            {importError && <div className="mt-1.5 text-xs text-[var(--accent-crimson)]">{importError}</div>}
          </div>
        </div>
      </div>
    </div>
  )
}
