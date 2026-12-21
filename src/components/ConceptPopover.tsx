import { useEffect } from 'react'
import { BookOpen, Lightbulb, Sparkles, X } from 'lucide-react'
import { Locale } from '../i18n'
import { ConceptId, GLOSSARY_ORDER, OPTICAL_CONCEPTS } from '../optics/glossary'

interface ConceptPopoverProps {
  activeConcept: ConceptId | null
  onSelectConcept: (id: ConceptId | null) => void
  locale: Locale
}

export function ConceptPopover({ activeConcept, onSelectConcept, locale }: ConceptPopoverProps) {
  useEffect(() => {
    if (!activeConcept) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSelectConcept(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeConcept, onSelectConcept])

  if (!activeConcept) return null
  const concept = OPTICAL_CONCEPTS[activeConcept]
  if (!concept) return null

  const isZh = locale === 'zh'

  return (
    <div
      role="dialog"
      aria-label={isZh ? concept.termZh : concept.term}
      className="fixed bottom-4 left-4 z-50 max-h-[calc(100vh-5rem)] w-[min(92vw,420px)] overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-panel)] p-4 animate-reveal lg:left-[66px]"
      style={{ boxShadow: 'var(--shadow-popover)' }}
    >
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="h-4 w-4 shrink-0 text-[var(--accent-vermilion)]" />
          <h3 className="font-serif-plate truncate text-base font-semibold text-[var(--text-primary)]">
            {isZh ? concept.termZh : concept.term}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => onSelectConcept(null)}
          className="p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          aria-label={isZh ? '关闭光学概念卡片' : 'Close concept note'}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-2.5 text-xs font-semibold text-[var(--accent-primary)]">
        {isZh ? concept.shortZh : concept.short}
      </p>

      <div className="mt-2.5 flex items-start gap-2 border border-[var(--accent-amber)]/35 bg-[var(--accent-amber)]/8 px-2.5 py-2 text-[11px] text-[var(--text-primary)]">
        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-amber)]" />
        <div className="leading-relaxed">
          <span className="font-semibold text-[var(--accent-amber)]">
            {isZh ? '生活小比喻：' : 'Everyday Analogy: '}
          </span>
          {isZh ? concept.analogyZh : concept.analogy}
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
        {isZh ? concept.explanationZh : concept.explanation}
      </p>

      {concept.formula && (
        <div className="font-mono-num mt-2.5 border border-[var(--border-subtle)] bg-[var(--bg-bench)] px-2.5 py-1.5 text-[11px] text-[var(--text-primary)]">
          {concept.formula}
        </div>
      )}

      <div className="mt-3 flex items-start gap-2 border border-[var(--accent-emerald)]/40 bg-[var(--accent-emerald)]/8 px-2.5 py-2 text-[11px] text-[var(--text-primary)]">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-emerald)]" />
        <span className="leading-relaxed">{isZh ? concept.tryItZh : concept.tryIt}</span>
      </div>

      <div className="mt-3 border-t border-[var(--border-subtle)] pt-2.5">
        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {isZh ? '光学基础概念索引' : 'Optical Concepts Index'}
        </div>
        <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pb-1">
          {GLOSSARY_ORDER.map((id) => {
            const c = OPTICAL_CONCEPTS[id]
            const active = id === activeConcept
            const label = isZh ? c.termZh.split('（')[0] : c.term.split(' (')[0]
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectConcept(id)}
                className={`border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-bench)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
