import {
  Camera,
  Eye,
  Focus,
  Glasses,
  Lightbulb,
  Microscope,
  Plus,
  Search,
  Sparkles,
  Sun,
  Telescope
} from 'lucide-react'
import { Locale } from '../i18n'
import { isGlassMedium } from '../optics/glasses'
import { ConceptId } from '../optics/glossary'
import {
  applyMyopiaGlasses,
  isMyopiaEyeModel,
  isMyopiaGlassesWearing
} from '../optics/presets'
import {
  OpticalMetrics,
  OpticalPrescription,
  OpticalSurface,
  WAVELENGTHS,
  WAVELENGTH_ORDER,
  WavelengthId
} from '../optics/types'

interface ExplorerSidebarProps {
  prescription: OpticalPrescription
  metrics: OpticalMetrics
  onSelectDiscovery: (presetId: string) => void
  onChangePrescription: (next: OpticalPrescription) => void
  onAutoFocus: () => void
  onOptimize: () => void
  onNewBlank: () => void
  onSwitchToEngineer: () => void
  onOpenConcept: (id: ConceptId) => void
  theme: 'dark' | 'light'
  locale: Locale
}

interface DiscoveryItem {
  id: string
  title: string
  titleZh: string
  sub: string
  subZh: string
  icon: React.ReactNode
}

const FRIENDLY_MATERIALS = [
  { id: 'N-BK7', label: 'Regular Glass', labelZh: '普通光学玻璃', note: 'N-BK7' },
  { id: 'N-SF6', label: 'Rainbow Crystal', labelZh: '彩虹重水晶', note: 'N-SF6' },
  { id: 'PMMA', label: 'Eyeglass Plastic', labelZh: '树脂镜片', note: 'PMMA' },
  { id: 'CaF2', label: 'Ultra-Clear Fluorite', labelZh: '无色边萤石', note: 'CaF2' },
  { id: 'MIRROR', label: 'Reflective Mirror', labelZh: '反光镜面', note: 'MIRROR' }
]

function getPhysicsStory(
  p: OpticalPrescription,
  m: OpticalMetrics,
  isZh: boolean
): { headline: string; body: string; tone: 'emerald' | 'amber' | 'vermilion' | 'navy' } {
  const isBlank = p.surfaces.length === 1 && p.surfaces[0].material === 'AIR' && p.surfaces[0].radius === null
  if (isBlank) {
    return {
      headline: isZh ? '光沿直线传播' : 'Light Travels Straight',
      body: isZh
        ? '工作台目前没有镜片，平行光线笔直向前穿过空气。点上方任意生活实验或下方按钮放进镜片试试看！'
        : 'No lens is on the rail yet, so sunlight travels in straight parallel rays. Pick an experiment above or drop in a lens below!',
      tone: 'navy'
    }
  }

  if (isMyopiaEyeModel(p)) {
    const wearing = isMyopiaGlassesWearing(p)
    const lastDist = p.surfaces[p.surfaces.length - 1].thickness
    const focusGap = m.bestFocusThickness !== null ? lastDist - m.bestFocusThickness : 0
    if (m.rmsSpotUm < 260 && Math.abs(focusGap) < 2.2) {
      return {
        headline: isZh ? '视力清晰！光线正好落回视网膜' : 'Sharp Vision! Focus Lands on the Retina',
        body: isZh
          ? '近视眼镜（凹透镜）先让光线微微张开一点，再经眼球晶状体汇聚，原本提前交叉的焦点被成功向后推回了视网膜上！'
          : 'The concave eyeglass spreads light slightly before it enters the eye lens, pushing the sharp focus right back onto the retina!',
        tone: 'emerald'
      }
    }
    if (!wearing || focusGap > 2.2) {
      return {
        headline: isZh ? '近视眼模糊：光线聚在视网膜前面了' : 'Nearsighted Blur: Focus Is In Front of the Retina',
        body: isZh
          ? `远处来的平行光在到达视网膜前约 ${Math.max(1, focusGap).toFixed(1)} mm 就提前交叉，打到视网膜时又散开成模糊光斑。试着点下方「戴上近视凹透镜」看看变化！`
          : `Parallel rays cross ~${Math.max(1, focusGap).toFixed(1)} mm BEFORE reaching the retina, spreading into a blurry spot. Click "Put On Concave Glasses" below!`,
        tone: 'vermilion'
      }
    }
    return {
      headline: isZh ? '眼镜度数偏深：焦点推到视网膜后面了' : 'Prescription Too Strong: Focus Pushed Past Retina',
      body: isZh
        ? '凹透镜太弯会把焦点推过视网膜！把下方的「眼镜弯度」往回微调一点，直到光线正好落在视网膜线上。'
        : 'Too much concave curve pushes focus behind the retina! Ease the glasses strength slider slightly until rays meet right on the retina.',
      tone: 'amber'
    }
  }

  const hasMirror = p.surfaces.some((s) => s.material === 'MIRROR')
  if (hasMirror && m.rmsSpotUm < 20 && (m.lcaMm === null || Math.abs(m.lcaMm) < 0.01)) {
    return {
      headline: isZh ? '完美聚光！反光镜完全不会产生彩虹边' : 'Perfect Focus! Mirrors Create Zero Rainbow Blur',
      body: isZh
        ? '反射定律对蓝光、黄光、红光完全一视同仁（入射角 = 反射角），抛物面反光杯能把所有颜色汇聚到同一个锐利焦点！'
        : 'Reflection bends blue, yellow, and red at the exact same angle — so a parabolic mirror focuses sunlight to a razor-sharp dot with zero color fringe!',
      tone: 'emerald'
    }
  }

  const lastSurf = p.surfaces[p.surfaces.length - 1]
  if (m.bestFocusThickness !== null && Math.abs(lastSurf.thickness - m.bestFocusThickness) > 3.5) {
    const diff = lastSurf.thickness - m.bestFocusThickness
    const inFront = diff > 0
    return {
      headline: isZh
        ? inFront
          ? '屏幕离得太远了（焦点在屏幕前面）'
          : '屏幕离得太近了（光线还没聚拢）'
        : inFront
          ? 'Screen Is Too Far (Rays Crossed Early)'
          : 'Screen Is Too Close (Rays Still Converging)',
      body: isZh
        ? `把下方「屏幕位置」${inFront ? '往左移近' : '往右移远'}约 ${Math.abs(diff).toFixed(1)} mm（或点「自动找最清晰点」），就能看到光斑瞬间收成一个发亮小点！`
        : `Slide Screen Position ${inFront ? 'closer by' : 'farther by'} ~${Math.abs(diff).toFixed(1)} mm (or click Auto-Focus) to catch the sharpest bright dot!`,
      tone: 'amber'
    }
  }

  if (m.lcaMm !== null && Math.abs(m.lcaMm) >= 0.8) {
    return {
      headline: isZh ? '发现彩虹色散！蓝光比红光拐弯更猛' : 'Rainbow Color Split! Blue Bends Harder Than Red',
      body: isZh
        ? `蓝光和红光的焦点分开了 ${Math.abs(m.lcaMm).toFixed(2)} mm——这就是为什么单块玻璃总会带一圈彩虹边！点画布右上角「放大焦点」看得更清楚。`
        : `Blue and red light focus ${Math.abs(m.lcaMm).toFixed(2)} mm apart — that's why single lenses create rainbow fringes! Click "Zoom Focus" on the bench to see up close.`,
      tone: 'vermilion'
    }
  }

  if (m.rmsSpotUm < 35 && (m.lcaMm === null || Math.abs(m.lcaMm) < 0.25)) {
    return {
      headline: isZh ? '清晰度满分！蓝黄红三色完美合焦' : 'Razor Sharp! All Colors Converge Together',
      body: isZh
        ? `当前光斑仅 ${m.rmsSpotUm.toFixed(1)} µm（比一根头发丝还细得多），几乎没有彩虹色边，已经达到望远镜级清晰度！`
        : `Spot size is just ${m.rmsSpotUm.toFixed(1)} µm (far thinner than a human hair) with virtually zero color fringe — telescope-grade clarity!`,
      tone: 'emerald'
    }
  }

  return {
    headline: isZh ? '光线正在折射汇聚' : 'Light Is Bending to a Focus',
    body: isZh
      ? '试着拖动下方「镜片弯度」、更换镜片材质，或点击「一键消模糊」看看光学优化如何把光斑收紧！'
      : 'Try dragging the Lens Curve slider, swapping glass materials, or clicking Magic Sharpen to tighten the focus spot!',
    tone: 'navy'
  }
}

export function ExplorerSidebar({
  prescription,
  metrics,
  onSelectDiscovery,
  onChangePrescription,
  onAutoFocus,
  onOptimize,
  onNewBlank,
  onSwitchToEngineer,
  onOpenConcept,
  theme,
  locale
}: ExplorerSidebarProps) {
  const isZh = locale === 'zh'
  const isDark = theme === 'dark'
  const isMyopia = isMyopiaEyeModel(prescription)
  const wearingGlasses = isMyopiaGlassesWearing(prescription)
  const story = getPhysicsStory(prescription, metrics, isZh)

  const discoveries: DiscoveryItem[] = [
    {
      id: 'magnifying-glass',
      title: 'Magnifying Glass',
      titleZh: '放大镜聚光',
      sub: 'Focus sunlight',
      subZh: '找最烫的焦点',
      icon: <Search className="h-3.5 w-3.5" />
    },
    {
      id: 'myopia-eye',
      title: 'Nearsighted Eye',
      titleZh: '近视眼与眼镜',
      sub: 'Concave cure',
      subZh: '凹透镜矫正视力',
      icon: <Eye className="h-3.5 w-3.5" />
    },
    {
      id: 'rainbow-crystal',
      title: 'Rainbow Crystal',
      titleZh: '彩虹水晶镜',
      sub: 'Why colors split',
      subZh: '蓝红光为什么分开',
      icon: <Sun className="h-3.5 w-3.5" />
    },
    {
      id: 'parabolic-telescope',
      title: 'Solar Mirror',
      titleZh: '太阳灶反光镜',
      sub: 'Zero rainbow',
      subZh: '抛物面零色散',
      icon: <Focus className="h-3.5 w-3.5" />
    },
    {
      id: 'achromatic-doublet',
      title: 'Star Telescope',
      titleZh: '观星望远镜',
      sub: 'Cancel color blur',
      subZh: '双片玻璃消彩虹',
      icon: <Telescope className="h-3.5 w-3.5" />
    },
    {
      id: 'cooke-triplet',
      title: 'Camera Lens',
      titleZh: '相机广角镜头',
      sub: 'Wide ±12° view',
      subZh: '三片镜拍广角',
      icon: <Camera className="h-3.5 w-3.5" />
    }
  ]

  const firstOpticalIdx = prescription.surfaces.findIndex(
    (s) => isGlassMedium(s.material) || s.material === 'MIRROR'
  )
  const primarySurf = firstOpticalIdx >= 0 ? prescription.surfaces[firstOpticalIdx] : prescription.surfaces[0]
  const lastSurf = prescription.surfaces[prescription.surfaces.length - 1]
  const isSimpleSinglet =
    !isMyopia &&
    prescription.surfaces.length === 2 &&
    isGlassMedium(prescription.surfaces[0].material) &&
    prescription.surfaces[1].material === 'AIR'

  // Curvature slider (-0.025 concave .. +0.025 convex for lenses, or mirror power)
  const primaryCurv =
    primarySurf && primarySurf.radius !== null && Math.abs(primarySurf.radius) > 1e-6
      ? 1 / primarySurf.radius
      : 0

  const handleCurveChange = (curv: number) => {
    const clamped = Math.max(-0.025, Math.min(0.025, curv))
    const nextR = Math.abs(clamped) < 0.0004 ? null : Number((1 / clamped).toFixed(1))
    const surfaces = prescription.surfaces.map((s, idx) => {
      if (isSimpleSinglet) {
        if (idx === 0) return { ...s, radius: nextR }
        if (idx === 1) return { ...s, radius: nextR === null ? null : -nextR }
      } else if (idx === Math.max(0, firstOpticalIdx)) {
        return { ...s, radius: nextR }
      }
      return s
    })
    onChangePrescription({ ...prescription, surfaces })
  }

  // Myopia eyeglass concave strength: 0 (flat) .. 16 (strong concave; 10 => R2 = 76 mm ideal on retina)
  const myopiaRearR = isMyopia ? prescription.surfaces[1].radius : null
  const myopiaStrength =
    myopiaRearR !== null && myopiaRearR > 10 ? Math.min(16, Math.max(0, Math.round(760 / myopiaRearR))) : 0

  const handleMyopiaStrength = (strength: number) => {
    const next = {
      ...prescription,
      surfaces: prescription.surfaces.map((s, idx) => {
        if (idx === 0) return { ...s, radius: null }
        if (idx === 1) {
          return { ...s, radius: strength <= 0 ? null : Number((760 / strength).toFixed(1)) }
        }
        return s
      })
    }
    onChangePrescription(next)
  }

  const handleMaterialPick = (matId: string) => {
    if (matId === 'MIRROR') {
      onSelectDiscovery('parabolic-telescope')
      return
    }
    if (firstOpticalIdx < 0) return
    const surfaces = prescription.surfaces.map((s, idx) =>
      idx === firstOpticalIdx ? { ...s, material: matId } : s
    )
    onChangePrescription({ ...prescription, surfaces })
  }

  const toggleWavelength = (wl: WavelengthId) => {
    const cur = prescription.source.activeWavelengths
    const exists = cur.includes(wl)
    if (exists && cur.length === 1) return
    const next = exists ? cur.filter((w) => w !== wl) : WAVELENGTH_ORDER.filter((w) => w === wl || cur.includes(w))
    onChangePrescription({
      ...prescription,
      source: { ...prescription.source, activeWavelengths: next }
    })
  }

  const insertSimpleLens = (kind: 'convex' | 'concave') => {
    const now = Date.now()
    const R = kind === 'convex' ? 75 : -85
    const s1: OpticalSurface = {
      id: `k-${now}-1`,
      label: kind === 'convex' ? 'Convex Front' : 'Concave Front',
      radius: R,
      thickness: kind === 'convex' ? 8 : 4,
      semiDiameter: 18,
      conic: 0,
      material: 'N-BK7',
      isStop: true,
      varRadius: true
    }
    const s2: OpticalSurface = {
      id: `k-${now}-2`,
      label: kind === 'convex' ? 'Convex Rear' : 'Concave Rear',
      radius: -R,
      thickness: 72,
      semiDiameter: 18,
      conic: 0,
      material: 'AIR',
      varRadius: true,
      varThickness: true
    }
    onChangePrescription({
      ...prescription,
      id: `explorer-${kind}-${now}`,
      title: kind === 'convex' ? 'Custom Convex Lens' : 'Custom Concave Lens',
      titleZh: kind === 'convex' ? '自定义凸透镜（聚光）' : '自定义凹透镜（发散）',
      surfaces: [s1, s2]
    })
  }

  const storyBorder =
    story.tone === 'emerald'
      ? 'border-[var(--accent-emerald)]/50 bg-[var(--accent-emerald)]/8'
      : story.tone === 'vermilion'
        ? 'border-[var(--accent-vermilion)]/50 bg-[var(--accent-vermilion)]/8'
        : story.tone === 'amber'
          ? 'border-[var(--accent-amber)]/50 bg-[var(--accent-amber)]/8'
          : 'border-[var(--border-strong)] bg-[var(--bg-elevated)]'

  const screenMin = lastSurf.thickness < 0 ? -240 : 10
  const screenMax = lastSurf.thickness < 0 ? -15 : 220

  return (
    <aside className="flex h-full w-full flex-col border-l border-[var(--border-strong)] bg-[var(--bg-panel)] lg:w-[412px] lg:shrink-0">
      {/* 1. Live Plain-Language Physics Storyteller */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-chrome)] px-3.5 py-3">
        <div className={`border px-3 py-2.5 ${storyBorder}`}>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <Lightbulb className="h-3.5 w-3.5 shrink-0 text-[var(--accent-vermilion)]" />
            <span>{story.headline}</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">{story.body}</p>
        </div>
      </div>

      {/* Scrollable Kid-Friendly Playground Controls */}
      <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-3.5 py-3">
        {/* 2. Everyday Optical Toys Picker */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {isZh ? '生活中的光学现象（点击切换）' : 'Everyday Optics Lab'}
            </span>
            <button
              type="button"
              onClick={onNewBlank}
              className="text-[10px] font-medium text-[var(--accent-primary)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
            >
              {isZh ? '清空台面' : 'Clear Bench'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {discoveries.map((item) => {
              const active = prescription.id === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectDiscovery(item.id)}
                  className={`flex items-start gap-2 border px-2.5 py-2 text-left transition-colors ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-bench)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <span className={`mt-0.5 shrink-0 ${active ? 'text-[var(--accent-primary-ink)]' : 'text-[var(--accent-vermilion)]'}`}>
                    {item.icon}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold">{isZh ? item.titleZh : item.title}</span>
                    <span
                      className={`block truncate text-[10px] ${
                        active ? 'opacity-85' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {isZh ? item.subZh : item.sub}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* 3. Interactive Myopia Glasses Control OR Lens Curve + Screen Sliders */}
        {isMyopia ? (
          <div className="border border-[var(--accent-primary)]/40 bg-[var(--bg-bench)] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                <Glasses className="h-4 w-4 text-[var(--accent-vermilion)]" />
                <span>{isZh ? '近视眼镜实验室' : 'Myopia Glasses Control'}</span>
              </div>
              <span className="font-mono-num text-[10px] font-semibold text-[var(--text-muted)]">
                {wearingGlasses ? (isZh ? '已戴凹透镜' : 'Glasses ON') : isZh ? '未戴眼镜' : 'Glasses OFF'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onChangePrescription(applyMyopiaGlasses(prescription, !wearingGlasses))}
              className={`mt-2.5 flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold transition-colors ${
                wearingGlasses
                  ? 'border border-[var(--border-strong)] bg-[var(--bg-panel)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                  : 'bg-[var(--accent-vermilion)] text-white hover:bg-[var(--accent-vermilion-hover)]'
              }`}
            >
              <Glasses className="h-3.5 w-3.5" />
              <span>
                {wearingGlasses
                  ? isZh
                    ? '摘下近视眼镜（对比模糊效果）'
                    : 'Take Off Glasses (Compare Blur)'
                  : isZh
                    ? '戴上近视凹透镜（立刻矫正聚焦）'
                    : 'Put On Concave Glasses (Fix Focus)'}
              </span>
            </button>

            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="text-[var(--text-secondary)]">
                  {isZh ? '调节眼镜度数（凹透镜弯度）' : 'Eyeglass Prescription Strength'}
                </span>
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {myopiaStrength === 0 ? (isZh ? '0°（平光）' : '0 (Flat)') : `−${myopiaStrength * 50}°`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={16}
                step={1}
                value={myopiaStrength}
                onChange={(e) => handleMyopiaStrength(Number(e.target.value))}
                className="bench-slider"
              />
              <div className="mt-1 flex justify-between text-[10px] text-[var(--text-muted)]">
                <span>{isZh ? '平光玻璃' : 'Flat'}</span>
                <span>{isZh ? '刚好清晰（−500°）' : 'Ideal (−500°)'}</span>
                <span>{isZh ? '度数过深' : 'Too Strong'}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3 border border-[var(--border-subtle)] bg-[var(--bg-bench)] p-3">
            {/* Lens Bend */}
            {primarySurf && (
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() => onOpenConcept('radius')}
                    className="font-medium text-[var(--text-secondary)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
                  >
                    {isZh ? '镜片弯度（凹 ↔ 平 ↔ 凸）' : 'Lens Shape (Concave ↔ Convex)'}
                  </button>
                  <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                    {Math.abs(primaryCurv) < 0.0004
                      ? isZh
                        ? '平面'
                        : 'Flat'
                      : primaryCurv > 0
                        ? isZh
                          ? '凸透镜（聚光）'
                          : 'Convex (Focus)'
                        : isZh
                          ? '凹透镜（发散）'
                          : 'Concave (Spread)'}
                  </span>
                </div>
                <input
                  type="range"
                  min={-0.022}
                  max={0.022}
                  step={0.0005}
                  value={Math.max(-0.022, Math.min(0.022, primaryCurv))}
                  onChange={(e) => handleCurveChange(Number(e.target.value))}
                  className="bench-slider"
                />
                <div className="mt-1 flex justify-between text-[10px] text-[var(--text-muted)]">
                  <span>{isZh ? '更凹（发散）' : 'Concave'}</span>
                  <span>{isZh ? '平' : 'Flat'}</span>
                  <span>{isZh ? '更凸（聚光）' : 'Convex'}</span>
                </div>
              </div>
            )}

            {/* Screen Distance */}
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <button
                  type="button"
                  onClick={() => onOpenConcept('bfl')}
                  className="font-medium text-[var(--text-secondary)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
                >
                  {isZh ? '移动屏幕位置（找最清晰点）' : 'Screen Position (Find Sharp Spot)'}
                </button>
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {Math.abs(lastSurf.thickness).toFixed(1)} mm
                </span>
              </div>
              <input
                type="range"
                min={screenMin}
                max={screenMax}
                step={0.5}
                value={Math.max(screenMin, Math.min(screenMax, lastSurf.thickness))}
                onChange={(e) => {
                  const val = Number(e.target.value)
                  const surfaces = prescription.surfaces.map((s, idx) =>
                    idx === prescription.surfaces.length - 1 ? { ...s, thickness: val } : s
                  )
                  onChangePrescription({ ...prescription, surfaces })
                }}
                className="bench-slider"
              />
              <div className="mt-2 flex gap-1.5">
                <button
                  type="button"
                  onClick={onAutoFocus}
                  className="flex flex-1 items-center justify-center gap-1 border border-[var(--accent-primary)] bg-[var(--bg-panel)] py-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-ink)]"
                >
                  <Focus className="h-3 w-3" />
                  <span>{isZh ? '自动对齐最清晰点' : 'Snap to Sharpest Focus'}</span>
                </button>
                <button
                  type="button"
                  onClick={onOptimize}
                  className="flex items-center justify-center gap-1 bg-[var(--accent-vermilion)] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[var(--accent-vermilion-hover)]"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>{isZh ? '消除模糊' : 'Sharpen'}</span>
                </button>
              </div>
            </div>

            {/* Friendly Materials */}
            {firstOpticalIdx >= 0 && (
              <div className="border-t border-[var(--border-subtle)] pt-2.5">
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() => onOpenConcept('abbe')}
                    className="font-medium text-[var(--text-secondary)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
                  >
                    {isZh ? '换一种镜片材料' : 'Swap Glass Material'}
                  </button>
                  <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                    {prescription.surfaces[firstOpticalIdx].material}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {FRIENDLY_MATERIALS.map((mat) => {
                    const active = prescription.surfaces[firstOpticalIdx].material === mat.id
                    return (
                      <button
                        key={mat.id}
                        type="button"
                        onClick={() => handleMaterialPick(mat.id)}
                        className={`border px-2 py-1 text-[10px] font-medium transition-colors ${
                          active
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {isZh ? mat.labelZh : mat.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. Light Beam Controls (Color + Width + Angle) */}
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-bench)] p-3 text-[11px]">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => onOpenConcept('fraunhofer')}
              className="font-semibold text-[var(--text-secondary)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
            >
              {isZh ? '光线颜色与角度' : 'Light Colors & Direction'}
            </button>
            <div className="flex border border-[var(--border-strong)] bg-[var(--bg-panel)]">
              {WAVELENGTH_ORDER.map((wl) => {
                const active = prescription.source.activeWavelengths.includes(wl)
                const color = isDark ? WAVELENGTHS[wl].color : WAVELENGTHS[wl].lightModeColor
                const wlLabel =
                  wl === 'F' ? (isZh ? '蓝' : 'Blue') : wl === 'd' ? (isZh ? '黄' : 'Yel') : isZh ? '红' : 'Red'
                return (
                  <button
                    key={wl}
                    type="button"
                    onClick={() => toggleWavelength(wl)}
                    className={`flex items-center gap-1 border-r border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-semibold last:border-r-0 ${
                      active ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)] opacity-45'
                    }`}
                  >
                    <span className="h-2 w-2" style={{ backgroundColor: color }} />
                    <span>{wlLabel}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-3">
            <div className="col-span-7">
              <div className="mb-1 flex items-center justify-between text-[10px]">
                <span className="text-[var(--text-secondary)]">{isZh ? '光束粗细' : 'Beam Width'}</span>
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {prescription.source.entrancePupilDiameter.toFixed(0)} mm
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={44}
                step={2}
                value={prescription.source.entrancePupilDiameter}
                onChange={(e) =>
                  onChangePrescription({
                    ...prescription,
                    source: { ...prescription.source, entrancePupilDiameter: Number(e.target.value) }
                  })
                }
                className="bench-slider"
              />
            </div>

            <div className="col-span-5">
              <div className="mb-1 text-[10px] text-[var(--text-secondary)]">{isZh ? '斜射角度' : 'Light Angle'}</div>
              <div className="flex gap-1">
                {[
                  { label: '0°', angles: [0] },
                  { label: '5°', angles: [0, 5] },
                  { label: '10°', angles: [0, 10] }
                ].map((opt) => {
                  const active =
                    opt.angles.length === prescription.source.fieldAnglesDeg.length &&
                    opt.angles.every((a, i) => Math.abs(a - prescription.source.fieldAnglesDeg[i]) < 0.1)
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() =>
                        onChangePrescription({
                          ...prescription,
                          source: { ...prescription.source, fieldAnglesDeg: opt.angles }
                        })
                      }
                      className={`font-mono-num flex-1 border py-0.5 text-[10px] font-semibold ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* 5. Quick Hands-On Lens Creation */}
        <div>
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {isZh ? '自己放镜片试试' : 'Build Your Own'}
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => insertSimpleLens('convex')}
              className="flex items-center justify-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-panel)] py-1.5 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Plus className="h-3 w-3 text-[var(--accent-primary)]" />
              <span>{isZh ? '凸透镜' : 'Convex'}</span>
            </button>
            <button
              type="button"
              onClick={() => insertSimpleLens('concave')}
              className="flex items-center justify-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-panel)] py-1.5 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Plus className="h-3 w-3 text-[var(--accent-vermilion)]" />
              <span>{isZh ? '凹透镜' : 'Concave'}</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectDiscovery('parabolic-telescope')}
              className="flex items-center justify-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-panel)] py-1.5 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Plus className="h-3 w-3 text-[var(--accent-amber)]" />
              <span>{isZh ? '反光镜' : 'Mirror'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Footer Upgrade Prompt to Engineer Mode */}
      <div className="border-t border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
        <button
          type="button"
          onClick={onSwitchToEngineer}
          className="flex w-full items-center justify-between border border-[var(--border-strong)] bg-[var(--bg-panel)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-ink)]"
        >
          <span className="flex items-center gap-1.5">
            <Microscope className="h-3.5 w-3.5" />
            <span>{isZh ? '想看专业参数表？切到工程模式' : 'Ready for real lens tables? Switch to Engineer'}</span>
          </span>
          <span>→</span>
        </button>
      </div>
    </aside>
  )
}
