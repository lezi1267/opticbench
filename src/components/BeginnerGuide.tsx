import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  Play,
  RotateCcw,
  Trophy,
  X
} from 'lucide-react'
import { Locale } from '../i18n'
import { ConceptId } from '../optics/glossary'
import { TOTAL_WALKTHROUGH_STEPS } from '../optics/walkthrough'

interface BeginnerGuideProps {
  visible: boolean
  completedCount: number
  onClose: () => void
  onResetProject: () => void
  onStepStartBlank: () => void
  onStepAddSinglet: () => void
  onStepZoomFocus: () => void
  onStepBuildDoublet: () => void
  onStepOptimize: () => void
  onStepAddField: () => void
  onStepOpenSave: () => void
  onStepOpenExport: () => void
  onOpenLabs: () => void
  onOpenConcept: (id: ConceptId) => void
  locale: Locale
}

interface ProjectStepSpec {
  id: string
  code: string
  short: string
  shortZh: string
  instruction: string
  instructionZh: string
  actionLabel: string
  actionLabelZh: string
  conceptId: ConceptId
  onAction: () => void
}

export function BeginnerGuide({
  visible,
  completedCount,
  onClose,
  onResetProject,
  onStepStartBlank,
  onStepAddSinglet,
  onStepZoomFocus,
  onStepBuildDoublet,
  onStepOptimize,
  onStepAddField,
  onStepOpenSave,
  onStepOpenExport,
  onOpenLabs,
  onOpenConcept,
  locale
}: BeginnerGuideProps) {
  const [viewingIdx, setViewingIdx] = useState(() =>
    Math.max(0, Math.min(TOTAL_WALKTHROUGH_STEPS, completedCount))
  )
  const prevCompletedRef = useRef(completedCount)
  const viewingIdxRef = useRef(viewingIdx)
  const autoAdvanceTimerRef = useRef<number | null>(null)
  viewingIdxRef.current = viewingIdx

  const isZh = locale === 'zh'
  const safeCompleted = Math.max(0, Math.min(TOTAL_WALKTHROUGH_STEPS, completedCount))
  const allDone = safeCompleted >= TOTAL_WALKTHROUGH_STEPS

  const clearAutoAdvance = () => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current)
      autoAdvanceTimerRef.current = null
    }
  }

  const navigateToStep = (nextIdx: number) => {
    clearAutoAdvance()
    setViewingIdx(nextIdx)
  }

  // Strictly edge-triggered auto-advance: ONLY when `completedCount` increments AND user was viewing that step.
  // Clicking Previous (<), Next (>), or any step pill NEVER changes `completedCount`, so it will NEVER snap back!
  useEffect(() => {
    const prev = prevCompletedRef.current
    prevCompletedRef.current = safeCompleted

    if (safeCompleted < prev) {
      clearAutoAdvance()
      setViewingIdx(Math.min(safeCompleted, TOTAL_WALKTHROUGH_STEPS - 1))
      return
    }

    if (safeCompleted > prev && viewingIdxRef.current === prev) {
      clearAutoAdvance()
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        autoAdvanceTimerRef.current = null
        setViewingIdx(safeCompleted)
      }, 550)
    }
  }, [safeCompleted])

  useEffect(() => () => clearAutoAdvance(), [])

  const steps: ProjectStepSpec[] = [
    {
      id: 'blank',
      code: '01',
      short: 'Blank Rail',
      shortZh: '空白台',
      instruction: 'Start from a clean blank optical rail with a 24 mm collimated beam.',
      instructionZh: '点击「新建空白台」，清空镜片，只保留 24 mm 平行入射光束作为项目起点。',
      actionLabel: 'New Blank Bench',
      actionLabelZh: '新建空白台',
      conceptId: 'epd',
      onAction: onStepStartBlank
    },
    {
      id: 'singlet',
      code: '02',
      short: 'First Lens',
      shortZh: '放单透镜',
      instruction: 'Insert a single N-BK7 glass singlet (+ Singlet or button) and watch Snell refraction focus light.',
      instructionZh: '点击右侧「+ 单透镜」或点本步按钮放入第一片 N-BK7 单透镜（需单块折射透镜），看平行光首次聚焦。',
      actionLabel: 'Insert N-BK7 Singlet',
      actionLabelZh: '放入 N-BK7 单透镜',
      conceptId: 'effl',
      onAction: onStepAddSinglet
    },
    {
      id: 'diagnose',
      code: '03',
      short: 'Diagnose Blur',
      shortZh: '查像差',
      instruction: 'Zoom into the focus caustic to inspect blue (F) vs red (C) color split (~1.5 mm) and spherical blur.',
      instructionZh: '点击画布「放大焦点」或本步按钮近看像面，亲眼诊断单透镜的轴向色差（LCA）与球差（LSA）。',
      actionLabel: 'Zoom Into Focus',
      actionLabelZh: '放大焦点诊断',
      conceptId: 'lca',
      onAction: onStepZoomFocus
    },
    {
      id: 'doublet',
      code: '04',
      short: 'Crown+Flint',
      shortZh: '双合消色差',
      instruction:
        'Build a Crown (N-BK7, Vd 64) + Flint (N-SF5, Vd 32) doublet: click the button, or add Surface #3 and set #2 to N-SF5.',
      instructionZh:
        '点本步按钮搭建初始双合透镜，或在表格「+ 表面」并将 #2 面改为火石玻璃 N-SF5（冕牌+火石胶合抵消色散）。',
      actionLabel: 'Build Starter Doublet',
      actionLabelZh: '搭建初始双合透镜',
      conceptId: 'abbe',
      onAction: onStepBuildDoublet
    },
    {
      id: 'optimize',
      code: '05',
      short: 'DLS Optimize',
      shortZh: 'DLS 优化',
      instruction: 'Run DLS Auto-Optimize to lock EFFL = 100±5 mm, |LCA| < 0.2 mm, and RMS spot < 35 µm.',
      instructionZh: '运行「DLS 自动优化」，将焦距锁在 100±5 mm、色差压至 < 0.2 mm 且光斑 RMS < 35 µm。',
      actionLabel: 'Run DLS Optimize',
      actionLabelZh: '运行 DLS 优化',
      conceptId: 'rms',
      onAction: onStepOptimize
    },
    {
      id: 'field',
      code: '06',
      short: 'Test Fields',
      shortZh: '测多视场',
      instruction: 'Add off-axis field angles (≥ 2°, e.g. 0° / 5°) in Beam & Source and inspect coma in Spot Diagram.',
      instructionZh: '在右侧「视场角」加入离轴视场（≥ 2°，如 0° / 5°），观察斜光束并在点列图对比边缘像质。',
      actionLabel: 'Add 0° / 5° Fields',
      actionLabelZh: '加入 0° / 5° 视场',
      conceptId: 'field',
      onAction: onStepAddField
    },
    {
      id: 'save',
      code: '07',
      short: 'Save Bench',
      shortZh: '保存作品',
      instruction: 'Open My Designs and actually click Save to store your 100 mm objective in your library.',
      instructionZh: '打开「我的方案」抽屉并点击「保存方案」，将你设计的 100 mm 消色差望远物镜正式存档。',
      actionLabel: 'Open Save Drawer',
      actionLabelZh: '打开保存抽屉',
      conceptId: 'bfl',
      onAction: onStepOpenSave
    },
    {
      id: 'export',
      code: '08',
      short: 'Export .zmx',
      shortZh: '导出处方',
      instruction: 'Open Share / Export and download .zmx / .csv / .json / .png or copy the share link to finish!',
      instructionZh: '打开「分享 / 导出」并实际下载 Zemax `.zmx` 处方或复制分享链接，完整光学项目正式竣工！',
      actionLabel: 'Share / Export .zmx',
      actionLabelZh: '导出 .zmx / 分享',
      conceptId: 'spotDiagram',
      onAction: onStepOpenExport
    }
  ]

  if (!visible) return null

  const showingSummary = allDone && viewingIdx >= steps.length
  const clampedStepIdx = Math.max(0, Math.min(steps.length - 1, viewingIdx))
  const current = steps[clampedStepIdx]
  const currentStatus: 'done' | 'active' | 'locked' =
    clampedStepIdx < safeCompleted ? 'done' : clampedStepIdx === safeCompleted ? 'active' : 'locked'
  const activeStepCode = steps[Math.min(safeCompleted, steps.length - 1)].code

  return (
    <div className="border-b border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs">
      {/* Row 1: Project Title + 8-Step Milestone Rail + Reset + Close */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-serif-plate text-xs font-semibold text-[var(--text-primary)]">
            {isZh ? '实战项目：从零造一支 100 mm 消色差望远物镜' : 'Guided Project: Build a 100 mm Achromatic Telescope Objective'}
          </span>

          {/* 8-Step Milestone Selector */}
          <div className="flex items-center border border-[var(--border-strong)] bg-[var(--bg-panel)]">
            {steps.map((s, idx) => {
              const isViewing = !showingSummary && idx === clampedStepIdx
              const isDone = idx < safeCompleted
              const isTarget = idx === safeCompleted && !allDone
              const isLocked = idx > safeCompleted

              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => navigateToStep(idx)}
                  title={`${s.code} · ${isZh ? s.shortZh : s.short}${
                    isDone
                      ? isZh
                        ? '（已完成）'
                        : ' (Done)'
                      : isTarget
                        ? isZh
                          ? '（当前进行中）'
                          : ' (Current Step)'
                        : isZh
                          ? '（未解锁，点击仅预览）'
                          : ' (Locked — preview only)'
                  }`}
                  className={`font-mono-num flex items-center gap-0.5 border-r border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] last:border-r-0 transition-colors ${
                    isViewing
                      ? isLocked
                        ? 'bg-[var(--text-secondary)] font-semibold text-[var(--bg-panel)]'
                        : 'bg-[var(--accent-primary)] font-semibold text-[var(--accent-primary-ink)]'
                      : isDone
                        ? 'bg-[var(--accent-emerald)]/12 font-semibold text-[var(--accent-emerald)] hover:bg-[var(--bg-hover)]'
                        : isTarget
                          ? 'bg-[var(--accent-vermilion)]/15 font-bold text-[var(--accent-vermilion)] hover:bg-[var(--accent-vermilion)]/25'
                          : 'text-[var(--text-muted)] opacity-65 hover:bg-[var(--bg-hover)] hover:opacity-100'
                  }`}
                >
                  {isDone ? <Check className="h-2.5 w-2.5" /> : <span>{s.code}</span>}
                </button>
              )
            })}
          </div>

          <span className="font-mono-num text-[10px] font-semibold text-[var(--text-muted)]">
            {safeCompleted}/{steps.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {safeCompleted > 0 && (
            <button
              type="button"
              onClick={() => {
                clearAutoAdvance()
                setViewingIdx(0)
                onResetProject()
              }}
              className="flex items-center gap-1 border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              title={isZh ? '清空进度，从第 01 步重新开始实战项目' : 'Reset progress and restart from Step 01'}
            >
              <RotateCcw className="h-2.5 w-2.5" />
              <span>{isZh ? '重新开始' : 'Restart'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            title={isZh ? '收起实战引导' : 'Hide project walkthrough'}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Row 2: Active Step Instruction + Strict Status Action + Concept + Prev/Next */}
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-1.5">
        {showingSummary ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--accent-emerald)]">
              <Trophy className="h-3.5 w-3.5 shrink-0" />
              <span>
                {isZh
                  ? '恭喜！你已经严格按工程流程，从空白台完成了一支 100 mm 消色差望远物镜的设计、优化、存档与导出！'
                  : 'Project Complete! You designed, optimized, field-tested, saved, and exported a 100 mm achromatic objective from scratch.'}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => navigateToStep(steps.length - 1)}
                className="border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                {isZh ? '回顾步骤' : 'Review Steps'}
              </button>
              <button
                type="button"
                onClick={onOpenLabs}
                className="bg-[var(--accent-primary)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-primary-ink)] hover:bg-[var(--accent-primary-hover)]"
              >
                {isZh ? '挑战 6 个进阶实验 →' : 'Try 6 Optical Labs →'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex min-w-0 flex-1 items-center gap-2">
              {currentStatus === 'done' && (
                <span className="font-mono-num flex shrink-0 items-center gap-1 border border-[var(--accent-emerald)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-emerald)]">
                  <Check className="h-2.5 w-2.5" />
                  <span>{isZh ? `已完成 ${current.code}` : `DONE ${current.code}`}</span>
                </span>
              )}
              {currentStatus === 'active' && (
                <span className="font-mono-num shrink-0 bg-[var(--accent-vermilion)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {isZh ? `当前 ${current.code}` : `STEP ${current.code}`}
                </span>
              )}
              {currentStatus === 'locked' && (
                <span className="font-mono-num flex shrink-0 items-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-panel)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                  <Lock className="h-2.5 w-2.5" />
                  <span>{isZh ? `未解锁 · 先做 ${activeStepCode}` : `LOCKED · DO ${activeStepCode}`}</span>
                </span>
              )}

              <span className="shrink-0 font-semibold text-[var(--text-primary)]">
                {isZh ? current.shortZh : current.short}:
              </span>
              <span
                className="min-w-0 truncate text-[11px] text-[var(--text-secondary)]"
                title={isZh ? current.instructionZh : current.instruction}
              >
                {isZh ? current.instructionZh : current.instruction}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {currentStatus === 'active' && (
                <button
                  type="button"
                  onClick={current.onAction}
                  className="flex items-center gap-1 border border-[var(--accent-primary)] bg-[var(--bg-panel)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-ink)]"
                >
                  <Play className="h-2.5 w-2.5" />
                  <span>{isZh ? current.actionLabelZh : current.actionLabel}</span>
                </button>
              )}

              {currentStatus === 'done' && (
                <button
                  type="button"
                  onClick={() => navigateToStep(allDone ? steps.length : safeCompleted)}
                  className="flex items-center gap-1 border border-[var(--accent-emerald)] bg-[var(--bg-panel)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-emerald)] hover:bg-[var(--accent-emerald)] hover:text-white"
                >
                  <span>
                    {allDone
                      ? isZh
                        ? '查看竣工总结'
                        : 'View Summary'
                      : isZh
                        ? `回到当前第 ${activeStepCode} 步`
                        : `Go to Step ${activeStepCode}`}
                  </span>
                  <ArrowRight className="h-2.5 w-2.5" />
                </button>
              )}

              {currentStatus === 'locked' && (
                <button
                  type="button"
                  onClick={() => navigateToStep(safeCompleted)}
                  className="flex items-center gap-1 border border-[var(--accent-vermilion)] bg-[var(--bg-panel)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-vermilion)] hover:bg-[var(--accent-vermilion)] hover:text-white"
                >
                  <span>{isZh ? `先去完成第 ${activeStepCode} 步` : `Do Step ${activeStepCode} First`}</span>
                  <ArrowRight className="h-2.5 w-2.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenConcept(current.conceptId)}
                className="flex items-center gap-1 border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--accent-vermilion)]"
              >
                <BookOpen className="h-3 w-3" />
                <span>{isZh ? '看概念' : 'Concept'}</span>
              </button>

              <div className="flex items-center border border-[var(--border-subtle)] bg-[var(--bg-panel)]">
                <button
                  type="button"
                  disabled={clampedStepIdx === 0}
                  onClick={() => navigateToStep(Math.max(0, clampedStepIdx - 1))}
                  className="p-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-35"
                  aria-label={isZh ? '上一步' : 'Previous step'}
                  title={isZh ? '查看上一步（不会自动跳回）' : 'Previous step'}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!allDone && clampedStepIdx === steps.length - 1}
                  onClick={() =>
                    navigateToStep(allDone ? Math.min(steps.length, clampedStepIdx + 1) : Math.min(steps.length - 1, clampedStepIdx + 1))
                  }
                  className="border-l border-[var(--border-subtle)] p-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-35"
                  aria-label={isZh ? '下一步' : 'Next step'}
                  title={isZh ? '查看下一步' : 'Next step'}
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
