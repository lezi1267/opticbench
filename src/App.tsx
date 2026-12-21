import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Award,
  BookOpen,
  Cloud,
  Compass,
  FilePlus2,
  FolderOpen,
  Globe,
  GraduationCap,
  Languages,
  LogOut,
  Moon,
  Share2,
  Sliders,
  Sparkles,
  Sun,
  User
} from 'lucide-react'
import { AnalysisDock, AnalysisTab } from './components/AnalysisDock'
import { BeginnerGuide } from './components/BeginnerGuide'
import { ConceptPopover } from './components/ConceptPopover'
import { ExplorerMissionBar } from './components/ExplorerMissionBar'
import { LensDataEditor } from './components/LensDataEditor'
import { OpticalCanvas, OpticalCanvasHandle } from './components/OpticalCanvas'

const ActiveChallengeBar = lazy(() =>
  import('./components/ChallengesView').then((m) => ({ default: m.ActiveChallengeBar }))
)
const AuthModal = lazy(() => import('./components/AuthModal').then((m) => ({ default: m.AuthModal })))
const ChallengesView = lazy(() =>
  import('./components/ChallengesView').then((m) => ({ default: m.ChallengesView }))
)
const ExplorerSidebar = lazy(() =>
  import('./components/ExplorerSidebar').then((m) => ({ default: m.ExplorerSidebar }))
)
const GalleryView = lazy(() => import('./components/GalleryView').then((m) => ({ default: m.GalleryView })))
const MyDesignsDrawer = lazy(() =>
  import('./components/MyDesignsDrawer').then((m) => ({ default: m.MyDesignsDrawer }))
)
const ShareExportModal = lazy(() =>
  import('./components/ShareExportModal').then((m) => ({ default: m.ShareExportModal }))
)
import { COPY, Locale, localizeBackendError, localizeMaterialName } from './i18n'
import {
  AuthUser,
  StoredChallengeProgress,
  StoredDesign,
  StoredSnapshot,
  createSnapshotRecord,
  deleteOpticalDesign,
  fetchChallengeProgress,
  fetchDesignBySlug,
  fetchMyDesigns,
  fetchPublicDesigns,
  fetchSnapshots,
  getCurrentSessionUser,
  isCloudBackendConfigured,
  recordChallengeCompletion,
  saveOpticalDesign,
  signOutUser,
  toggleDesignPublic
} from './lib/backend'
import { OPTICAL_CHALLENGES, OpticalChallenge, evaluateChallenge } from './optics/challenges'
import { ConceptId } from './optics/glossary'
import { decodePrescriptionFromHash } from './optics/io'
import { optimizePrescription } from './optics/optimizer'
import {
  K12_PRESETS,
  PRESET_LENSES,
  clonePrescription,
  createBlankPrescription,
  isMyopiaEyeModel,
  isMyopiaGlassesWearing
} from './optics/presets'
import { analyzeOpticalSystem } from './optics/raytracer'
import { OpticalMetrics, OpticalPrescription } from './optics/types'
import {
  WalkthroughActionType,
  createProjectStarterDoublet,
  createProjectStarterSinglet,
  evaluateWalkthroughAction,
  hasAchromaticGlassPair,
  isEngineerGuidePrescriptionId
} from './optics/walkthrough'

type ActiveTab = 'workbench' | 'explore' | 'labs' | 'gallery'

const EXPLORE_GUIDE_PRESET_IDS = new Set([
  'magnifying-glass',
  'rainbow-crystal',
  'myopia-eye',
  'parabolic-telescope',
  'achromatic-doublet'
])

function getInitialTabFromPath(): ActiveTab {
  try {
    const q = new URLSearchParams(window.location.search).get('mode')?.toLowerCase()
    if (q === 'explore' || q === 'explorer' || q === 'kids' || q === 'k12') return 'explore'
  } catch {
    // Ignore URL parse issues
  }
  const path = window.location.pathname
  if (path.startsWith('/explore')) return 'explore'
  if (path.startsWith('/labs')) return 'labs'
  if (path.startsWith('/gallery')) return 'gallery'
  return 'workbench'
}

function getInitialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem('opticbench.locale')
    if (saved === 'zh' || saved === 'en') return saved
  } catch {
    // Ignore storage access issues
  }
  return 'en'
}

function getInitialPostScreenRays(): boolean {
  try {
    const saved = window.localStorage.getItem('opticbench.postScreenRays')
    if (saved === 'false') return false
    if (saved === 'true') return true
  } catch {
    // Ignore storage access issues
  }
  return true
}

export default function App() {
  const [locale, setLocale] = useState<Locale>(getInitialLocale)
  const localeRef = useRef<Locale>(locale)
  localeRef.current = locale
  // Default to Optical Monograph Archival Vellum (Light) world — zero generic AI dark-slate vibe!
  const [theme, setTheme] = useState<'dark' | 'light'>('light')
  const [tab, setTab] = useState<ActiveTab>(getInitialTabFromPath)
  const [showPostScreenRays, setShowPostScreenRays] = useState<boolean>(getInitialPostScreenRays)

  // === Engineering Workbench Independent State (isolated from Explore!) ===
  const [prescription, setPrescription] = useState<OpticalPrescription>(() => createBlankPrescription())
  const [selectedSurfaceIndex, setSelectedSurfaceIndex] = useState(0)
  const [activeChallenge, setActiveChallenge] = useState<OpticalChallenge | null>(null)
  const [activeCloudDesign, setActiveCloudDesign] = useState<StoredDesign | null>(null)

  const [ghostPrescription, setGhostPrescription] = useState<OpticalPrescription | null>(null)
  const [activeGhostId, setActiveGhostId] = useState<string | number | null>(null)
  const [showGhost, setShowGhost] = useState(false)

  // === Explore Mode (K-12) Independent State (never cross-contaminates Engineering!) ===
  const [explorePrescription, setExplorePrescription] = useState<OpticalPrescription>(() =>
    clonePrescription(K12_PRESETS[0])
  )
  const [exploreSelectedSurfaceIndex, setExploreSelectedSurfaceIndex] = useState(0)
  const [exploreGhostPrescription, setExploreGhostPrescription] = useState<OpticalPrescription | null>(null)
  const [exploreShowGhost, setExploreShowGhost] = useState(false)

  const [user, setUser] = useState<AuthUser | null>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [myDesigns, setMyDesigns] = useState<StoredDesign[]>([])
  const [publicDesigns, setPublicDesigns] = useState<StoredDesign[]>([])
  const [loadingPublic, setLoadingPublic] = useState(false)
  const [snapshots, setSnapshots] = useState<StoredSnapshot[]>([])
  const [challengeProgress, setChallengeProgress] = useState<Record<string, StoredChallengeProgress>>({})

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [analysisTab, setAnalysisTab] = useState<AnalysisTab>('spot')
  const [exploreAnalysisTab, setExploreAnalysisTab] = useState<AnalysisTab>('spot')
  const [activeConcept, setActiveConcept] = useState<ConceptId | null>(null)
  const [engineerGuideVisible, setEngineerGuideVisible] = useState<boolean>(false)
  const [exploreGuideVisible, setExploreGuideVisible] = useState<boolean>(false)
  const [guideCompletedCount, setGuideCompletedCount] = useState(0)
  const guideCompletedRef = useRef(0)
  const [explorerCompletedCount, setExplorerCompletedCount] = useState(0)
  const explorerCompletedRef = useRef(0)

  const canvasRef = useRef<OpticalCanvasHandle | null>(null)
  const exploreCanvasRef = useRef<OpticalCanvasHandle | null>(null)
  const recordedCompletionRef = useRef<Set<string>>(new Set())

  const t = COPY[locale]
  const cloudConfigured = isCloudBackendConfigured()
  const hasEngineerGuide = !activeChallenge && isEngineerGuidePrescriptionId(prescription.id)
  const hasExploreGuide = EXPLORE_GUIDE_PRESET_IDS.has(explorePrescription.id)

  useEffect(() => {
    if (!hasEngineerGuide) setEngineerGuideVisible(false)
  }, [hasEngineerGuide])

  useEffect(() => {
    if (!hasExploreGuide) setExploreGuideVisible(false)
  }, [hasExploreGuide])

  const showToast = useCallback((msg: string) => {
    setToast(msg)
  }, [])

  const applyWalkthroughAction = useCallback(
    (action: WalkthroughActionType, targetPrescription: OpticalPrescription, precomputedMetrics?: OpticalMetrics) => {
      if (action === 'reset_project') {
        guideCompletedRef.current = 0
        setGuideCompletedCount(0)
        return { completedCount: 0, advancedFrom: null, rejectedReason: null }
      }
      if (!engineerGuideVisible || activeChallenge) {
        return { completedCount: guideCompletedRef.current, advancedFrom: null, rejectedReason: null }
      }

      const res = evaluateWalkthroughAction(
        guideCompletedRef.current,
        action,
        targetPrescription,
        precomputedMetrics
      )
      if (res.completedCount !== guideCompletedRef.current) {
        guideCompletedRef.current = res.completedCount
        setGuideCompletedCount(res.completedCount)
      } else if (res.rejectedReason === 'wrong_lens_for_singlet') {
        showToast(
          locale === 'zh'
            ? '第 02 步需先放「单透镜」观察原始像差，请用「+ 单透镜」后再进双合镜。'
            : 'Step 02 requires a single glass singlet first — insert + Singlet before building a doublet.'
        )
      } else if (res.rejectedReason === 'optimize_targets_unmet') {
        showToast(
          locale === 'zh'
            ? '优化未满足第 05 步指标（需冕牌+火石双合镜，EFFL 100±5 mm，|LCA| < 0.2 mm，RMS < 35 µm）。'
            : 'Step 05 targets not yet met (need Crown+Flint pair, EFFL 100±5 mm, |LCA| < 0.2 mm, RMS < 35 µm).'
        )
      }
      return res
    },
    [engineerGuideVisible, activeChallenge, locale, showToast]
  )

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    try {
      window.localStorage.setItem('opticbench.postScreenRays', String(showPostScreenRays))
    } catch {
      // Ignore storage access issues
    }
  }, [showPostScreenRays])

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en'
    document.title =
      locale === 'zh'
        ? 'OpticBench — 浏览器交互式光学实验室'
        : 'OpticBench — Interactive Optical Ray-Tracing Laboratory'
    try {
      window.localStorage.setItem('opticbench.locale', locale)
    } catch {
      // Ignore storage access issues
    }
  }, [locale])

  const analysis = useMemo(() => analyzeOpticalSystem(prescription), [prescription])
  const ghostAnalysis = useMemo(
    () => (ghostPrescription ? analyzeOpticalSystem(ghostPrescription) : null),
    [ghostPrescription]
  )
  const exploreAnalysis = useMemo(() => analyzeOpticalSystem(explorePrescription), [explorePrescription])
  const exploreGhostAnalysis = useMemo(
    () => (exploreGhostPrescription ? analyzeOpticalSystem(exploreGhostPrescription) : null),
    [exploreGhostPrescription]
  )

  const refreshCloudCollections = useCallback(async (currentUser: AuthUser | null) => {
    setLoadingPublic(true)
    try {
      const [mine, pub, snaps, prog] = await Promise.all([
        fetchMyDesigns(currentUser),
        fetchPublicDesigns(),
        fetchSnapshots(currentUser),
        fetchChallengeProgress(currentUser)
      ])
      setMyDesigns(mine)
      setPublicDesigns(pub)
      setSnapshots(snaps)
      setChallengeProgress(prog)
    } finally {
      setLoadingPublic(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function boot() {
      const sessionUser = await getCurrentSessionUser()
      if (cancelled) return
      setUser(sessionUser)
      setAuthChecked(true)
      await refreshCloudCollections(sessionUser)

      const hash = window.location.hash
      if (hash.startsWith('#s=')) {
        const decoded = decodePrescriptionFromHash(hash.slice(3))
        if (decoded && !cancelled) {
          setPrescription(decoded)
          setTab('workbench')
          const isZh = localeRef.current === 'zh'
          showToast(
            isZh
              ? `已加载分享镜头：${decoded.titleZh || decoded.title}`
              : `Loaded shared lens: ${decoded.title}`
          )
        }
      }

      const shareMatch = window.location.pathname.match(/^\/share\/([^/]+)$/)
      if (shareMatch && !cancelled) {
        const shared = await fetchDesignBySlug(decodeURIComponent(shareMatch[1]))
        if (shared && !cancelled) {
          setPrescription(clonePrescription(shared.prescription))
          setActiveCloudDesign(shared)
          setTab('workbench')
          const isZh = localeRef.current === 'zh'
          showToast(
            isZh
              ? `已加载「${shared.title}」（作者：${shared.author_name}）`
              : `Loaded shared design "${shared.title}" by ${shared.author_name}`
          )
        }
      }
    }
    boot()
    return () => {
      cancelled = true
    }
  }, [refreshCloudCollections, showToast])

  const navigateTab = (next: ActiveTab) => {
    setTab(next)
    const targetPath = next === 'workbench' ? '/' : `/${next}`
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath)
    }
  }

  useEffect(() => {
    const onPop = () => setTab(getInitialTabFromPath())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    if (!activeChallenge) return
    const evalRes = evaluateChallenge(activeChallenge, analysis.metrics, prescription)
    if (evalRes.completed && !recordedCompletionRef.current.has(activeChallenge.id)) {
      recordedCompletionRef.current.add(activeChallenge.id)
      recordChallengeCompletion({
        user,
        challengeId: activeChallenge.id,
        metrics: analysis.metrics,
        prescription
      }).then((saved) => {
        setChallengeProgress((prev) => ({ ...prev, [activeChallenge.id]: saved }))
        showToast(
          locale === 'zh'
            ? `恭喜通关 ${activeChallenge.titleZh}！已记录成绩`
            : `Passed ${activeChallenge.title}! Progress recorded.`
        )
      })
    }
  }, [activeChallenge, analysis.metrics, prescription, user, locale, showToast])

  const handleSelectExplorePreset = (presetId: string) => {
    if (presetId === '__blank__') {
      handleExploreNewBlank()
      return
    }
    const found = [...K12_PRESETS, ...PRESET_LENSES].find((p) => p.id === presetId)
    if (!found) return
    setExploreGhostPrescription(null)
    setExploreShowGhost(false)
    setExplorePrescription(clonePrescription(found))
    setExploreSelectedSurfaceIndex(0)
  }

  const handleExploreNewBlank = () => {
    setExploreGhostPrescription(null)
    setExploreShowGhost(false)
    setExplorePrescription(createBlankPrescription())
    setExploreSelectedSurfaceIndex(0)
    showToast(
      locale === 'zh'
        ? '已新建探索空白台：点击右侧「凸透镜 / 凹透镜 / 反光镜」动手摆光路！'
        : 'Blank exploration bench ready — add a Convex, Concave, or Mirror element on the right!'
    )
  }

  const handleExploreAutoFocus = () => {
    if (exploreAnalysis.metrics.bestFocusThickness === null || explorePrescription.surfaces.length === 0) return
    const next = clonePrescription(explorePrescription)
    next.surfaces[next.surfaces.length - 1].thickness = Number(exploreAnalysis.metrics.bestFocusThickness.toFixed(3))
    setExplorePrescription(next)
    showToast(
      locale === 'zh'
        ? `屏幕已自动对齐最清晰焦点：${exploreAnalysis.metrics.bestFocusThickness.toFixed(2)} mm`
        : `Screen snapped to sharpest focus (${exploreAnalysis.metrics.bestFocusThickness.toFixed(2)} mm)`
    )
  }

  const handleExploreOptimize = () => {
    const before = clonePrescription(explorePrescription)
    setExploreGhostPrescription(before)
    setExploreShowGhost(true)
    const targetEffl = exploreAnalysis.metrics.effl ? Math.round(exploreAnalysis.metrics.effl) : null
    const minimizeLca = explorePrescription.surfaces.length >= 3
    const res = optimizePrescription(explorePrescription, {
      targetEffl,
      minimizeLca,
      maxIterations: 45
    })
    setExplorePrescription(res.prescription)
    showToast(
      locale === 'zh'
        ? `一键变清晰完成：光斑 ${res.initialRmsUm.toFixed(1)} → ${res.finalRmsUm.toFixed(1)} µm（虚线为优化前）`
        : `Auto-sharpened: spot ${res.initialRmsUm.toFixed(1)} → ${res.finalRmsUm.toFixed(1)} µm`
    )
  }

  const handleExploreAssignGlass = (surfaceIndex: number, glassId: string) => {
    if (surfaceIndex < 0 || surfaceIndex >= explorePrescription.surfaces.length) return
    const next = clonePrescription(explorePrescription)
    next.surfaces[surfaceIndex].material = glassId
    setExplorePrescription(next)
  }

  const handleNewBlankBench = (forWalkthrough = false) => {
    const blank = createBlankPrescription()
    if (forWalkthrough) {
      blank.id = 'walkthrough-blank'
    }
    setActiveChallenge(null)
    setActiveCloudDesign(null)
    setGhostPrescription(null)
    setShowGhost(false)
    setPrescription(blank)
    setSelectedSurfaceIndex(0)
    applyWalkthroughAction('new_blank', blank)
    if (tab !== 'workbench') navigateTab('workbench')
    showToast(
      locale === 'zh'
        ? '已新建空白光学工作台：可在右侧点击「+ 单透镜 / + 双合镜 / + 反射镜」自由搭建！'
        : 'Blank optical bench ready — click + Singlet, + Doublet, or + Mirror on the right to build!'
    )
  }

  const handleAutoFocus = () => {
    if (analysis.metrics.bestFocusThickness === null || prescription.surfaces.length === 0) return
    const next = clonePrescription(prescription)
    next.surfaces[next.surfaces.length - 1].thickness = Number(analysis.metrics.bestFocusThickness.toFixed(3))
    setPrescription(next)
    showToast(
      locale === 'zh'
        ? `已自动对齐最佳像距：${analysis.metrics.bestFocusThickness.toFixed(2)} mm`
        : `Image plane aligned to best focus (${analysis.metrics.bestFocusThickness.toFixed(2)} mm)`
    )
  }

  const handleDragImageDistance = useCallback((nextThickness: number) => {
    setPrescription((prev) => {
      if (prev.surfaces.length === 0) return prev
      const lastIdx = prev.surfaces.length - 1
      if (Math.abs(prev.surfaces[lastIdx].thickness - nextThickness) < 1e-4) return prev
      const surfaces = prev.surfaces.map((s, idx) => (idx === lastIdx ? { ...s, thickness: nextThickness } : s))
      return { ...prev, surfaces }
    })
  }, [])

  const handleExploreDragImageDistance = useCallback((nextThickness: number) => {
    setExplorePrescription((prev) => {
      if (prev.surfaces.length === 0) return prev
      const lastIdx = prev.surfaces.length - 1
      if (Math.abs(prev.surfaces[lastIdx].thickness - nextThickness) < 1e-4) return prev
      const surfaces = prev.surfaces.map((s, idx) => (idx === lastIdx ? { ...s, thickness: nextThickness } : s))
      return { ...prev, surfaces }
    })
  }, [])

  const handleAutoOptimize = () => {
    const before = clonePrescription(prescription)
    setGhostPrescription(before)
    setShowGhost(true)
    setActiveGhostId('before-opt')

    const isProjectOptimizeStep =
      engineerGuideVisible && !activeChallenge && guideCompletedRef.current === 4 && hasAchromaticGlassPair(prescription)

    const targetEffl =
      activeChallenge?.targetEffl ??
      (isProjectOptimizeStep ? 100 : analysis.metrics.effl ? Math.round(analysis.metrics.effl) : null)
    const minimizeLca = activeChallenge?.minimizeLca ?? (isProjectOptimizeStep ? true : prescription.surfaces.length >= 3)

    const res = optimizePrescription(prescription, {
      targetEffl,
      minimizeLca,
      maxIterations: 45
    })
    setPrescription(res.prescription)
    const nextMetrics = analyzeOpticalSystem(res.prescription, { fastMode: true }).metrics
    const walkRes = applyWalkthroughAction('run_optimize', res.prescription, nextMetrics)

    if (walkRes.rejectedReason !== 'optimize_targets_unmet') {
      showToast(
        locale === 'zh'
          ? `优化完成（${res.iterations} 步）：RMS ${res.initialRmsUm.toFixed(1)} → ${res.finalRmsUm.toFixed(1)} µm（虚线为优化前残影）`
          : `Optimized (${res.iterations} steps): RMS ${res.initialRmsUm.toFixed(1)} → ${res.finalRmsUm.toFixed(1)} µm`
      )
    }
  }

  const handleAssignGlass = (surfaceIndex: number, glassId: string) => {
    if (surfaceIndex < 0 || surfaceIndex >= prescription.surfaces.length) return
    const next = clonePrescription(prescription)
    next.surfaces[surfaceIndex].material = glassId
    setPrescription(next)
    applyWalkthroughAction('edit_surface', next)
    const matLabel = localizeMaterialName(glassId, locale)
    showToast(
      locale === 'zh'
        ? `表面 #${surfaceIndex + 1} 已更换为 ${matLabel}`
        : `Surface #${surfaceIndex + 1} material set to ${matLabel}`
    )
  }

  const handleToggleEngineerGuide = () => {
    if (!hasEngineerGuide) return
    setEngineerGuideVisible((cur) => !cur)
  }

  const handleToggleExploreGuide = () => {
    if (!hasExploreGuide) return
    setExploreGuideVisible((cur) => !cur)
  }

  const handleLaunchChallenge = (challenge: OpticalChallenge) => {
    recordedCompletionRef.current.delete(challenge.id)
    setActiveChallenge(challenge)
    setActiveCloudDesign(null)
    setGhostPrescription(null)
    setShowGhost(false)
    setPrescription(clonePrescription(challenge.starter))
    setSelectedSurfaceIndex(0)
    navigateTab('workbench')
  }

  const handleSaveDesign = async (title: string, description: string, isPublic: boolean) => {
    const res = await saveOpticalDesign({
      user,
      title,
      description,
      isPublic,
      prescription: { ...prescription, title, description },
      metrics: analysis.metrics
    })
    if (res.error) {
      showToast(localizeBackendError(res.error, locale))
      return
    }
    if (res.design) {
      const updated = { ...prescription, title, description }
      setActiveCloudDesign(res.design)
      setPrescription(updated)
      applyWalkthroughAction('save_design', updated, analysis.metrics)
      await refreshCloudCollections(user)
      showToast(
        locale === 'zh'
          ? `已保存方案「${res.design.title}」`
          : `Saved "${res.design.title}"${isPublic ? ' & published to Community' : ''}`
      )
    }
  }

  const handleForkDesign = async (design: StoredDesign) => {
    const forkedTitle = locale === 'zh' ? `${design.title}（派生）` : `${design.title} (Remix)`
    const forkedPrescription: OpticalPrescription = {
      ...clonePrescription(design.prescription),
      id: `fork-${Date.now()}`,
      title: forkedTitle,
      titleZh: locale === 'zh' ? forkedTitle : design.prescription.titleZh
    }
    setPrescription(forkedPrescription)
    setActiveChallenge(null)
    setGhostPrescription(clonePrescription(design.prescription))
    setShowGhost(true)
    navigateTab('workbench')

    if (user || !cloudConfigured) {
      const saved = await saveOpticalDesign({
        user,
        title: forkedTitle,
        description: locale === 'zh' ? `派生自 ${design.author_name}` : `Forked from ${design.author_name}`,
        isPublic: false,
        prescription: forkedPrescription,
        metrics: analyzeOpticalSystem(forkedPrescription, { fastMode: true }).metrics,
        forkedFromId: design.id.startsWith('local-') ? null : design.id
      })
      if (saved.design) {
        setActiveCloudDesign(saved.design)
        await refreshCloudCollections(user)
      }
    }
    showToast(locale === 'zh' ? `已派生「${design.title}」到工作台` : `Forked "${design.title}" into your workbench`)
  }

  const handleCaptureSnapshot = async (label: string) => {
    const snap = await createSnapshotRecord({
      user,
      designId: activeCloudDesign?.id,
      label,
      prescription: clonePrescription(prescription),
      metrics: analysis.metrics
    })
    setSnapshots((prev) => [snap, ...prev])
    setGhostPrescription(clonePrescription(snap.prescription))
    setActiveGhostId(snap.id)
    setShowGhost(true)
    showToast(locale === 'zh' ? '已捕获当前光路快照' : `Captured snapshot: ${label}`)
  }

  const handleSignOut = async () => {
    await signOutUser()
    setUser(null)
    await refreshCloudCollections(null)
    showToast(locale === 'zh' ? '已退出登录' : 'Signed out')
  }

  // Strictly sequential progression for K-12 Explorer 5-mission adventure (fully isolated in Explore tab)
  useEffect(() => {
    if (tab !== 'explore' || !exploreGuideVisible) return
    const cur = explorerCompletedRef.current
    const m = exploreAnalysis.metrics
    const lastSurf = explorePrescription.surfaces[explorePrescription.surfaces.length - 1]

    if (cur === 0) {
      const isSinglet =
        explorePrescription.surfaces.length === 2 && !explorePrescription.surfaces.some((s) => s.material === 'MIRROR')
      if (
        isSinglet &&
        m.effl !== null &&
        m.effl > 15 &&
        m.effl < 200 &&
        m.bestFocusThickness !== null &&
        lastSurf &&
        Math.abs(lastSurf.thickness - m.bestFocusThickness) <= 2.5 &&
        m.rmsSpotUm < 350
      ) {
        explorerCompletedRef.current = 1
        setExplorerCompletedCount(1)
      }
    } else if (cur === 2) {
      if (
        isMyopiaEyeModel(explorePrescription) &&
        isMyopiaGlassesWearing(explorePrescription) &&
        m.bestFocusThickness !== null &&
        lastSurf &&
        Math.abs(lastSurf.thickness - m.bestFocusThickness) < 2.2 &&
        m.rmsSpotUm < 260
      ) {
        explorerCompletedRef.current = 3
        setExplorerCompletedCount(3)
      }
    } else if (cur === 3) {
      const hasMirror = explorePrescription.surfaces.some((s) => s.material === 'MIRROR')
      if (hasMirror && m.rmsSpotUm < 20 && (m.lcaMm === null || Math.abs(m.lcaMm) < 0.01)) {
        explorerCompletedRef.current = 4
        setExplorerCompletedCount(4)
      }
    } else if (cur === 4) {
      if (
        hasAchromaticGlassPair(explorePrescription) &&
        m.lcaMm !== null &&
        Math.abs(m.lcaMm) < 0.2 &&
        m.rmsSpotUm < 35
      ) {
        explorerCompletedRef.current = 5
        setExplorerCompletedCount(5)
      }
    }
  }, [tab, exploreGuideVisible, explorePrescription, exploreAnalysis.metrics])

  const completedLabCount = OPTICAL_CHALLENGES.filter((c) => challengeProgress[c.id]?.completed).length
  const hasWorkbenchOpticalElement = prescription.surfaces.some((s) => s.material !== 'AIR' || s.radius !== null)
  const hasExploreOpticalElement = explorePrescription.surfaces.some((s) => s.material !== 'AIR' || s.radius !== null)
  const isDiffLimited =
    analysis.metrics.airyRadiusUm !== null && analysis.metrics.rmsSpotUm <= analysis.metrics.airyRadiusUm
  const exploreImagePlaneLabel = isMyopiaEyeModel(explorePrescription)
    ? locale === 'zh'
      ? '视网膜'
      : 'RETINA'
    : locale === 'zh'
      ? '屏幕'
      : 'SCREEN'

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg-chrome)] text-[var(--text-primary)] lg:h-screen lg:flex-row lg:overflow-hidden">
      {/* Committed Prussian Optical Navy Navigation Rail (Left on Desktop, Compact Top Strip on Mobile) */}
      <nav
        aria-label={locale === 'zh' ? '主导航' : 'Primary navigation'}
        className="flex h-12 shrink-0 items-center justify-between bg-[var(--bg-rail)] px-2.5 text-[var(--ink-rail)] lg:h-full lg:w-[54px] lg:flex-col lg:px-0 lg:py-3"
      >
        <div className="flex items-center gap-1 lg:flex-col lg:gap-2">
          <button
            type="button"
            onClick={() => navigateTab('workbench')}
            className="flex h-9 w-9 items-center justify-center"
            title="OpticBench"
          >
            <img src="/favicon.svg" alt="OpticBench" className="h-7 w-7 border border-white/20" />
          </button>

          <div className="mx-1 h-5 w-px bg-white/15 lg:mx-0 lg:my-1 lg:h-px lg:w-7" />

          <RailButton
            active={tab === 'workbench'}
            onClick={() => navigateTab('workbench')}
            title={t.navWorkbench}
            icon={<Sliders className="h-4 w-4" />}
          />
          <RailButton
            active={tab === 'explore'}
            onClick={() => navigateTab('explore')}
            title={t.navExplore}
            icon={<GraduationCap className="h-4 w-4" />}
          />
          <RailButton
            active={tab === 'labs'}
            onClick={() => navigateTab('labs')}
            title={`${t.navLabs} (${completedLabCount}/${OPTICAL_CHALLENGES.length})`}
            icon={<Award className="h-4 w-4" />}
            badge={`${completedLabCount}`}
          />
          <RailButton
            active={tab === 'gallery'}
            onClick={() => navigateTab('gallery')}
            title={t.navGallery}
            icon={<Globe className="h-4 w-4" />}
          />
        </div>

        <div className="flex items-center gap-1 lg:flex-col lg:gap-1.5">
          <RailButton
            active={drawerOpen}
            onClick={() => setDrawerOpen(true)}
            title={t.myDesigns}
            icon={<FolderOpen className="h-4 w-4" />}
          />
          <RailButton
            active={shareModalOpen}
            onClick={() => setShareModalOpen(true)}
            title={t.shareExport}
            icon={<Share2 className="h-4 w-4" />}
          />
          <RailButton
            active={activeConcept !== null}
            onClick={() => setActiveConcept((cur) => (cur ? null : 'effl'))}
            title={t.glossary}
            icon={<BookOpen className="h-4 w-4" />}
          />

          <div className="mx-1 hidden h-5 w-px bg-white/15 sm:block lg:mx-0 lg:my-1 lg:h-px lg:w-7" />

          <RailButton
            active={false}
            onClick={() => setLocale((l) => (l === 'en' ? 'zh' : 'en'))}
            title={locale === 'en' ? '切换中文' : 'Switch to English'}
            icon={<Languages className="h-4 w-4" />}
          />
          <RailButton
            active={false}
            onClick={() => setTheme((cur) => (cur === 'light' ? 'dark' : 'light'))}
            title={theme === 'light' ? t.darkBench : t.lightPaper}
            icon={theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          />
          {authChecked &&
            (user ? (
              <RailButton
                active={false}
                onClick={handleSignOut}
                title={`${user.name || user.email} · ${t.signOut}`}
                icon={<LogOut className="h-4 w-4" />}
              />
            ) : (
              <RailButton
                active={authModalOpen}
                onClick={() => setAuthModalOpen(true)}
                title={cloudConfigured ? t.signIn : t.localSandbox}
                icon={cloudConfigured ? <Cloud className="h-4 w-4" /> : <User className="h-4 w-4" />}
              />
            ))}
        </div>
      </nav>

      {/* Main Application Shell */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Quiet, High-Precision Top Strip (Engineer default, Explore lives independently in left rail) */}
        <header className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-strong)] bg-[var(--bg-panel)] px-3 py-1.5 sm:h-11 sm:flex-nowrap sm:gap-3 sm:px-4 sm:py-0">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => navigateTab('workbench')}
              title="OpticBench"
              className="font-serif-plate shrink-0 text-base font-semibold tracking-tight text-[var(--text-primary)] transition-colors hover:text-[var(--accent-vermilion)]"
            >
              OpticBench
            </button>

            <span className="hidden text-[var(--border-strong)] sm:inline">/</span>
            {tab === 'workbench' ? (
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleNewBlankBench(engineerGuideVisible)}
                  title={t.newBlank}
                  className="flex shrink-0 items-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
                >
                  <FilePlus2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  <span>{t.newBlank}</span>
                </button>
                <span
                  className="hidden min-w-0 truncate text-xs font-medium text-[var(--text-secondary)] sm:inline"
                  title={
                    activeChallenge
                      ? locale === 'zh'
                        ? activeChallenge.titleZh
                        : activeChallenge.title
                      : locale === 'zh' && prescription.titleZh
                        ? prescription.titleZh
                        : prescription.title
                  }
                >
                  {activeChallenge
                    ? locale === 'zh'
                      ? activeChallenge.titleZh
                      : activeChallenge.title
                    : locale === 'zh' && prescription.titleZh
                      ? prescription.titleZh
                      : prescription.title}
                </span>
              </div>
            ) : tab === 'explore' ? (
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span className="shrink-0 bg-[var(--accent-vermilion)] px-2 py-0.5 text-[11px] font-semibold text-white">
                  {t.navExplore}
                </span>
                <span
                  className="hidden min-w-0 truncate text-xs font-medium text-[var(--text-secondary)] sm:inline"
                  title={
                    locale === 'zh' && explorePrescription.titleZh
                      ? explorePrescription.titleZh
                      : explorePrescription.title
                  }
                >
                  {locale === 'zh' && explorePrescription.titleZh
                    ? explorePrescription.titleZh
                    : explorePrescription.title}
                </span>
              </div>
            ) : (
              <span className="truncate text-xs font-medium text-[var(--text-secondary)]">
                {tab === 'labs' ? t.navLabs : t.navGallery}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {tab === 'workbench' && (
              <>
                {hasEngineerGuide && (
                  <button
                    type="button"
                    onClick={handleToggleEngineerGuide}
                    className={`flex items-center gap-1.5 whitespace-nowrap border px-2 py-1 text-xs font-medium transition-colors sm:px-2.5 ${
                      engineerGuideVisible
                        ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-bench)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                    }`}
                    title={t.guide}
                  >
                    <Compass className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.guide}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleAutoOptimize}
                  disabled={!hasWorkbenchOpticalElement}
                  title={
                    hasWorkbenchOpticalElement
                      ? t.autoOptimize
                      : locale === 'zh'
                        ? '请先放入单透镜、双合镜或反射镜后再运行自动优化'
                        : 'Insert a lens or mirror before running Auto-Optimize'
                  }
                  className="flex items-center gap-1.5 bg-[var(--accent-vermilion)] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-vermilion-hover)] disabled:cursor-not-allowed disabled:opacity-45 sm:px-3"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.autoOptimize}</span>
                </button>
              </>
            )}

            {tab === 'explore' && (
              <>
                {hasExploreGuide && (
                  <button
                    type="button"
                    onClick={handleToggleExploreGuide}
                    className={`flex items-center gap-1.5 whitespace-nowrap border px-2 py-1 text-xs font-medium transition-colors sm:px-2.5 ${
                      exploreGuideVisible
                        ? 'border-[var(--accent-vermilion)] bg-[var(--bg-elevated)] text-[var(--accent-vermilion)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-bench)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                    }`}
                    title={t.guide}
                  >
                    <Compass className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.guide}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleExploreOptimize}
                  disabled={!hasExploreOpticalElement}
                  title={
                    hasExploreOpticalElement
                      ? locale === 'zh'
                        ? '一键变清晰'
                        : 'Auto-Sharpen'
                      : locale === 'zh'
                        ? '请先放入镜片或反光镜'
                        : 'Add a lens or mirror first'
                  }
                  className="flex items-center gap-1.5 bg-[var(--accent-vermilion)] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-vermilion-hover)] disabled:cursor-not-allowed disabled:opacity-45 sm:px-3"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{locale === 'zh' ? '一键变清晰' : 'Auto-Sharpen'}</span>
                </button>
              </>
            )}

            <span className="hidden font-mono-num border-l border-[var(--border-subtle)] pl-2.5 text-[10px] uppercase tracking-wider text-[var(--text-muted)] md:inline">
              {user ? user.name || t.cloudConnected : cloudConfigured ? t.cloudConnected : t.localSandbox}
            </span>
          </div>
        </header>

        {/* Engineering Workbench View (Completely Isolated from Explore!) */}
        {tab === 'workbench' && (
          <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              {activeChallenge ? (
                <Suspense fallback={null}>
                  <ActiveChallengeBar
                    challenge={activeChallenge}
                    metrics={analysis.metrics}
                    prescription={prescription}
                    onReset={() => setPrescription(clonePrescription(activeChallenge.starter))}
                    onBackToLabs={() => {
                      setActiveChallenge(null)
                      navigateTab('labs')
                    }}
                    onExit={() => setActiveChallenge(null)}
                    onOpenConcept={setActiveConcept}
                    locale={locale}
                  />
                </Suspense>
              ) : (
                hasEngineerGuide && (
                  <BeginnerGuide
                    visible={engineerGuideVisible}
                    completedCount={guideCompletedCount}
                    onClose={() => setEngineerGuideVisible(false)}
                    onResetProject={() => {
                      applyWalkthroughAction('reset_project', prescription)
                      showToast(
                        locale === 'zh'
                          ? '实战项目进度已重置，请从第 01 步开始！'
                          : 'Project walkthrough reset — start from Step 01!'
                      )
                    }}
                    onStepStartBlank={() => handleNewBlankBench(true)}
                    onStepAddSinglet={() => {
                      const singlet = createProjectStarterSinglet()
                      setActiveChallenge(null)
                      setActiveCloudDesign(null)
                      setGhostPrescription(null)
                      setShowGhost(false)
                      setPrescription(singlet)
                      setSelectedSurfaceIndex(0)
                      applyWalkthroughAction('insert_singlet', singlet)
                      showToast(
                        locale === 'zh'
                          ? '已放进 N-BK7 单透镜：下一步点击「放大焦点诊断」查看色差与球差！'
                          : 'Inserted N-BK7 Singlet — next, zoom into focus to inspect chromatic & spherical blur!'
                      )
                    }}
                    onStepZoomFocus={() => {
                      canvasRef.current?.zoomToFocus()
                      applyWalkthroughAction('zoom_focus', prescription, analysis.metrics)
                    }}
                    onStepBuildDoublet={() => {
                      const starterDoublet = createProjectStarterDoublet()
                      setActiveChallenge(null)
                      setActiveCloudDesign(null)
                      setGhostPrescription(clonePrescription(prescription))
                      setShowGhost(true)
                      setPrescription(starterDoublet)
                      setSelectedSurfaceIndex(0)
                      canvasRef.current?.fitView()
                      applyWalkthroughAction('insert_doublet', starterDoublet)
                      showToast(
                        locale === 'zh'
                          ? '已搭建初始 N-BK7 + N-SF5 双合透镜，下一步运行「DLS 优化」自动消除色差！'
                          : 'Starter N-BK7 + N-SF5 doublet placed — now run DLS Auto-Optimize to collapse color & blur!'
                      )
                    }}
                    onStepOptimize={() => {
                      const before = clonePrescription(prescription)
                      setGhostPrescription(before)
                      setShowGhost(true)
                      setActiveGhostId('before-opt')
                      const res = optimizePrescription(prescription, {
                        targetEffl: 100,
                        minimizeLca: true,
                        maxIterations: 45
                      })
                      setPrescription(res.prescription)
                      const nextMetrics = analyzeOpticalSystem(res.prescription, { fastMode: true }).metrics
                      const walkRes = applyWalkthroughAction('run_optimize', res.prescription, nextMetrics)
                      if (walkRes.rejectedReason !== 'optimize_targets_unmet') {
                        showToast(
                          locale === 'zh'
                            ? `DLS 优化完成（${res.iterations} 步）：RMS ${res.initialRmsUm.toFixed(1)} → ${res.finalRmsUm.toFixed(1)} µm！`
                            : `DLS Optimized (${res.iterations} steps): RMS ${res.initialRmsUm.toFixed(1)} → ${res.finalRmsUm.toFixed(1)} µm!`
                        )
                      }
                    }}
                    onStepAddField={() => {
                      const next: OpticalPrescription = {
                        ...prescription,
                        source: { ...prescription.source, fieldAnglesDeg: [0, 5] }
                      }
                      setPrescription(next)
                      setAnalysisTab('spot')
                      applyWalkthroughAction('edit_fields', next)
                      showToast(
                        locale === 'zh'
                          ? '已加入 0° / 5° 视场：可在下方点列图切换 0° 与 5° 对比离轴彗差！'
                          : 'Added 0° / 5° fields — switch fields in the Spot Diagram below to inspect off-axis coma!'
                      )
                    }}
                    onStepOpenSave={() => setDrawerOpen(true)}
                    onStepOpenExport={() => setShareModalOpen(true)}
                    onOpenLabs={() => navigateTab('labs')}
                    onOpenConcept={setActiveConcept}
                    locale={locale}
                  />
                )
              )}

              {/* Engineering First-Order Telemetry Register (strict single-row horizontal scroll so canvas height never shrinks) */}
              <div className="flex shrink-0 flex-nowrap items-center justify-between gap-x-4 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3.5 py-1.5 text-xs">
                <div className="flex shrink-0 flex-nowrap items-center gap-x-4">
                  <MetricItem
                    label={t.metrics.effl}
                    value={analysis.metrics.effl !== null ? `${analysis.metrics.effl.toFixed(2)} mm` : '∞'}
                    onClick={() => setActiveConcept('effl')}
                    locale={locale}
                  />
                  <MetricItem
                    label={t.metrics.bfl}
                    value={analysis.metrics.bfl !== null ? `${analysis.metrics.bfl.toFixed(2)} mm` : '—'}
                    onClick={() => setActiveConcept('bfl')}
                    locale={locale}
                  />
                  <MetricItem
                    label={t.metrics.fnum}
                    value={analysis.metrics.fNumber !== null ? `F/${analysis.metrics.fNumber.toFixed(2)}` : '—'}
                    onClick={() => setActiveConcept('fnum')}
                    locale={locale}
                  />
                  <MetricItem
                    label={t.metrics.rms}
                    value={
                      analysis.metrics.rmsSpotUm < 1000
                        ? `${analysis.metrics.rmsSpotUm.toFixed(1)} µm`
                        : `${(analysis.metrics.rmsSpotUm / 1000).toFixed(2)} mm`
                    }
                    highlight={isDiffLimited ? 'emerald' : undefined}
                    onClick={() => setActiveConcept('rms')}
                    locale={locale}
                  />
                  {analysis.metrics.offAxisRmsSpotUm !== null && (
                    <MetricItem
                      label={locale === 'zh' ? '离轴 RMS' : 'Off-Axis RMS'}
                      value={
                        analysis.metrics.offAxisRmsSpotUm < 1000
                          ? `${analysis.metrics.offAxisRmsSpotUm.toFixed(1)} µm`
                          : `${(analysis.metrics.offAxisRmsSpotUm / 1000).toFixed(2)} mm`
                      }
                      onClick={() => setActiveConcept('field')}
                      locale={locale}
                    />
                  )}
                  <MetricItem
                    label={t.metrics.lca}
                    value={analysis.metrics.lcaMm !== null ? `${analysis.metrics.lcaMm.toFixed(3)} mm` : '—'}
                    onClick={() => setActiveConcept('lca')}
                    locale={locale}
                  />
                  <MetricItem
                    label={t.metrics.lsa}
                    value={analysis.metrics.lsaMm !== null ? `${analysis.metrics.lsaMm.toFixed(2)} mm` : '—'}
                    onClick={() => setActiveConcept('lsa')}
                    locale={locale}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setActiveConcept('throughput')}
                  className="font-mono-num shrink-0 whitespace-nowrap text-[11px] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
                >
                  {t.metrics.throughput}:{' '}
                  <span
                    className={
                      analysis.metrics.throughputPct < 90
                        ? 'font-semibold text-[var(--accent-crimson)]'
                        : 'text-[var(--text-primary)]'
                    }
                  >
                    {analysis.metrics.throughputPct.toFixed(0)}%
                  </span>
                </button>
              </div>

              {/* Hero Optical Drafting Plate */}
              <OpticalCanvas
                ref={canvasRef}
                prescription={prescription}
                analysis={analysis}
                ghostAnalysis={ghostAnalysis}
                showGhost={showGhost}
                onToggleGhost={() => setShowGhost((v) => !v)}
                showPostScreenRays={showPostScreenRays}
                onTogglePostScreenRays={() => setShowPostScreenRays((v) => !v)}
                onChangeImageDistance={handleDragImageDistance}
                selectedSurfaceIndex={selectedSurfaceIndex}
                onSelectSurface={setSelectedSurfaceIndex}
                onUserZoomFocus={() => applyWalkthroughAction('zoom_focus', prescription, analysis.metrics)}
                imagePlaneLabel={locale === 'zh' ? '像面' : 'IMG'}
                theme={theme}
                locale={locale}
              />

              {/* Bottom 4-Plate Diagnostic Dock */}
              <AnalysisDock
                prescription={prescription}
                analysis={analysis}
                selectedSurfaceIndex={selectedSurfaceIndex}
                activeTab={analysisTab}
                onTabChange={setAnalysisTab}
                onAssignGlass={handleAssignGlass}
                onOpenConcept={setActiveConcept}
                theme={theme}
                locale={locale}
              />
            </div>

            <LensDataEditor
              prescription={prescription}
              metrics={analysis.metrics}
              selectedSurfaceIndex={selectedSurfaceIndex}
              onSelectSurface={setSelectedSurfaceIndex}
              onChangePrescription={(next, action) => {
                setPrescription(next)
                if (action) applyWalkthroughAction(action, next)
              }}
              onAutoFocus={handleAutoFocus}
              onOpenGallery={() => navigateTab('gallery')}
              onOpenConcept={setActiveConcept}
              theme={theme}
              locale={locale}
            />
          </main>
        )}

        {/* Independent K-12 Explore Mode View (Zero cross-contamination with Engineering Workbench) */}
        {tab === 'explore' && (
          <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              {hasExploreGuide && (
                <ExplorerMissionBar
                  visible={exploreGuideVisible}
                  completedCount={explorerCompletedCount}
                  onClose={() => setExploreGuideVisible(false)}
                  onResetMissions={() => {
                    explorerCompletedRef.current = 0
                    setExplorerCompletedCount(0)
                    handleSelectExplorePreset('magnifying-glass')
                    showToast(
                      locale === 'zh'
                        ? '已重置 5 关趣味探险，从第 01 关放大镜聚光开始吧！'
                        : 'Explorer missions reset — start with Mission 01: Focus Sunlight!'
                    )
                  }}
                  onMissionSunlight={() => {
                    handleSelectExplorePreset('magnifying-glass')
                    exploreCanvasRef.current?.fitView()
                    showToast(
                      locale === 'zh'
                        ? '拖动右侧「屏幕位置」或点「自动对焦」，找到最烫的焦点！'
                        : 'Slide Screen Position on the right (or click Auto-Focus) to catch the hot spot!'
                    )
                  }}
                  onMissionRainbow={() => {
                    handleSelectExplorePreset('rainbow-crystal')
                    window.setTimeout(() => {
                      exploreCanvasRef.current?.zoomToFocus()
                      if (explorerCompletedRef.current === 1) {
                        explorerCompletedRef.current = 2
                        setExplorerCompletedCount(2)
                      }
                    }, 120)
                    showToast(
                      locale === 'zh'
                        ? '看！彩虹水晶里蓝光（蓝线）比红光（红线）拐弯更狠，焦点分开了超过 2 mm！'
                        : 'Look! Inside Rainbow Crystal, blue light bends harder than red light by over 2 mm!'
                    )
                  }}
                  onMissionMyopia={() => {
                    handleSelectExplorePreset('myopia-eye')
                    exploreCanvasRef.current?.fitView()
                    showToast(
                      locale === 'zh'
                        ? '现在光线聚在视网膜前面（模糊）：点右侧「戴上近视凹透镜」把焦点推回视网膜！'
                        : 'Light crosses BEFORE the retina (blurry) — click "Put On Concave Glasses" on the right!'
                    )
                  }}
                  onMissionMirror={() => {
                    handleSelectExplorePreset('parabolic-telescope')
                    exploreCanvasRef.current?.fitView()
                  }}
                  onMissionTelescope={() => {
                    handleSelectExplorePreset('achromatic-doublet')
                    exploreCanvasRef.current?.fitView()
                  }}
                  onOpenConcept={setActiveConcept}
                  locale={locale}
                />
              )}

              {/* Explorer Friendly Telemetry Register (strict single-row horizontal scroll) */}
              <div className="flex shrink-0 flex-nowrap items-center justify-between gap-x-4 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3.5 py-1.5 text-xs">
                <div className="flex shrink-0 flex-nowrap items-center gap-x-4">
                  <MetricItem
                    label={locale === 'zh' ? '焦距' : 'Focal Length'}
                    value={exploreAnalysis.metrics.effl !== null ? `${exploreAnalysis.metrics.effl.toFixed(1)} mm` : '∞'}
                    onClick={() => setActiveConcept('effl')}
                    locale={locale}
                  />
                  <MetricItem
                    label={locale === 'zh' ? '聚焦清晰度' : 'Clarity'}
                    value={
                      exploreAnalysis.metrics.rmsSpotUm < 40
                        ? locale === 'zh'
                          ? `非常清晰 (${exploreAnalysis.metrics.rmsSpotUm.toFixed(1)} µm)`
                          : `Razor Sharp (${exploreAnalysis.metrics.rmsSpotUm.toFixed(1)} µm)`
                        : exploreAnalysis.metrics.rmsSpotUm < 260
                          ? locale === 'zh'
                            ? `较清晰 (${exploreAnalysis.metrics.rmsSpotUm.toFixed(0)} µm)`
                            : `Good (${exploreAnalysis.metrics.rmsSpotUm.toFixed(0)} µm)`
                          : locale === 'zh'
                            ? `较模糊 (${exploreAnalysis.metrics.rmsSpotUm.toFixed(0)} µm)`
                            : `Blurry (${exploreAnalysis.metrics.rmsSpotUm.toFixed(0)} µm)`
                    }
                    highlight={exploreAnalysis.metrics.rmsSpotUm < 40 ? 'emerald' : undefined}
                    onClick={() => setActiveConcept('rms')}
                    locale={locale}
                  />
                  <MetricItem
                    label={locale === 'zh' ? '彩虹色边' : 'Rainbow Edge'}
                    value={
                      exploreAnalysis.metrics.lcaMm === null
                        ? '—'
                        : Math.abs(exploreAnalysis.metrics.lcaMm) < 0.15
                          ? locale === 'zh'
                            ? '几乎没有!'
                            : 'None!'
                          : `${Math.abs(exploreAnalysis.metrics.lcaMm).toFixed(2)} mm`
                    }
                    highlight={
                      exploreAnalysis.metrics.lcaMm !== null && Math.abs(exploreAnalysis.metrics.lcaMm) < 0.15
                        ? 'emerald'
                        : undefined
                    }
                    onClick={() => setActiveConcept('lca')}
                    locale={locale}
                  />
                  <MetricItem
                    label={locale === 'zh' ? '光束宽度' : 'Beam Width'}
                    value={`${explorePrescription.source.entrancePupilDiameter.toFixed(0)} mm`}
                    onClick={() => setActiveConcept('epd')}
                    locale={locale}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setActiveConcept('throughput')}
                  className="font-mono-num shrink-0 whitespace-nowrap text-[11px] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
                >
                  {t.metrics.throughput}:{' '}
                  <span
                    className={
                      exploreAnalysis.metrics.throughputPct < 90
                        ? 'font-semibold text-[var(--accent-crimson)]'
                        : 'text-[var(--text-primary)]'
                    }
                  >
                    {exploreAnalysis.metrics.throughputPct.toFixed(0)}%
                  </span>
                </button>
              </div>

              <OpticalCanvas
                ref={exploreCanvasRef}
                prescription={explorePrescription}
                analysis={exploreAnalysis}
                ghostAnalysis={exploreGhostAnalysis}
                showGhost={exploreShowGhost}
                onToggleGhost={() => setExploreShowGhost((v) => !v)}
                showPostScreenRays={showPostScreenRays}
                onTogglePostScreenRays={() => setShowPostScreenRays((v) => !v)}
                onChangeImageDistance={isMyopiaEyeModel(explorePrescription) ? undefined : handleExploreDragImageDistance}
                selectedSurfaceIndex={exploreSelectedSurfaceIndex}
                onSelectSurface={setExploreSelectedSurfaceIndex}
                onUserZoomFocus={() => {
                  if (
                    exploreGuideVisible &&
                    explorerCompletedRef.current === 1 &&
                    exploreAnalysis.metrics.lcaMm !== null &&
                    Math.abs(exploreAnalysis.metrics.lcaMm) >= 1.5
                  ) {
                    explorerCompletedRef.current = 2
                    setExplorerCompletedCount(2)
                  }
                }}
                imagePlaneLabel={exploreImagePlaneLabel}
                theme={theme}
                locale={locale}
              />

              <AnalysisDock
                prescription={explorePrescription}
                analysis={exploreAnalysis}
                selectedSurfaceIndex={exploreSelectedSurfaceIndex}
                activeTab={exploreAnalysisTab}
                onTabChange={setExploreAnalysisTab}
                onAssignGlass={handleExploreAssignGlass}
                onOpenConcept={setActiveConcept}
                theme={theme}
                locale={locale}
              />
            </div>

            <Suspense
              fallback={
                <aside className="flex h-full w-full items-center justify-center border-l border-[var(--border-strong)] bg-[var(--bg-panel)] text-xs text-[var(--text-muted)] lg:w-[412px] lg:shrink-0">
                  {locale === 'zh' ? '正在加载探索模式...' : 'Loading Explorer...'}
                </aside>
              }
            >
              <ExplorerSidebar
                prescription={explorePrescription}
                metrics={exploreAnalysis.metrics}
                onSelectDiscovery={(id) => {
                  handleSelectExplorePreset(id)
                  window.setTimeout(() => exploreCanvasRef.current?.fitView(), 40)
                }}
                onChangePrescription={(next) => setExplorePrescription(next)}
                onAutoFocus={handleExploreAutoFocus}
                onOptimize={handleExploreOptimize}
                onNewBlank={handleExploreNewBlank}
                onOpenConcept={setActiveConcept}
                theme={theme}
                locale={locale}
              />
            </Suspense>
          </main>
        )}

        {tab === 'labs' && (
          <Suspense
            fallback={
              <div className="flex flex-1 items-center justify-center bg-[var(--bg-bench)] text-xs text-[var(--text-muted)]">
                {locale === 'zh' ? '正在加载闯关实验...' : 'Loading Optical Labs...'}
              </div>
            }
          >
            <ChallengesView
              progressMap={challengeProgress}
              onLaunchChallenge={handleLaunchChallenge}
              theme={theme}
              locale={locale}
            />
          </Suspense>
        )}

        {tab === 'gallery' && (
          <Suspense
            fallback={
              <div className="flex flex-1 items-center justify-center bg-[var(--bg-bench)] text-xs text-[var(--text-muted)]">
                {locale === 'zh' ? '正在加载方案库...' : 'Loading Community Gallery...'}
              </div>
            }
          >
            <GalleryView
              publicDesigns={publicDesigns}
              loading={loadingPublic}
              onOpenPrescription={(p, meta) => {
                setActiveChallenge(null)
                setActiveCloudDesign(meta ?? null)
                setGhostPrescription(null)
                setShowGhost(false)
                setPrescription(clonePrescription(p))
                setSelectedSurfaceIndex(0)
                navigateTab('workbench')
              }}
              onOpenExplorePreset={(p) => {
                setExploreGhostPrescription(null)
                setExploreShowGhost(false)
                setExplorePrescription(clonePrescription(p))
                setExploreSelectedSurfaceIndex(0)
                navigateTab('explore')
              }}
              onForkDesign={handleForkDesign}
              onOpenPublishDrawer={() => setDrawerOpen(true)}
              theme={theme}
              locale={locale}
            />
          </Suspense>
        )}
      </div>

      {/* Drawers & Modals (Lazy-loaded so initial bench bundle stays lean) */}
      <Suspense fallback={null}>
        {drawerOpen && (
          <MyDesignsDrawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            user={user}
            onOpenAuth={() => {
              setDrawerOpen(false)
              setAuthModalOpen(true)
            }}
            currentPrescription={prescription}
            currentMetrics={analysis.metrics}
            designs={myDesigns}
            snapshots={snapshots}
            activeGhostId={activeGhostId}
            onSaveDesign={handleSaveDesign}
            onLoadDesign={(d) => {
              setActiveChallenge(null)
              setActiveCloudDesign(d)
              setPrescription(clonePrescription(d.prescription))
              setSelectedSurfaceIndex(0)
              navigateTab('workbench')
              showToast(locale === 'zh' ? `已加载方案「${d.title}」` : `Loaded "${d.title}"`)
            }}
            onTogglePublic={async (d) => {
              const res = await toggleDesignPublic(user, d.id, !d.is_public)
              if (res.error) showToast(localizeBackendError(res.error, locale))
              else await refreshCloudCollections(user)
            }}
            onDeleteDesign={async (d) => {
              const res = await deleteOpticalDesign(user, d.id)
              if (res.error) showToast(localizeBackendError(res.error, locale))
              else await refreshCloudCollections(user)
            }}
            onCaptureSnapshot={handleCaptureSnapshot}
            onSelectGhostSnapshot={(snap) => {
              if (!snap) {
                setGhostPrescription(null)
                setActiveGhostId(null)
                setShowGhost(false)
              } else {
                setGhostPrescription(clonePrescription(snap.prescription))
                setActiveGhostId(snap.id)
                setShowGhost(true)
              }
            }}
            locale={locale}
          />
        )}

        {authModalOpen && (
          <AuthModal
            open={authModalOpen}
            onClose={() => setAuthModalOpen(false)}
            onAuthenticated={async (u) => {
              setUser(u)
              await refreshCloudCollections(u)
              showToast(locale === 'zh' ? `欢迎回来，${u.name || u.email}` : `Signed in as ${u.name || u.email}`)
            }}
            locale={locale}
          />
        )}

        {shareModalOpen && (
          <ShareExportModal
            open={shareModalOpen}
            onClose={() => setShareModalOpen(false)}
            prescription={tab === 'explore' ? explorePrescription : prescription}
            activeCloudDesign={tab === 'explore' ? null : activeCloudDesign}
            onExportPng={() => (tab === 'explore' ? exploreCanvasRef : canvasRef).current?.exportPng() ?? null}
            onExportCompleted={() => applyWalkthroughAction('export_or_copy', prescription, analysis.metrics)}
            onImportPrescription={(imported) => {
              setActiveChallenge(null)
              setActiveCloudDesign(null)
              setPrescription(clonePrescription(imported))
              setSelectedSurfaceIndex(0)
              navigateTab('workbench')
              showToast(
                locale === 'zh'
                  ? `已导入「${imported.titleZh || imported.title}」`
                  : `Imported "${imported.title}"`
              )
            }}
            locale={locale}
          />
        )}
      </Suspense>

      <ConceptPopover activeConcept={activeConcept} onSelectConcept={setActiveConcept} locale={locale} />

      {toast && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-4 left-1/2 z-50 max-w-[92vw] -translate-x-1/2 border border-[var(--border-strong)] bg-[var(--bg-rail)] px-4 py-2 text-xs font-medium text-[var(--bg-rail-active)] animate-reveal lg:bottom-[224px] lg:left-[calc(54px+(100vw-466px)/2)]"
          style={{ boxShadow: 'var(--shadow-popover)' }}
        >
          {toast}
        </div>
      )}
    </div>
  )
}

function RailButton({
  active,
  onClick,
  title,
  icon,
  badge
}: {
  active: boolean
  onClick: () => void
  title: string
  icon: React.ReactNode
  badge?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`relative flex h-9 w-9 items-center justify-center transition-colors ${
        active
          ? 'bg-[var(--bg-rail-active)] text-[var(--ink-rail-active)]'
          : 'text-[var(--ink-rail)] hover:bg-[var(--bg-rail-hover)] hover:text-white'
      }`}
    >
      {icon}
      {badge && (
        <span className="font-mono-num absolute -right-0.5 -top-0.5 bg-[var(--accent-vermilion)] px-1 text-[9px] font-bold leading-tight text-white">
          {badge}
        </span>
      )}
    </button>
  )
}

function MetricItem({
  label,
  value,
  highlight,
  onClick,
  locale
}: {
  label: string
  value: string
  highlight?: 'emerald'
  onClick?: () => void
  locale: Locale
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex shrink-0 items-baseline gap-1.5 whitespace-nowrap text-left"
      title={locale === 'zh' ? `点击查看「${label}」原理` : `Click to learn about ${label}`}
    >
      <span className="whitespace-nowrap text-[11px] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 transition-colors group-hover:text-[var(--accent-vermilion)]">
        {label}
      </span>
      <span
        className={`font-mono-num whitespace-nowrap text-xs font-semibold ${
          highlight === 'emerald' ? 'text-[var(--accent-emerald)]' : 'text-[var(--text-primary)]'
        }`}
      >
        {value}
      </span>
    </button>
  )
}
