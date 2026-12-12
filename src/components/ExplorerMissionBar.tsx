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

export const TOTAL_EXPLORER_MISSIONS = 5

interface ExplorerMissionBarProps {
  visible: boolean
  completedCount: number
  onClose: () => void
  onResetMissions: () => void
  onMissionSunlight: () => void
  onMissionRainbow: () => void
  onMissionMyopia: () => void
  onMissionMirror: () => void
  onMissionTelescope: () => void
  onSwitchToEngineer: () => void
  onOpenConcept: (id: ConceptId) => void
  locale: Locale
}

interface ExplorerMissionSpec {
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

export function ExplorerMissionBar({
  visible,
  completedCount,
  onClose,
  onResetMissions,
  onMissionSunlight,
  onMissionRainbow,
  onMissionMyopia,
  onMissionMirror,
  onMissionTelescope,
  onSwitchToEngineer,
  onOpenConcept,
  locale
}: ExplorerMissionBarProps) {
  const [viewingIdx, setViewingIdx] = useState(() =>
    Math.max(0, Math.min(TOTAL_EXPLORER_MISSIONS, completedCount))
  )
  const prevCompletedRef = useRef(completedCount)
  const viewingIdxRef = useRef(viewingIdx)
  const timerRef = useRef<number | null>(null)
  viewingIdxRef.current = viewingIdx

  const isZh = locale === 'zh'
  const safeCompleted = Math.max(0, Math.min(TOTAL_EXPLORER_MISSIONS, completedCount))
  const allDone = safeCompleted >= TOTAL_EXPLORER_MISSIONS

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const navigateTo = (nextIdx: number) => {
    clearTimer()
    setViewingIdx(nextIdx)
  }

  useEffect(() => {
    const prev = prevCompletedRef.current
    prevCompletedRef.current = safeCompleted

    if (safeCompleted < prev) {
      clearTimer()
      setViewingIdx(Math.min(safeCompleted, TOTAL_EXPLORER_MISSIONS - 1))
      return
    }
    if (safeCompleted > prev && viewingIdxRef.current === prev) {
      clearTimer()
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null
        setViewingIdx(safeCompleted)
      }, 550)
    }
  }, [safeCompleted])

  useEffect(() => () => clearTimer(), [])

  const missions: ExplorerMissionSpec[] = [
    {
      id: 'sunlight',
      code: '01',
      short: 'Focus Sunlight',
      shortZh: '放大镜聚光',
      instruction: 'Load the Magnifying Glass, then move the Screen (or click Auto-Focus) until sunlight gathers to a sharp dot!',
      instructionZh: '打开「放大镜聚光」，拖动右侧「屏幕位置」（或点自动对齐）把平行太阳光聚成一个最亮小点！',
      actionLabel: 'Open Magnifying Glass',
      actionLabelZh: '打开放大镜实验',
      conceptId: 'effl',
      onAction: onMissionSunlight
    },
    {
      id: 'rainbow',
      code: '02',
      short: 'Spot the Rainbow',
      shortZh: '发现彩虹色散',
      instruction: 'Open the Rainbow Crystal lens and click Zoom Focus to see why glass bends blue light harder than red light!',
      instructionZh: '打开「彩虹水晶镜」并点击画布「放大焦点」，亲眼看蓝光为什么比红光提前聚焦！',
      actionLabel: 'Inspect Rainbow Split',
      actionLabelZh: '近看彩虹分离',
      conceptId: 'lca',
      onAction: onMissionRainbow
    },
    {
      id: 'myopia',
      code: '03',
      short: 'Cure Myopia',
      shortZh: '矫正近视眼',
      instruction: 'Open the Nearsighted Eye model and put on concave glasses (or adjust strength) so rays land sharply on the retina!',
      instructionZh: '打开「近视眼与眼镜」，点「戴上近视凹透镜」或调度数，把提前交叉的焦点推回视网膜上！',
      actionLabel: 'Try Nearsighted Eye',
      actionLabelZh: '打开近视眼模型',
      conceptId: 'radius',
      onAction: onMissionMyopia
    },
    {
      id: 'mirror',
      code: '04',
      short: 'Mirror Magic',
      shortZh: '太阳灶零色散',
      instruction: 'Try the Parabolic Solar Mirror (k = −1) and verify that reflection gathers all colors with ZERO rainbow fringe!',
      instructionZh: '试试「太阳灶反光镜（抛物面）」，见证光的反射如何把所有颜色完美聚于一点、零彩虹边！',
      actionLabel: 'Test Solar Mirror',
      actionLabelZh: '体验太阳灶反光',
      conceptId: 'conic',
      onAction: onMissionMirror
    },
    {
      id: 'telescope',
      code: '05',
      short: 'Star Telescope',
      shortZh: '无色边望远镜',
      instruction: 'Load the 2-glass Star Telescope (Crown + Flint) and see how gluing two opposite glasses erases rainbow blur!',
      instructionZh: '打开「观星望远镜」（冕牌+火石双片玻璃），看科学家如何用两块玻璃互相抵消彩虹色边！',
      actionLabel: 'Launch Star Telescope',
      actionLabelZh: '体验消色差望远镜',
      conceptId: 'abbe',
      onAction: onMissionTelescope
    }
  ]

  if (!visible) return null

  const showingSummary = allDone && viewingIdx >= missions.length
  const clampedIdx = Math.max(0, Math.min(missions.length - 1, viewingIdx))
  const current = missions[clampedIdx]
  const status: 'done' | 'active' | 'locked' =
    clampedIdx < safeCompleted ? 'done' : clampedIdx === safeCompleted ? 'active' : 'locked'
  const activeCode = missions[Math.min(safeCompleted, missions.length - 1)].code

  return (
    <div className="border-b border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-serif-plate text-xs font-semibold text-[var(--text-primary)]">
            {isZh ? '小小光学家：5 关趣味光学探险' : 'Junior Optics Explorer: 5 Hands-On Science Missions'}
          </span>

          <div className="flex items-center border border-[var(--border-strong)] bg-[var(--bg-panel)]">
            {missions.map((m, idx) => {
              const isViewing = !showingSummary && idx === clampedIdx
              const isDone = idx < safeCompleted
              const isTarget = idx === safeCompleted && !allDone
              const isLocked = idx > safeCompleted
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => navigateTo(idx)}
                  title={`${m.code} · ${isZh ? m.shortZh : m.short}`}
                  className={`font-mono-num flex items-center gap-0.5 border-r border-[var(--border-subtle)] px-2 py-0.5 text-[10px] last:border-r-0 transition-colors ${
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
                  {isDone ? <Check className="h-2.5 w-2.5" /> : <span>{m.code}</span>}
                </button>
              )
            })}
          </div>

          <span className="font-mono-num text-[10px] font-semibold text-[var(--text-muted)]">
            {safeCompleted}/{missions.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {safeCompleted > 0 && (
            <button
              type="button"
              onClick={() => {
                clearTimer()
                setViewingIdx(0)
                onResetMissions()
              }}
              className="flex items-center gap-1 border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              <span>{isZh ? '重玩' : 'Restart'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            title={isZh ? '收起探险提示' : 'Hide missions'}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-1.5">
        {showingSummary ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-emerald)]">
              <Trophy className="h-3.5 w-3.5 shrink-0" />
              <span>
                {isZh
                  ? '太棒了！你已经通关全部 5 个趣味光学实验，掌握了聚光、彩虹色散、近视眼镜和反射望远镜原理！'
                  : 'Awesome! You completed all 5 science missions — sunlight focus, rainbows, myopia glasses, parabolic mirrors, and telescopes!'}
              </span>
            </div>
            <button
              type="button"
              onClick={onSwitchToEngineer}
              className="shrink-0 bg-[var(--accent-primary)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-primary-ink)] hover:bg-[var(--accent-primary-hover)]"
            >
              {isZh ? '进阶到工程模式 →' : 'Level Up to Engineer Mode →'}
            </button>
          </div>
        ) : (
          <>
            <div className="flex min-w-0 flex-1 items-center gap-2">
              {status === 'done' && (
                <span className="font-mono-num flex shrink-0 items-center gap-1 border border-[var(--accent-emerald)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-emerald)]">
                  <Check className="h-2.5 w-2.5" />
                  <span>{isZh ? `已通关 ${current.code}` : `DONE ${current.code}`}</span>
                </span>
              )}
              {status === 'active' && (
                <span className="font-mono-num shrink-0 bg-[var(--accent-vermilion)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {isZh ? `第 ${current.code} 关` : `MISSION ${current.code}`}
                </span>
              )}
              {status === 'locked' && (
                <span className="font-mono-num flex shrink-0 items-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-panel)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                  <Lock className="h-2.5 w-2.5" />
                  <span>{isZh ? `先过第 ${activeCode} 关` : `DO ${activeCode} FIRST`}</span>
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
              {status === 'active' && (
                <button
                  type="button"
                  onClick={current.onAction}
                  className="flex items-center gap-1 border border-[var(--accent-primary)] bg-[var(--bg-panel)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-ink)]"
                >
                  <Play className="h-2.5 w-2.5" />
                  <span>{isZh ? current.actionLabelZh : current.actionLabel}</span>
                </button>
              )}
              {status === 'done' && (
                <button
                  type="button"
                  onClick={() => navigateTo(allDone ? missions.length : safeCompleted)}
                  className="flex items-center gap-1 border border-[var(--accent-emerald)] bg-[var(--bg-panel)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-emerald)] hover:bg-[var(--accent-emerald)] hover:text-white"
                >
                  <span>{allDone ? (isZh ? '查看奖章' : 'View Badge') : isZh ? `去第 ${activeCode} 关` : `Go to ${activeCode}`}</span>
                  <ArrowRight className="h-2.5 w-2.5" />
                </button>
              )}
              {status === 'locked' && (
                <button
                  type="button"
                  onClick={() => navigateTo(safeCompleted)}
                  className="flex items-center gap-1 border border-[var(--accent-vermilion)] bg-[var(--bg-panel)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-vermilion)] hover:bg-[var(--accent-vermilion)] hover:text-white"
                >
                  <span>{isZh ? `先玩第 ${activeCode} 关` : `Play Mission ${activeCode}`}</span>
                  <ArrowRight className="h-2.5 w-2.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenConcept(current.conceptId)}
                className="flex items-center gap-1 border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--accent-vermilion)]"
              >
                <BookOpen className="h-3 w-3" />
                <span>{isZh ? '小原理' : 'Why?'}</span>
              </button>

              <div className="flex items-center border border-[var(--border-subtle)] bg-[var(--bg-panel)]">
                <button
                  type="button"
                  disabled={clampedIdx === 0}
                  onClick={() => navigateTo(Math.max(0, clampedIdx - 1))}
                  className="p-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-35"
                  aria-label="Previous mission"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!allDone && clampedIdx === missions.length - 1}
                  onClick={() =>
                    navigateTo(allDone ? Math.min(missions.length, clampedIdx + 1) : Math.min(missions.length - 1, clampedIdx + 1))
                  }
                  className="border-l border-[var(--border-subtle)] p-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-35"
                  aria-label="Next mission"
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
