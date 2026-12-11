import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Award,
  BookOpen,
  Cloud,
  Compass,
  FilePlus2,
  FolderOpen,
  Globe,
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
import { AuthModal } from './components/AuthModal'
import { BeginnerGuide } from './components/BeginnerGuide'
import { ActiveChallengeBar, ChallengesView } from './components/ChallengesView'
import { ConceptPopover } from './components/ConceptPopover'
import { GalleryView } from './components/GalleryView'
import { LensDataEditor } from './components/LensDataEditor'
import { MyDesignsDrawer } from './components/MyDesignsDrawer'
import { OpticalCanvas, OpticalCanvasHandle } from './components/OpticalCanvas'
import { ShareExportModal } from './components/ShareExportModal'
import { COPY, Locale } from './i18n'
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
import { PRESET_LENSES, clonePrescription, createBlankPrescription } from './optics/presets'
import { analyzeOpticalSystem } from './optics/raytracer'
import { OpticalMetrics, OpticalPrescription } from './optics/types'
import {
  WalkthroughActionType,
  createProjectStarterDoublet,
  createProjectStarterSinglet,
  evaluateWalkthroughAction,
  hasAchromaticGlassPair
} from './optics/walkthrough'

type ActiveTab = 'workbench' | 'labs' | 'gallery'

function getInitialTabFromPath(): ActiveTab {
  const path = window.location.pathname
  if (path.startsWith('/labs')) return 'labs'
  if (path.startsWith('/gallery')) return 'gallery'
  return 'workbench'
}

export default function App() {
  const [locale, setLocale] = useState<Locale>('en')
  // Default to Optical Monograph Archival Vellum (Light) world — zero generic AI dark-slate vibe!
  const [theme, setTheme] = useState<'dark' | 'light'>('light')
  const [tab, setTab] = useState<ActiveTab>(getInitialTabFromPath)

  const [prescription, setPrescription] = useState<OpticalPrescription>(() => clonePrescription(PRESET_LENSES[0]))
  const [selectedSurfaceIndex, setSelectedSurfaceIndex] = useState(0)
  const [activeChallenge, setActiveChallenge] = useState<OpticalChallenge | null>(null)
  const [activeCloudDesign, setActiveCloudDesign] = useState<StoredDesign | null>(null)

  const [ghostPrescription, setGhostPrescription] = useState<OpticalPrescription | null>(null)
  const [activeGhostId, setActiveGhostId] = useState<string | number | null>(null)
  const [showGhost, setShowGhost] = useState(false)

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
  const [activeConcept, setActiveConcept] = useState<ConceptId | null>(null)
  const [guideVisible, setGuideVisible] = useState<boolean>(() => {
    try {
      return localStorage.getItem('opticbench.guide.dismissed.v1') !== '1'
    } catch {
      return true
    }
  })
  const [guideCompletedCount, setGuideCompletedCount] = useState(0)
  const guideCompletedRef = useRef(0)

  const canvasRef = useRef<OpticalCanvasHandle | null>(null)
  const recordedCompletionRef = useRef<Set<string>>(new Set())

  const t = COPY[locale]
  const cloudConfigured = isCloudBackendConfigured()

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
      if (!guideVisible || activeChallenge) {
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
    [guideVisible, activeChallenge, locale, showToast]
  )

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const analysis = useMemo(() => analyzeOpticalSystem(prescription), [prescription])
  const ghostAnalysis = useMemo(
    () => (ghostPrescription ? analyzeOpticalSystem(ghostPrescription) : null),
    [ghostPrescription]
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
          showToast(`Loaded shared lens: ${decoded.title}`)
        }
      }

      const shareMatch = window.location.pathname.match(/^\/share\/([^/]+)$/)
      if (shareMatch && !cancelled) {
        const shared = await fetchDesignBySlug(decodeURIComponent(shareMatch[1]))
        if (shared && !cancelled) {
          setPrescription(clonePrescription(shared.prescription))
          setActiveCloudDesign(shared)
          setTab('workbench')
          showToast(`Loaded shared design "${shared.title}" by ${shared.author_name}`)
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

  const handleSelectPreset = (presetId: string) => {
    if (presetId === '__blank__') {
      handleNewBlankBench()
      return
    }
    const found = PRESET_LENSES.find((p) => p.id === presetId)
    if (!found) return
    const next = clonePrescription(found)
    setActiveChallenge(null)
    setActiveCloudDesign(null)
    setGhostPrescription(null)
    setShowGhost(false)
    setPrescription(next)
    setSelectedSurfaceIndex(0)
    applyWalkthroughAction('load_preset', next)
  }

  const handleNewBlankBench = () => {
    const blank = createBlankPrescription()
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

  const handleAutoOptimize = () => {
    const before = clonePrescription(prescription)
    setGhostPrescription(before)
    setShowGhost(true)
    setActiveGhostId('before-opt')

    const isProjectOptimizeStep =
      guideVisible && !activeChallenge && guideCompletedRef.current === 4 && hasAchromaticGlassPair(prescription)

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
    showToast(
      locale === 'zh'
        ? `表面 #${surfaceIndex + 1} 已更换为 ${glassId}`
        : `Surface #${surfaceIndex + 1} material set to ${glassId}`
    )
  }

  const handleCloseGuide = () => {
    setGuideVisible(false)
    try {
      localStorage.setItem('opticbench.guide.dismissed.v1', '1')
    } catch {
      // Ignore storage errors
    }
  }

  const handleToggleGuide = () => {
    setGuideVisible((cur) => {
      const next = !cur
      try {
        localStorage.setItem('opticbench.guide.dismissed.v1', next ? '0' : '1')
      } catch {
        // Ignore storage errors
      }
      return next
    })
    if (tab !== 'workbench') navigateTab('workbench')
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
      showToast(res.error)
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
    const forkedTitle = `${design.title} (Remix)`
    const forkedPrescription: OpticalPrescription = {
      ...clonePrescription(design.prescription),
      id: `fork-${Date.now()}`,
      title: forkedTitle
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
        description: `Forked from ${design.author_name}`,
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
    showToast(locale === 'zh' ? `已 Fork「${design.title}」到工作台` : `Forked "${design.title}" into your workbench`)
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

  const completedLabCount = OPTICAL_CHALLENGES.filter((c) => challengeProgress[c.id]?.completed).length
  const isDiffLimited =
    analysis.metrics.airyRadiusUm !== null && analysis.metrics.rmsSpotUm <= analysis.metrics.airyRadiusUm

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg-chrome)] text-[var(--text-primary)] lg:h-screen lg:flex-row lg:overflow-hidden">
      {/* Committed Prussian Optical Navy Navigation Rail (Left on Desktop, Compact Top Strip on Mobile) */}
      <nav
        aria-label="Primary navigation"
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
        {/* Quiet, High-Precision Top Strip (Zero Button Clutter!) */}
        <header className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-strong)] bg-[var(--bg-panel)] px-3 sm:gap-3 sm:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <span className="font-serif-plate shrink-0 text-base font-semibold tracking-tight text-[var(--text-primary)]">
              OpticBench
            </span>
            <span className="hidden text-[var(--border-strong)] sm:inline">/</span>
            {tab === 'workbench' ? (
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <select
                  value={PRESET_LENSES.some((p) => p.id === prescription.id) ? prescription.id : ''}
                  onChange={(e) => {
                    if (e.target.value) handleSelectPreset(e.target.value)
                  }}
                  aria-label={t.presets}
                  className="w-full min-w-0 max-w-[250px] truncate border border-[var(--border-strong)] bg-[var(--bg-bench)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] sm:px-2.5"
                >
                  {!PRESET_LENSES.some((p) => p.id === prescription.id) && (
                    <option value="">
                      {locale === 'zh' && prescription.titleZh ? prescription.titleZh : prescription.title}
                    </option>
                  )}
                  <option value="__blank__">
                    + {locale === 'zh' ? '新建空白光学工作台' : 'New Blank Optical Bench'}
                  </option>
                  {PRESET_LENSES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {locale === 'zh' && p.titleZh ? p.titleZh : p.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleNewBlankBench}
                  title={t.newBlank}
                  className="flex shrink-0 items-center gap-1 border border-[var(--border-strong)] bg-[var(--bg-bench)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
                >
                  <FilePlus2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  <span className="hidden md:inline">{t.newBlank}</span>
                </button>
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
                <button
                  type="button"
                  onClick={handleToggleGuide}
                  className={`flex items-center gap-1.5 border px-2 py-1 text-xs font-medium transition-colors sm:px-2.5 ${
                    guideVisible && !activeChallenge
                      ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                  title={t.guide}
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.guide}</span>
                </button>

                <button
                  type="button"
                  onClick={handleAutoOptimize}
                  title={t.autoOptimize}
                  className="flex items-center gap-1.5 bg-[var(--accent-vermilion)] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-vermilion-hover)] sm:px-3"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.autoOptimize}</span>
                </button>
              </>
            )}

            <span className="hidden font-mono-num border-l border-[var(--border-subtle)] pl-2.5 text-[10px] uppercase tracking-wider text-[var(--text-muted)] md:inline">
              {user ? user.name || t.cloudConnected : cloudConfigured ? t.cloudConnected : t.localSandbox}
            </span>
          </div>
        </header>

        {/* Workbench View */}
        {tab === 'workbench' && (
          <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              {activeChallenge ? (
                <ActiveChallengeBar
                  challenge={activeChallenge}
                  metrics={analysis.metrics}
                  prescription={prescription}
                  onReset={() => setPrescription(clonePrescription(activeChallenge.starter))}
                  onExit={() => setActiveChallenge(null)}
                  onOpenConcept={setActiveConcept}
                  locale={locale}
                />
              ) : (
                <BeginnerGuide
                  visible={guideVisible}
                  completedCount={guideCompletedCount}
                  onClose={handleCloseGuide}
                  onResetProject={() => {
                    applyWalkthroughAction('reset_project', prescription)
                    showToast(
                      locale === 'zh'
                        ? '实战项目进度已重置，请从第 01 步开始！'
                        : 'Project walkthrough reset — start from Step 01!'
                    )
                  }}
                  onStepStartBlank={handleNewBlankBench}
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
              )}

              {/* Ruled First-Order Telemetry Register */}
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] px-4 py-1.5 text-xs">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  <MetricItem
                    label={t.metrics.effl}
                    value={analysis.metrics.effl !== null ? `${analysis.metrics.effl.toFixed(2)} mm` : '∞'}
                    onClick={() => setActiveConcept('effl')}
                  />
                  <MetricItem
                    label={t.metrics.bfl}
                    value={analysis.metrics.bfl !== null ? `${analysis.metrics.bfl.toFixed(2)} mm` : '—'}
                    onClick={() => setActiveConcept('bfl')}
                  />
                  <MetricItem
                    label={t.metrics.fnum}
                    value={analysis.metrics.fNumber !== null ? `F/${analysis.metrics.fNumber.toFixed(2)}` : '—'}
                    onClick={() => setActiveConcept('fnum')}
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
                    />
                  )}
                  <MetricItem
                    label={t.metrics.lca}
                    value={analysis.metrics.lcaMm !== null ? `${analysis.metrics.lcaMm.toFixed(3)} mm` : '—'}
                    onClick={() => setActiveConcept('lca')}
                  />
                  <MetricItem
                    label={t.metrics.lsa}
                    value={analysis.metrics.lsaMm !== null ? `${analysis.metrics.lsaMm.toFixed(2)} mm` : '—'}
                    onClick={() => setActiveConcept('lsa')}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setActiveConcept('throughput')}
                  className="font-mono-num text-[11px] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent-vermilion)]"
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
                selectedSurfaceIndex={selectedSurfaceIndex}
                onSelectSurface={setSelectedSurfaceIndex}
                onUserZoomFocus={() => applyWalkthroughAction('zoom_focus', prescription, analysis.metrics)}
                theme={theme}
                locale={locale}
              />

              {/* Bottom 3-Plate Diagnostic Dock */}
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

            {/* Right Spreadsheet LDE + Vernier Inspector */}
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
              onOpenConcept={setActiveConcept}
              theme={theme}
              locale={locale}
            />
          </main>
        )}

        {tab === 'labs' && (
          <ChallengesView
            progressMap={challengeProgress}
            onLaunchChallenge={handleLaunchChallenge}
            theme={theme}
            locale={locale}
          />
        )}

        {tab === 'gallery' && (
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
            onForkDesign={handleForkDesign}
            onOpenPublishDrawer={() => setDrawerOpen(true)}
            theme={theme}
            locale={locale}
          />
        )}
      </div>

      {/* Drawers & Modals */}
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
          showToast(`Loaded "${d.title}"`)
        }}
        onTogglePublic={async (d) => {
          const res = await toggleDesignPublic(user, d.id, !d.is_public)
          if (res.error) showToast(res.error)
          else await refreshCloudCollections(user)
        }}
        onDeleteDesign={async (d) => {
          const res = await deleteOpticalDesign(user, d.id)
          if (res.error) showToast(res.error)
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

      <ShareExportModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        prescription={prescription}
        activeCloudDesign={activeCloudDesign}
        onExportPng={() => canvasRef.current?.exportPng() ?? null}
        onExportCompleted={() => applyWalkthroughAction('export_or_copy', prescription, analysis.metrics)}
        onImportPrescription={(imported) => {
          setActiveChallenge(null)
          setActiveCloudDesign(null)
          setPrescription(clonePrescription(imported))
          setSelectedSurfaceIndex(0)
          showToast(`Imported "${imported.title}"`)
        }}
        locale={locale}
      />

      <ConceptPopover activeConcept={activeConcept} onSelectConcept={setActiveConcept} locale={locale} />

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 border border-[var(--border-strong)] bg-[var(--bg-rail)] px-4 py-2 text-xs font-medium text-[var(--bg-rail-active)] animate-reveal"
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
  onClick
}: {
  label: string
  value: string
  highlight?: 'emerald'
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-baseline gap-1.5 text-left"
      title={`Click to learn about ${label}`}
    >
      <span className="text-[11px] text-[var(--text-muted)] underline decoration-dotted underline-offset-4 transition-colors group-hover:text-[var(--accent-vermilion)]">
        {label}
      </span>
      <span
        className={`font-mono-num text-xs font-semibold ${
          highlight === 'emerald' ? 'text-[var(--accent-emerald)]' : 'text-[var(--text-primary)]'
        }`}
      >
        {value}
      </span>
    </button>
  )
}
