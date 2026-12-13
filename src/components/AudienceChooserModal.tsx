import { ArrowRight, Check, GraduationCap, Languages, Microscope, X } from 'lucide-react'
import { Locale } from '../i18n'

interface AudienceChooserModalProps {
  open: boolean
  onChoose: (mode: 'explorer' | 'engineer') => void
  onDismiss: () => void
  locale: Locale
  onToggleLocale: () => void
}

export function AudienceChooserModal({
  open,
  onChoose,
  onDismiss,
  locale,
  onToggleLocale
}: AudienceChooserModalProps) {
  if (!open) return null
  const isZh = locale === 'zh'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isZh ? '选择你的光学实验室模式' : 'Choose your OpticBench mode'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
    >
      <div
        className="w-full max-w-2xl border border-[var(--border-strong)] bg-[var(--bg-panel)] p-5 sm:p-6 animate-reveal"
        style={{ boxShadow: 'var(--shadow-popover)' }}
      >
        {/* Top bar */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5">
          <div>
            <div className="font-mono-num text-[10px] font-semibold uppercase tracking-widest text-[var(--accent-vermilion)]">
              OPTICBENCH · {isZh ? '交互式真实 3D 光学实验室' : 'INTERACTIVE 3D RAY-TRACING LAB'}
            </div>
            <h2 className="font-serif-plate mt-1 text-xl font-semibold text-[var(--text-primary)]">
              {isZh ? '选择适合你的进入方式' : 'Choose Your Optical Bench'}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {isZh
                ? '两种模式底层共用完全相同的真实 3D 斯涅耳物理引擎，你可以随时在顶栏一键切换。'
                : 'Both modes run the exact same 3D Snell ray-tracing physics engine underneath — switch anytime in the top bar.'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleLocale}
              className="flex items-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-2 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              title={isZh ? 'Switch to English' : '切换中文'}
            >
              <Languages className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>{isZh ? 'EN' : '中文'}</span>
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label={isZh ? '关闭' : 'Close'}
              className="p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Two Side-by-Side Archival Role Cards */}
        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {/* Card 1: K-12 & Curious Beginners */}
          <button
            type="button"
            onClick={() => onChoose('explorer')}
            className="group flex flex-col justify-between border-2 border-[var(--accent-vermilion)]/65 bg-[var(--bg-bench)] p-4 text-left transition-colors hover:border-[var(--accent-vermilion)] hover:bg-[var(--bg-elevated)]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-8 w-8 items-center justify-center bg-[var(--accent-vermilion)] text-white">
                  <GraduationCap className="h-4 w-4" />
                </span>
                <span className="font-mono-num border border-[var(--accent-vermilion)]/50 bg-[var(--accent-vermilion)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--accent-vermilion)]">
                  {isZh ? '中小学生 / 零基础推荐' : 'K-12 & BEGINNERS'}
                </span>
              </div>

              <h3 className="font-serif-plate mt-3 text-base font-semibold text-[var(--text-primary)]">
                {isZh ? '探索模式 · 趣味生活光学' : 'Explorer Mode · Everyday Optics'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {isZh
                  ? '去掉复杂公式和表格，从放大镜、近视眼镜和彩虹入手，边拖滑块边看大白话物理解说。'
                  : 'Zero intimidating spreadsheets — explore magnifying glasses, nearsighted eye correction, rainbows, and solar mirrors.'}
              </p>

              <ul className="mt-3 space-y-1.5 text-[11px] text-[var(--text-secondary)]">
                <li className="flex items-start gap-1.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-emerald)]" />
                  <span>{isZh ? '近视眼戴凹透镜实时矫正「视网膜」聚焦' : 'Interactive Nearsighted Eye + Concave Glasses simulator'}</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-emerald)]" />
                  <span>{isZh ? '6 大生活光学模型 + 5 关小小光学家探险' : '6 everyday optical toys + 5 hands-on science missions'}</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-emerald)]" />
                  <span>{isZh ? '18 张带「生活小比喻」的一键科普卡' : '18 plain-language concept cards with everyday analogies'}</span>
                </li>
              </ul>
            </div>

            <div className="mt-4 flex items-center justify-between bg-[var(--accent-vermilion)] px-3 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-[var(--accent-vermilion-hover)]">
              <span>{isZh ? '进入探索模式' : 'Start Exploring'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </button>

          {/* Card 2: University & Optical Engineers */}
          <button
            type="button"
            onClick={() => onChoose('engineer')}
            className="group flex flex-col justify-between border-2 border-[var(--border-strong)] bg-[var(--bg-bench)] p-4 text-left transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-8 w-8 items-center justify-center bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]">
                  <Microscope className="h-4 w-4" />
                </span>
                <span className="font-mono-num border border-[var(--border-strong)] bg-[var(--bg-panel)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent-primary)]">
                  {isZh ? '大学 / 光学工程' : 'UNIVERSITY & PRO LAB'}
                </span>
              </div>

              <h3 className="font-serif-plate mt-3 text-base font-semibold text-[var(--text-primary)]">
                {isZh ? '工程模式 · 专业镜头设计台' : 'Engineer Mode · Optical CAD Lab'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {isZh
                  ? '完整 Zemax 风格镜头数据表、多视场像差分析、LM-DLS 阻尼最小二乘优化与 .zmx 工程导出。'
                  : 'Full Zemax-style Lens Data Editor, multi-field ray fans, Abbe glass map, LM-DLS optimization, and .zmx export.'}
              </p>

              <ul className="mt-3 space-y-1.5 text-[11px] text-[var(--text-secondary)]">
                <li className="flex items-start gap-1.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                  <span>{isZh ? '8 步实战项目：从空白台造 100 mm 消色差望远镜' : '8-step project: build a 100 mm achromatic objective'}</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                  <span>{isZh ? '6 个物理实测闯关实验（含非球面、复消色差）' : '6 physics-graded labs (Coddington, aspherics, APO)'}</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                  <span>{isZh ? '含 MNEG/MNCA 边厚防碰撞约束与 Zemax 导出' : 'MNEG/MNCA edge-thickness constraints & .zmx export'}</span>
                </li>
              </ul>
            </div>

            <div className="mt-4 flex items-center justify-between bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-[var(--accent-primary-ink)] transition-colors group-hover:bg-[var(--accent-primary-hover)]">
              <span>{isZh ? '进入工程模式' : 'Open Engineer Lab'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </button>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-muted)]">
          <span>
            {isZh
              ? '免登录即可直接做实验；顶栏「探索 / 工程」按钮随时可自由切换。'
              : 'No account needed to play — switch between Explore & Engineer anytime from the top bar.'}
          </span>
          <span className="font-mono-num text-[10px]">
            {isZh ? '课堂直达：?mode=explore' : 'Classroom shortcut: ?mode=explore'}
          </span>
        </div>
      </div>
    </div>
  )
}
