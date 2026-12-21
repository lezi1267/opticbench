import { useState } from 'react'
import { ArrowLeft, Award, BookOpen, CheckCircle2, ChevronRight, Circle, HelpCircle, RotateCcw, X } from 'lucide-react'
import { COPY, Locale } from '../i18n'
import { StoredChallengeProgress } from '../lib/backend'
import { OPTICAL_CHALLENGES, OpticalChallenge, evaluateChallenge } from '../optics/challenges'
import { ConceptId, OPTICAL_CONCEPTS } from '../optics/glossary'
import { OpticalMetrics, OpticalPrescription } from '../optics/types'
import { MiniRayPreview } from './MiniRayPreview'

interface ChallengesViewProps {
  progressMap: Record<string, StoredChallengeProgress>
  onLaunchChallenge: (challenge: OpticalChallenge) => void
  theme: 'dark' | 'light'
  locale: Locale
}

export function ChallengesView({ progressMap, onLaunchChallenge, theme, locale }: ChallengesViewProps) {
  const t = COPY[locale]
  const completedCount = OPTICAL_CHALLENGES.filter((c) => progressMap[c.id]?.completed).length

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--bg-bench)] px-5 py-7 sm:px-9">
      <div className="mx-auto max-w-6xl">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-strong)] pb-5">
          <div className="max-w-2xl">
            <h1 className="font-serif-plate text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              {t.labs.heading}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">{t.labs.subtitle}</p>
          </div>
          <div className="flex items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-panel)] px-3.5 py-2">
            <Award className="h-4 w-4 text-[var(--accent-emerald)]" />
            <span className="font-mono-num text-sm font-semibold text-[var(--text-primary)]">
              {completedCount} / {OPTICAL_CHALLENGES.length}
            </span>
            <span className="text-xs text-[var(--text-secondary)]">{t.labs.completed}</span>
          </div>
        </div>

        {/* Hairline Architectural Folio Grid */}
        <div className="grid grid-cols-1 border-l border-t border-[var(--border-strong)] md:grid-cols-2 lg:grid-cols-3">
          {OPTICAL_CHALLENGES.map((challenge) => {
            const prog = progressMap[challenge.id]
            const isDone = Boolean(prog?.completed)
            const diffLabel = locale === 'zh' ? challenge.difficultyZh : challenge.difficulty

            return (
              <article
                key={challenge.id}
                className="flex flex-col justify-between border-b border-r border-[var(--border-strong)] bg-[var(--bg-panel)] p-5 transition-colors hover:bg-[var(--bg-elevated)]/40"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono-num font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {locale === 'zh'
                        ? `实验 0${challenge.order} · ${diffLabel}`
                        : `Plate 0${challenge.order} · ${diffLabel}`}
                    </span>

                    {isDone ? (
                      <span className="font-mono-num border border-[var(--accent-emerald)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-emerald)]">
                        {locale === 'zh' ? '已通关' : 'PASSED'}
                      </span>
                    ) : (
                      <span className="font-mono-num text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        {t.labs.inProgress}
                      </span>
                    )}
                  </div>

                  <MiniRayPreview prescription={challenge.starter} theme={theme} />

                  <h2 className="font-serif-plate mt-3.5 text-lg font-semibold leading-snug text-[var(--text-primary)]">
                    {locale === 'zh' ? challenge.titleZh : challenge.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {locale === 'zh' ? challenge.summaryZh : challenge.summary}
                  </p>
                  <div className="mt-2.5 text-[11px] font-semibold text-[var(--accent-vermilion)]">
                    {locale === 'zh' ? challenge.conceptZh : challenge.concept}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                  <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                    {prog?.best_rms_um != null
                      ? locale === 'zh'
                        ? `最佳 RMS ${prog.best_rms_um.toFixed(1)} µm`
                        : `Best RMS ${prog.best_rms_um.toFixed(1)} µm`
                      : locale === 'zh'
                        ? `${challenge.criteria.length} 项达标指标`
                        : `${challenge.criteria.length} criteria`}
                  </div>
                  <button
                    type="button"
                    onClick={() => onLaunchChallenge(challenge)}
                    className="flex items-center gap-1 bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary-ink)] transition-colors hover:bg-[var(--accent-primary-hover)]"
                  >
                    <span>{isDone ? t.labs.continueLab : t.labs.startLab}</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </div>
  )
}

interface ActiveChallengeBarProps {
  challenge: OpticalChallenge
  metrics: OpticalMetrics
  prescription: OpticalPrescription
  onReset: () => void
  onBackToLabs: () => void
  onExit: () => void
  onOpenConcept: (id: ConceptId) => void
  locale: Locale
}

const LAB_CONCEPT_LINKS: Record<string, ConceptId[]> = {
  'lab-1-focus-finder': ['effl', 'bfl', 'radius'],
  'lab-2-spherical-bending': ['lsa', 'rms', 'radius'],
  'lab-3-achromatic-doublet': ['lca', 'abbe', 'fraunhofer'],
  'lab-4-aspheric-fast': ['conic', 'fnum', 'lsa'],
  'lab-5-parabolic-mirror': ['conic', 'thickness', 'airy'],
  'lab-6-apochromat': ['abbe', 'lca', 'rms']
}

export function ActiveChallengeBar({
  challenge,
  metrics,
  prescription,
  onReset,
  onBackToLabs,
  onExit,
  onOpenConcept,
  locale
}: ActiveChallengeBarProps) {
  const [showHints, setShowHints] = useState(true)
  const t = COPY[locale]
  const evalRes = evaluateChallenge(challenge, metrics, prescription)
  const hints = locale === 'zh' ? challenge.hintsZh : challenge.hints
  const relatedConcepts = LAB_CONCEPT_LINKS[challenge.id] ?? ['effl', 'rms']

  return (
    <div
      className={`border-b px-4 py-2.5 transition-colors ${
        evalRes.completed
          ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald)]/10'
          : 'border-[var(--border-strong)] bg-[var(--bg-elevated)]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-serif-plate text-sm font-semibold text-[var(--text-primary)]">
            {locale === 'zh' ? challenge.titleZh : challenge.title}
          </span>
          {evalRes.completed && (
            <span className="font-mono-num inline-flex items-center gap-1 border border-[var(--accent-emerald)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-emerald)]">
              <CheckCircle2 className="h-3 w-3" />
              <span>{t.labs.missionPassed}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onBackToLabs}
            className="flex items-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-panel)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>{locale === 'zh' ? '返回闯关列表' : 'All Labs'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowHints((v) => !v)}
            className="flex items-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-panel)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <HelpCircle className="h-3 w-3" />
            <span>{showHints ? t.labs.hideHints : t.labs.showHints}</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-panel)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{t.labs.resetLab}</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            title={locale === 'zh' ? '退出闯关并保留当前光路在自由工作台' : 'Exit lab & keep lens in workbench'}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Criteria Verification Stamps */}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {evalRes.results.map((r) => (
          <div
            key={r.id}
            className={`font-mono-num flex items-center gap-1.5 border px-2 py-0.5 text-[11px] ${
              r.passed
                ? 'border-[var(--accent-emerald)] bg-[var(--bg-panel)] text-[var(--accent-emerald)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-panel)] text-[var(--text-secondary)]'
            }`}
          >
            {r.passed ? <CheckCircle2 className="h-3 w-3 shrink-0" /> : <Circle className="h-3 w-3 shrink-0" />}
            <span className="font-sans font-medium">{locale === 'zh' ? r.labelZh : r.label}:</span>
            <span className="font-semibold text-[var(--text-primary)]">{r.currentText}</span>
            <span className="text-[var(--text-muted)]">({r.targetText})</span>
          </div>
        ))}
      </div>

      {showHints && (
        <div className="mt-2 border-t border-[var(--border-subtle)] pt-2">
          <ol className="space-y-0.5 text-xs text-[var(--text-secondary)]">
            {hints.map((h, i) => (
              <li key={i} className="leading-relaxed">
                <span className="font-mono-num mr-1.5 font-semibold text-[var(--accent-vermilion)]">
                  {locale === 'zh' ? `步骤 ${i + 1}：` : `Step ${i + 1}:`}
                </span>
                {h}
              </li>
            ))}
          </ol>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
              <BookOpen className="h-3 w-3" />
              <span>{locale === 'zh' ? '相关基本概念：' : 'Key concepts:'}</span>
            </span>
            {relatedConcepts.map((cid) => {
              const concept = OPTICAL_CONCEPTS[cid]
              const pillLabel =
                locale === 'zh' ? concept.termZh.split('（')[0] : concept.term.split(' (')[0]
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => onOpenConcept(cid)}
                  className={`border border-[var(--border-strong)] bg-[var(--bg-panel)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)] hover:border-[var(--accent-vermilion)] hover:text-[var(--accent-vermilion)] ${
                    locale === 'zh' ? '' : 'font-mono-num uppercase'
                  }`}
                >
                  {pillLabel}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
