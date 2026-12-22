import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Crosshair, Eye, EyeOff, Maximize2, ZoomIn, ZoomOut } from 'lucide-react'
import { COPY, Locale, localizeMaterialName, localizeSurfaceLabel, localizeWavelengthLabel } from '../i18n'
import {
  ExploreOpticalElement,
  findSelectedExploreElement,
  listExploreElements
} from '../optics/exploreBuilder'
import { getGlassEntry, isGlassMedium } from '../optics/glasses'
import { formatExportPlateFooter } from '../optics/io'
import {
  auditLensGeometry,
  computeDraggedImageThickness,
  computePostScreenRayEnd,
  findHitOpticalSurface,
  surfaceSag
} from '../optics/raytracer'
import { OpticalPrescription, SystemAnalysis, WAVELENGTHS, WAVELENGTH_ORDER, getFieldColor } from '../optics/types'

export interface OpticalCanvasHandle {
  exportPng: () => string | null
  fitView: () => void
  zoomToFocus: () => void
}

interface OpticalCanvasProps {
  prescription: OpticalPrescription
  analysis: SystemAnalysis
  ghostAnalysis: SystemAnalysis | null
  showGhost: boolean
  onToggleGhost: () => void
  showPostScreenRays?: boolean
  onTogglePostScreenRays?: () => void
  onChangeImageDistance?: (nextThickness: number) => void
  onImageDragStart?: () => void
  selectedSurfaceIndex: number
  onSelectSurface: (index: number) => void
  onUserZoomFocus?: () => void
  imagePlaneLabel?: string
  theme: 'dark' | 'light'
  locale: Locale
  /** 'surface' (default, Engineering Workbench) or 'element' (Explore Mode whole-element highlight) */
  selectionMode?: 'surface' | 'element'
}

interface Camera {
  centerZ: number
  centerY: number
  pxPerMm: number
}

function getExploreElementKindLabel(kind: ExploreOpticalElement['kind'], isZh: boolean): string {
  switch (kind) {
    case 'convex':
      return isZh ? '凸透镜' : 'Convex'
    case 'concave':
      return isZh ? '凹透镜' : 'Concave'
    case 'flat':
      return isZh ? '平面镜片' : 'Flat Lens'
    case 'doublet':
      return isZh ? '双合镜' : 'Doublet'
    case 'mirror':
      return isZh ? '反光镜' : 'Mirror'
  }
}

function getBestFocusWorldZ(prescription: OpticalPrescription, analysis: SystemAnalysis): number | null {
  const lastSurfaceZ = analysis.surfaceZ[prescription.surfaces.length - 1]
  const bestThick = analysis.metrics.bestFocusThickness
  if (
    lastSurfaceZ !== undefined &&
    Number.isFinite(lastSurfaceZ) &&
    bestThick !== null &&
    Number.isFinite(bestThick)
  ) {
    return lastSurfaceZ + bestThick
  }
  return analysis.metrics.paraxialFocusZ
}

function computeFitCamera(
  prescription: OpticalPrescription,
  analysis: SystemAnalysis,
  width: number,
  height: number
): Camera {
  let minZ = Math.min(-22, analysis.metrics.imagePlaneZ - 14)
  let maxZ = Math.max(40, analysis.metrics.imagePlaneZ + 18)
  let maxY = Math.max(18, prescription.source.entrancePupilDiameter * 0.72)

  analysis.surfaceZ.forEach((z, idx) => {
    const s = prescription.surfaces[idx]
    minZ = Math.min(minZ, z - 24)
    maxZ = Math.max(maxZ, z + 14)
    maxY = Math.max(maxY, s.semiDiameter * 1.18)
  })

  for (const ray of analysis.rays2D) {
    for (const pt of ray.points) {
      if (Number.isFinite(pt.z) && Number.isFinite(pt.y) && Math.abs(pt.z) < 2000 && Math.abs(pt.y) < 1000) {
        minZ = Math.min(minZ, pt.z)
        maxZ = Math.max(maxZ, pt.z)
        maxY = Math.max(maxY, Math.abs(pt.y))
      }
    }
  }

  // Keep a defocused best-focus caret (e.g. Lab 1 or spherical aberration) inside the fit frame
  const focusZ = getBestFocusWorldZ(prescription, analysis)
  if (
    focusZ !== null &&
    Number.isFinite(focusZ) &&
    Math.abs(focusZ) < 1500 &&
    Math.abs(focusZ - analysis.metrics.imagePlaneZ) < 150
  ) {
    minZ = Math.min(minZ, focusZ - 14)
    maxZ = Math.max(maxZ, focusZ + 14)
  }

  const spanZ = Math.max(30, maxZ - minZ)
  const spanY = Math.max(24, maxY * 2.25)
  const padW = Math.max(120, width - 72)
  const padH = Math.max(120, height - 92)
  const pxPerMm = Math.min(padW / spanZ, padH / spanY)

  return {
    centerZ: (minZ + maxZ) / 2,
    centerY: 0,
    pxPerMm: Math.max(0.4, Math.min(60, pxPerMm))
  }
}

export const OpticalCanvas = React.forwardRef<OpticalCanvasHandle, OpticalCanvasProps>(function OpticalCanvas(
  {
    prescription,
    analysis,
    ghostAnalysis,
    showGhost,
    onToggleGhost,
    showPostScreenRays: showPostScreenRaysProp,
    onTogglePostScreenRays,
    onChangeImageDistance,
    onImageDragStart,
    selectedSurfaceIndex,
    onSelectSurface,
    onUserZoomFocus,
    imagePlaneLabel = 'IMG',
    theme,
    locale,
    selectionMode = 'surface'
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [size, setSize] = useState({ width: 800, height: 460 })
  const [camera, setCamera] = useState<Camera>({ centerZ: 45, centerY: 0, pxPerMm: 4.5 })
  const [userManipulated, setUserManipulated] = useState(false)
  const [cursorMm, setCursorMm] = useState<{ z: number; y: number } | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [hoveredSurfaceIndex, setHoveredSurfaceIndex] = useState<number | null>(null)
  const [isHoveringImgPlane, setIsHoveringImgPlane] = useState(false)
  const [isDraggingImgPlane, setIsDraggingImgPlane] = useState(false)
  const [snappedToFocus, setSnappedToFocus] = useState(false)
  const [rayColorPref, setRayColorPref] = useState<'auto' | 'field' | 'wavelength'>('auto')
  const [internalPostScreenRays, setInternalPostScreenRays] = useState(true)
  const showPostScreenRays = showPostScreenRaysProp ?? internalPostScreenRays
  const handleTogglePostScreenRays = () => {
    if (onTogglePostScreenRays) onTogglePostScreenRays()
    else setInternalPostScreenRays((v) => !v)
  }
  const dragStartRef = useRef<{ x: number; y: number; cam: Camera } | null>(null)
  const imgDragRef = useRef<{
    cam: Camera
    lastSurfaceZ: number
    currentThickness: number
    isMirrorSpace: boolean
    grabOffsetZ: number
  } | null>(null)

  const canDragImagePlane = Boolean(onChangeImageDistance) && prescription.surfaces.length > 0

  const imgHalfH = useMemo(() => {
    const imgZ = analysis.metrics.imagePlaneZ
    let maxImgHitY = Math.max(12, prescription.source.entrancePupilDiameter * 0.65)
    for (const ray of analysis.rays2D) {
      if (ray.status === 'ok' && ray.points.length > 0) {
        const last = ray.points[ray.points.length - 1]
        if (Math.abs(last.z - imgZ) < 1e-3 && Number.isFinite(last.y)) {
          maxImgHitY = Math.max(maxImgHitY, Math.abs(last.y) + 4)
        }
      }
    }
    return Math.min(240, maxImgHitY)
  }, [analysis.metrics.imagePlaneZ, analysis.rays2D, prescription.source.entrancePupilDiameter])

  const t = COPY[locale]
  const geomAudit = useMemo(() => auditLensGeometry(prescription.surfaces), [prescription.surfaces])
  const multiField = prescription.source.fieldAnglesDeg.length > 1
  const effectiveRayColorMode: 'field' | 'wavelength' =
    rayColorPref === 'auto' ? (multiField ? 'field' : 'wavelength') : rayColorPref

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (rect && rect.width > 10 && rect.height > 10) {
        setSize({ width: Math.floor(rect.width), height: Math.floor(rect.height) })
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const fitView = useCallback(() => {
    setCamera(computeFitCamera(prescription, analysis, size.width, size.height))
    setUserManipulated(false)
  }, [prescription, analysis, size.width, size.height])

  const zoomToFocus = useCallback(() => {
    const focusZ = analysis.metrics.imagePlaneZ
    const fitCam = computeFitCamera(prescription, analysis, size.width, size.height)
    setCamera({
      centerZ: focusZ,
      centerY: 0,
      pxPerMm: Math.min(280, Math.max(38, fitCam.pxPerMm * 14))
    })
    setUserManipulated(true)
    onUserZoomFocus?.()
  }, [prescription, analysis, size.width, size.height, onUserZoomFocus])

  useEffect(() => {
    if (!userManipulated) {
      setCamera(computeFitCamera(prescription, analysis, size.width, size.height))
    }
  }, [prescription.id, prescription.surfaces.length, size.width, size.height, userManipulated, analysis, prescription])

  useEffect(() => {
    setUserManipulated(false)
  }, [prescription.id])

  // Clear stale image-plane hover highlight whenever the image plane moves (e.g. after Auto-Focus or drag)
  useEffect(() => {
    if (!isDraggingImgPlane) setIsHoveringImgPlane(false)
  }, [analysis.metrics.imagePlaneZ, isDraggingImgPlane])

  useImperativeHandle(
    ref,
    () => ({
      exportPng: () => {
        const canvas = canvasRef.current
        if (!canvas) return null
        const fallback = () => canvas.toDataURL('image/png')
        const dpr = size.width > 0 ? canvas.width / size.width : 1
        const footerDeviceH = Math.round(56 * dpr)
        const out = document.createElement('canvas')
        out.width = canvas.width
        out.height = canvas.height + footerDeviceH
        const ctx = out.getContext('2d')
        if (!ctx) return fallback()

        ctx.drawImage(canvas, 0, 0)

        const isDark = theme === 'dark'
        const palette = isDark
          ? {
              footer: '#151E29',
              border: '#2A3646',
              primary: '#EEF2F6',
              secondary: '#9FB0C3',
              badgeBg: '#243447',
              badgeText: '#EEF2F6'
            }
          : {
              footer: '#ECE6DA',
              border: '#C8C0AE',
              primary: '#182230',
              secondary: '#4A5568',
              badgeBg: '#15293E',
              badgeText: '#F5F2EB'
            }
        const mode = selectionMode === 'element' ? 'explore' : 'workbench'
        const plate = formatExportPlateFooter(prescription, analysis.metrics, locale, mode)

        const widthCss = out.width / dpr
        const canvasCssH = canvas.height / dpr
        const footerCssH = (out.height - canvas.height) / dpr
        const padX = Math.max(8, Math.min(14, widthCss * 0.04))
        const availableW = Math.max(0, widthCss - padX * 2)
        const titleFont = '600 13px "Spectral", Georgia, "Times New Roman", serif'
        const badgeFont = '700 9.5px "JetBrains Mono", ui-monospace, monospace'
        const brandFont = '500 9.5px "JetBrains Mono", ui-monospace, monospace'
        const metricsFont = '500 10.5px "JetBrains Mono", ui-monospace, monospace'

        const fitText = (text: string, maxWidth: number): string => {
          if (maxWidth <= 0) return ''
          if (ctx.measureText(text).width <= maxWidth) return text
          const ellipsis = '…'
          let lo = 0
          let hi = text.length
          while (lo < hi) {
            const mid = Math.ceil((lo + hi) / 2)
            if (ctx.measureText(text.slice(0, mid) + ellipsis).width <= maxWidth) lo = mid
            else hi = mid - 1
          }
          return lo > 0 ? `${text.slice(0, lo)}${ellipsis}` : ''
        }

        ctx.save()
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.fillStyle = palette.footer
        ctx.fillRect(0, canvasCssH, widthCss, footerCssH)

        ctx.strokeStyle = palette.border
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(0, canvasCssH + 0.5)
        ctx.lineTo(widthCss, canvasCssH + 0.5)
        ctx.stroke()

        const row1Baseline = canvasCssH + 21
        const row2Baseline = canvasCssH + 42
        ctx.textBaseline = 'alphabetic'
        ctx.textAlign = 'left'

        ctx.font = badgeFont
        const badgeTextW = ctx.measureText(plate.modeBadge).width
        const badgeW = badgeTextW + 12
        const badgeH = 17
        const badgeGap = 8

        ctx.font = brandFont
        const brandW = ctx.measureText(plate.brandLine).width
        let rightReserve = brandW + 14 <= availableW ? brandW + 14 : 0

        ctx.font = titleFont
        let titleMaxW = availableW - rightReserve - badgeW - badgeGap
        if (titleMaxW < 48 && rightReserve > 0) {
          rightReserve = 0
          titleMaxW = availableW - badgeW - badgeGap
        }
        const showBadge = titleMaxW >= 24
        if (!showBadge) {
          titleMaxW = availableW - rightReserve
        }
        const titleText = fitText(plate.titleLine, Math.max(0, titleMaxW))
        const titleW = ctx.measureText(titleText).width
        ctx.fillStyle = palette.primary
        ctx.fillText(titleText, padX, row1Baseline)

        if (showBadge) {
          const badgeX = Math.min(padX + titleW + badgeGap, widthCss - padX - rightReserve - badgeW)
          const badgeY = row1Baseline - 14
          if (badgeX >= padX) {
            ctx.fillStyle = palette.badgeBg
            ctx.beginPath()
            if (typeof ctx.roundRect === 'function') {
              ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 3)
            } else {
              ctx.rect(badgeX, badgeY, badgeW, badgeH)
            }
            ctx.fill()
            ctx.font = badgeFont
            ctx.fillStyle = palette.badgeText
            ctx.fillText(plate.modeBadge, badgeX + 6, row1Baseline - 1.5)
          }
        }

        if (rightReserve > 0) {
          ctx.font = brandFont
          ctx.fillStyle = palette.secondary
          ctx.textAlign = 'right'
          ctx.fillText(plate.brandLine, widthCss - padX, row1Baseline)
          ctx.textAlign = 'left'
        }

        ctx.font = metricsFont
        ctx.fillStyle = palette.secondary
        ctx.fillText(fitText(plate.metricsLine, availableW), padX, row2Baseline)
        ctx.restore()

        return out.toDataURL('image/png')
      },
      fitView,
      zoomToFocus
    }),
    [fitView, zoomToFocus, prescription, analysis.metrics, theme, locale, selectionMode, size.width]
  )

  const worldToScreen = useCallback(
    (z: number, y: number) => ({
      sx: size.width / 2 + (z - camera.centerZ) * camera.pxPerMm,
      sy: size.height / 2 - (y - camera.centerY) * camera.pxPerMm
    }),
    [size.width, size.height, camera]
  )

  const screenToWorld = useCallback(
    (sx: number, sy: number) => ({
      z: camera.centerZ + (sx - size.width / 2) / camera.pxPerMm,
      y: camera.centerY - (sy - size.height / 2) / camera.pxPerMm
    }),
    [size.width, size.height, camera]
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.max(1, Math.floor(size.width * dpr))
    canvas.height = Math.max(1, Math.floor(size.height * dpr))
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const isDark = theme === 'dark'
    const exploreElements = selectionMode === 'element' ? listExploreElements(prescription.surfaces) : []
    const selectedExploreElement =
      selectionMode === 'element'
        ? findSelectedExploreElement(exploreElements, selectedSurfaceIndex)
        : null
    const hoveredExploreElement =
      selectionMode === 'element' && hoveredSurfaceIndex !== null
        ? exploreElements.find(
            (el) =>
              hoveredSurfaceIndex >= el.startSurfaceIndex &&
              hoveredSurfaceIndex <= el.endSurfaceIndex
          ) ?? null
        : null

    // 1. Archival Vellum or Warm Anodized Ground
    ctx.fillStyle = isDark ? '#141412' : '#F5F2EB'
    ctx.fillRect(0, 0, size.width, size.height)

    // 2. Precision Millimeter Drafting Grid
    const targetMajorPx = 76
    const rawStep = targetMajorPx / camera.pxPerMm
    const niceSteps = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100]
    const majorStep = niceSteps.find((s) => s >= rawStep) ?? 100
    const minorStep = majorStep / 5

    const leftZ = screenToWorld(0, 0).z
    const rightZ = screenToWorld(size.width, 0).z
    const topY = screenToWorld(0, 0).y
    const botY = screenToWorld(0, size.height).y

    ctx.strokeStyle = isDark ? 'rgba(130, 125, 114, 0.12)' : 'rgba(135, 124, 104, 0.16)'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let z = Math.floor(leftZ / minorStep) * minorStep; z <= rightZ; z += minorStep) {
      const sx = Math.round(worldToScreen(z, 0).sx) + 0.5
      ctx.moveTo(sx, 0)
      ctx.lineTo(sx, size.height)
    }
    for (let y = Math.floor(botY / minorStep) * minorStep; y <= topY; y += minorStep) {
      const sy = Math.round(worldToScreen(0, y).sy) + 0.5
      ctx.moveTo(0, sy)
      ctx.lineTo(size.width, sy)
    }
    ctx.stroke()

    ctx.strokeStyle = isDark ? 'rgba(165, 159, 146, 0.22)' : 'rgba(122, 112, 92, 0.30)'
    ctx.beginPath()
    for (let z = Math.floor(leftZ / majorStep) * majorStep; z <= rightZ; z += majorStep) {
      const sx = Math.round(worldToScreen(z, 0).sx) + 0.5
      ctx.moveTo(sx, 0)
      ctx.lineTo(sx, size.height)
    }
    for (let y = Math.floor(botY / majorStep) * majorStep; y <= topY; y += majorStep) {
      const sy = Math.round(worldToScreen(0, y).sy) + 0.5
      ctx.moveTo(0, sy)
      ctx.lineTo(size.width, sy)
    }
    ctx.stroke()

    // 3. Optical Axis (ISO chain line: long-short-long dash)
    const axisY = Math.round(worldToScreen(0, 0).sy) + 0.5
    ctx.save()
    ctx.strokeStyle = isDark ? 'rgba(210, 204, 190, 0.34)' : 'rgba(21, 41, 62, 0.32)'
    ctx.setLineDash([12, 4, 2, 4])
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, axisY)
    ctx.lineTo(size.width, axisY)
    ctx.stroke()
    ctx.restore()

    const sampleSurface = (idx: number, yMax: number, steps = 48): Array<{ z: number; y: number }> => {
      const s = prescription.surfaces[idx]
      const zV = analysis.surfaceZ[idx]
      const pts: Array<{ z: number; y: number }> = []
      for (let k = 0; k <= steps; k++) {
        const y = -yMax + (2 * yMax * k) / steps
        const sag = surfaceSag(s.radius, s.conic, Math.abs(y))
        if (sag !== null) {
          pts.push({ z: zV + sag, y })
        }
      }
      return pts
    }

    // Unified outer closed outline for an Explore element: singlet or cemented doublet/triplet.
    // Traces the first surface forward and the last surface backward, closing both rims.
    const buildExploreElementPath = (el: ExploreOpticalElement): Path2D | null => {
      if (el.kind === 'mirror') {
        const s = prescription.surfaces[el.startSurfaceIndex]
        if (!s) return null
        const pts = sampleSurface(el.startSurfaceIndex, s.semiDiameter)
        if (pts.length < 2) return null
        const path = new Path2D()
        pts.forEach((pt, idxPt) => {
          const sp = worldToScreen(pt.z, pt.y)
          if (idxPt === 0) path.moveTo(sp.sx, sp.sy)
          else path.lineTo(sp.sx, sp.sy)
        })
        return path
      }
      const startS = prescription.surfaces[el.startSurfaceIndex]
      const endS = prescription.surfaces[el.endSurfaceIndex]
      if (!startS || !endS) return null
      const rimY = Math.max(startS.semiDiameter, endS.semiDiameter)
      const frontPts = sampleSurface(el.startSurfaceIndex, Math.min(rimY, startS.semiDiameter))
      const backPts = sampleSurface(el.endSurfaceIndex, Math.min(rimY, endS.semiDiameter))
      if (frontPts.length < 2 || backPts.length < 2) return null
      const path = new Path2D()
      const p0 = worldToScreen(frontPts[0].z, frontPts[0].y)
      path.moveTo(p0.sx, p0.sy)
      for (let k = 1; k < frontPts.length; k++) {
        const p = worldToScreen(frontPts[k].z, frontPts[k].y)
        path.lineTo(p.sx, p.sy)
      }
      for (let k = backPts.length - 1; k >= 0; k--) {
        const p = worldToScreen(backPts[k].z, backPts[k].y)
        path.lineTo(p.sx, p.sy)
      }
      path.closePath()
      return path
    }

    const getExploreElementTopRim = (el: ExploreOpticalElement): { sx: number; sy: number } | null => {
      if (el.kind === 'mirror') {
        const s = prescription.surfaces[el.startSurfaceIndex]
        if (!s) return null
        const pts = sampleSurface(el.startSurfaceIndex, s.semiDiameter)
        if (pts.length === 0) return null
        const topPt = pts[pts.length - 1]
        return worldToScreen(topPt.z, topPt.y)
      }
      const startS = prescription.surfaces[el.startSurfaceIndex]
      const endS = prescription.surfaces[el.endSurfaceIndex]
      if (!startS || !endS) return null
      const rimY = Math.max(startS.semiDiameter, endS.semiDiameter)
      const frontPts = sampleSurface(el.startSurfaceIndex, Math.min(rimY, startS.semiDiameter))
      const backPts = sampleSurface(el.endSurfaceIndex, Math.min(rimY, endS.semiDiameter))
      if (frontPts.length === 0 || backPts.length === 0) return null
      const topFront = worldToScreen(frontPts[frontPts.length - 1].z, frontPts[frontPts.length - 1].y)
      const topBack = worldToScreen(backPts[backPts.length - 1].z, backPts[backPts.length - 1].y)
      return { sx: (topFront.sx + topBack.sx) / 2, sy: Math.min(topFront.sy, topBack.sy) }
    }

    // 4. Draw Glass Lens Elements with ISO 10110 optical blueprint diagonal cross-hatching
    let glassElementCounter = 0
    for (let i = 0; i < prescription.surfaces.length; i++) {
      const s = prescription.surfaces[i]
      if (isGlassMedium(s.material) && i + 1 < prescription.surfaces.length) {
        const next = prescription.surfaces[i + 1]
        const glass = getGlassEntry(s.material)
        const rimY = Math.max(s.semiDiameter, next.semiDiameter)
        const frontPts = sampleSurface(i, Math.min(rimY, s.semiDiameter))
        const backPts = sampleSurface(i + 1, Math.min(rimY, next.semiDiameter))

        if (frontPts.length >= 2 && backPts.length >= 2) {
          const isFlint = glass.category === 'flint'
          const isEd = glass.category === 'ed'
          const hatchDir = glassElementCounter % 2 === 0 ? 1 : -1
          glassElementCounter++

          ctx.save()
          const lensPath = new Path2D()
          const p0 = worldToScreen(frontPts[0].z, frontPts[0].y)
          lensPath.moveTo(p0.sx, p0.sy)
          for (let k = 1; k < frontPts.length; k++) {
            const p = worldToScreen(frontPts[k].z, frontPts[k].y)
            lensPath.lineTo(p.sx, p.sy)
          }
          for (let k = backPts.length - 1; k >= 0; k--) {
            const p = worldToScreen(backPts[k].z, backPts[k].y)
            lensPath.lineTo(p.sx, p.sy)
          }
          lensPath.closePath()

          // Archival translucent wash
          if (isDark) {
            ctx.fillStyle = isFlint
              ? 'rgba(226, 160, 40, 0.14)'
              : isEd
                ? 'rgba(78, 168, 125, 0.14)'
                : 'rgba(130, 178, 224, 0.13)'
          } else {
            ctx.fillStyle = isFlint
              ? 'rgba(184, 122, 20, 0.11)'
              : isEd
                ? 'rgba(30, 107, 75, 0.11)'
                : 'rgba(21, 69, 118, 0.09)'
          }
          ctx.fill(lensPath)

          // ISO 10110 clipped fine 45° glass section hatching strictly inside lensPath
          ctx.save()
          ctx.clip(lensPath)
          const minSx = Math.min(
            ...frontPts.map((pt) => worldToScreen(pt.z, pt.y).sx),
            ...backPts.map((pt) => worldToScreen(pt.z, pt.y).sx)
          )
          const maxSx = Math.max(
            ...frontPts.map((pt) => worldToScreen(pt.z, pt.y).sx),
            ...backPts.map((pt) => worldToScreen(pt.z, pt.y).sx)
          )
          const topSy = worldToScreen(0, rimY).sy - 10
          const botSy = worldToScreen(0, -rimY).sy + 10
          const spanH = botSy - topSy

          ctx.strokeStyle = isDark
            ? isFlint
              ? 'rgba(226, 160, 40, 0.16)'
              : 'rgba(180, 200, 220, 0.13)'
            : isFlint
              ? 'rgba(148, 86, 18, 0.22)'
              : isEd
                ? 'rgba(30, 107, 75, 0.22)'
                : 'rgba(21, 41, 62, 0.18)'
          ctx.lineWidth = 0.85
          ctx.beginPath()
          const spacing = 7
          for (let x = minSx - spanH; x <= maxSx + spanH; x += spacing) {
            ctx.moveTo(x, topSy)
            ctx.lineTo(x + hatchDir * spanH, botSy)
          }
          ctx.stroke()
          ctx.restore()

          // Crisp drafted glass outline (strokes lensPath cleanly!)
          ctx.strokeStyle = isDark
            ? isFlint
              ? '#D99B38'
              : isEd
                ? '#68BA92'
                : '#8BB8E0'
            : isFlint
              ? '#8C5214'
              : isEd
                ? '#1E6B4B'
                : '#15293E'
          ctx.lineWidth = 1.5
          ctx.stroke(lensPath)

          // Glass name plate label (staggered if cemented)
          const topFront = frontPts[frontPts.length - 1]
          const topBack = backPts[backPts.length - 1]
          const prevIsGlass = i > 0 && isGlassMedium(prescription.surfaces[i - 1].material)
          const nextIsGlass = i + 1 < prescription.surfaces.length && isGlassMedium(prescription.surfaces[i + 1].material)
          const midTop = worldToScreen((topFront.z + topBack.z) / 2, Math.max(topFront.y, topBack.y))
          const labelX = prevIsGlass ? midTop.sx + 22 : nextIsGlass ? midTop.sx - 22 : midTop.sx
          const hasTopStop = Boolean(s.isStop || next.isStop)
          const baseOffset = prevIsGlass ? (hasTopStop ? 28 : 22) : hasTopStop ? 21 : 10
          const labelY = Math.max(54, midTop.sy - baseOffset)
          ctx.fillStyle = isDark ? '#B4AFA3' : '#2C3540'
          ctx.font = '600 10px "JetBrains Mono", monospace'
          ctx.textAlign = 'center'
          const label =
            s.material === 'CUSTOM'
              ? `n=${(s.customNd ?? 1.52).toFixed(2)}`
              : localizeMaterialName(s.material, locale)
          // Canvas-matched halo keeps grid lines and ray curves from cutting through the label
          ctx.strokeStyle = isDark ? 'rgba(20, 20, 18, 0.88)' : 'rgba(245, 242, 235, 0.92)'
          ctx.lineWidth = 3
          ctx.lineJoin = 'round'
          ctx.strokeText(label, labelX, labelY)
          ctx.fillText(label, labelX, labelY)
          ctx.restore()
        }
      }

      // Draw Mirror surface with classic optical back-hatching
      if (s.material === 'MIRROR') {
        const pts = sampleSurface(i, s.semiDiameter)
        if (pts.length >= 2) {
          ctx.save()
          ctx.beginPath()
          pts.forEach((pt, idxPt) => {
            const sp = worldToScreen(pt.z, pt.y)
            if (idxPt === 0) ctx.moveTo(sp.sx, sp.sy)
            else ctx.lineTo(sp.sx, sp.sy)
          })
          ctx.strokeStyle = isDark ? '#EFECE4' : '#15293E'
          ctx.lineWidth = 2.8
          ctx.stroke()

          ctx.strokeStyle = isDark ? 'rgba(180, 175, 163, 0.55)' : 'rgba(21, 41, 62, 0.55)'
          ctx.lineWidth = 1.1
          for (let k = 2; k < pts.length - 1; k += 4) {
            const sp = worldToScreen(pts[k].z, pts[k].y)
            ctx.beginPath()
            ctx.moveTo(sp.sx, sp.sy)
            ctx.lineTo(sp.sx + 7, sp.sy - 5)
            ctx.stroke()
          }

          // Mirror nameplate above top rim
          const topMirrorPt = pts[pts.length - 1]
          const topMirrorSp = worldToScreen(topMirrorPt.z, topMirrorPt.y)
          ctx.fillStyle = isDark ? '#B4AFA3' : '#2C3540'
          ctx.font = '600 10px "JetBrains Mono", monospace'
          ctx.textAlign = 'center'
          const mirrorLabel = localizeSurfaceLabel(s.label, locale) || localizeMaterialName('MIRROR', locale)
          ctx.fillText(mirrorLabel, topMirrorSp.sx, Math.max(58, topMirrorSp.sy - (s.isStop ? 20 : 10)))
          ctx.restore()
        }
      }
    }

    // 5. Highlight Selected Surface (Workbench) or Whole Element (Explore) & Aperture Stop Blades
    const elementHighlightColor = isDark ? '#F080C0' : '#8B1E6B'
    const elementFillColor = isDark ? 'rgba(240, 128, 192, 0.08)' : 'rgba(139, 30, 107, 0.06)'
    const elementHaloColor = isDark ? 'rgba(20, 20, 18, 0.72)' : 'rgba(245, 242, 235, 0.85)'
    if (selectionMode === 'element') {
      if (selectedExploreElement) {
        const selectedPath = buildExploreElementPath(selectedExploreElement)
        if (selectedPath) {
          ctx.save()
          if (selectedExploreElement.kind === 'mirror') {
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
            ctx.strokeStyle = elementHaloColor
            ctx.lineWidth = 4.5
            ctx.stroke(selectedPath)
            ctx.strokeStyle = elementHighlightColor
            ctx.lineWidth = 2.2
            ctx.stroke(selectedPath)
          } else {
            ctx.fillStyle = elementFillColor
            ctx.fill(selectedPath)
            ctx.lineJoin = 'round'
            ctx.strokeStyle = elementHighlightColor
            ctx.lineWidth = 1.9
            ctx.stroke(selectedPath)
          }
          ctx.restore()
        }
      }

      if (
        hoveredExploreElement &&
        hoveredExploreElement.elementIndex !== selectedExploreElement?.elementIndex
      ) {
        const hoverPath = buildExploreElementPath(hoveredExploreElement)
        if (hoverPath) {
          ctx.save()
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'
          ctx.setLineDash([4, 2.5])
          ctx.strokeStyle = isDark ? 'rgba(240, 128, 192, 0.92)' : 'rgba(139, 30, 107, 0.88)'
          ctx.lineWidth = 1.4
          ctx.stroke(hoverPath)
          ctx.restore()
        }
      }
    }

    prescription.surfaces.forEach((s, idx) => {
      const pts = sampleSurface(idx, s.semiDiameter)
      if (selectionMode === 'surface' && idx === selectedSurfaceIndex && pts.length >= 2) {
        ctx.save()
        ctx.beginPath()
        pts.forEach((pt, pIdx) => {
          const sp = worldToScreen(pt.z, pt.y)
          if (pIdx === 0) ctx.moveTo(sp.sx, sp.sy)
          else ctx.lineTo(sp.sx, sp.sy)
        })
        // Crisp canvas-backed halo keeps selected surface distinct even across dense overlapping rays
        ctx.strokeStyle = isDark ? 'rgba(20, 20, 18, 0.78)' : 'rgba(245, 242, 235, 0.85)'
        ctx.lineWidth = 5.2
        ctx.stroke()
        ctx.strokeStyle = isDark ? '#F080C0' : '#8B1E6B'
        ctx.lineWidth = 2.6
        ctx.stroke()
        ctx.restore()
      }

      if (
        selectionMode === 'surface' &&
        idx === hoveredSurfaceIndex &&
        idx !== selectedSurfaceIndex &&
        pts.length >= 2
      ) {
        ctx.save()
        ctx.beginPath()
        pts.forEach((pt, pIdx) => {
          const sp = worldToScreen(pt.z, pt.y)
          if (pIdx === 0) ctx.moveTo(sp.sx, sp.sy)
          else ctx.lineTo(sp.sx, sp.sy)
        })
        ctx.strokeStyle = isDark ? 'rgba(20, 20, 18, 0.65)' : 'rgba(245, 242, 235, 0.75)'
        ctx.lineWidth = 4.2
        ctx.stroke()
        ctx.setLineDash([4, 2.5])
        ctx.strokeStyle = isDark ? 'rgba(240, 128, 192, 0.9)' : 'rgba(139, 30, 107, 0.85)'
        ctx.lineWidth = 1.6
        ctx.stroke()
        ctx.restore()
      }

      if (selectionMode === 'surface' && idx === hoveredSurfaceIndex && pts.length >= 2) {
        const topPt = pts[pts.length - 1]
        const topSp = worldToScreen(topPt.z, topPt.y)
        const surfaceLabel = localizeSurfaceLabel(s.label, locale)
        const radiusText = s.radius === null ? '∞' : s.radius.toFixed(1)
        const badgeText = `#${idx + 1} ${surfaceLabel} · R ${radiusText}`
        ctx.save()
        ctx.font = '600 9.5px "JetBrains Mono", monospace'
        const bw = ctx.measureText(badgeText).width + 12
        const bh = 18
        const bx = Math.max(8, Math.min(size.width - bw - 8, topSp.sx - bw / 2))
        const by = Math.max(44, Math.min(size.height - bh - 8, topSp.sy - bh - 8))
        ctx.fillStyle = isDark ? 'rgba(20, 20, 18, 0.94)' : 'rgba(250, 248, 243, 0.96)'
        ctx.strokeStyle = isDark ? '#F080C0' : '#8B1E6B'
        ctx.lineWidth = 1
        ctx.fillRect(bx, by, bw, bh)
        ctx.strokeRect(bx, by, bw, bh)
        ctx.fillStyle = isDark ? '#EFECE4' : '#171A1C'
        ctx.textAlign = 'left'
        ctx.fillText(badgeText, bx + 6, by + 12.5)
        ctx.restore()
      }

      if (s.isStop) {
        const zV = analysis.surfaceZ[idx]
        const sagEdge = surfaceSag(s.radius, s.conic, s.semiDiameter) ?? 0
        const top = worldToScreen(zV + sagEdge, s.semiDiameter)
        const bot = worldToScreen(zV + sagEdge, -s.semiDiameter)
        ctx.save()
        ctx.strokeStyle = isDark ? '#B4AFA3' : '#15293E'
        ctx.lineWidth = 1.8
        ctx.beginPath()
        ctx.moveTo(top.sx, top.sy - 14)
        ctx.lineTo(top.sx, top.sy)
        ctx.moveTo(top.sx - 4, top.sy)
        ctx.lineTo(top.sx + 4, top.sy)
        ctx.moveTo(bot.sx, bot.sy)
        ctx.lineTo(bot.sx, bot.sy + 14)
        ctx.moveTo(bot.sx - 4, bot.sy)
        ctx.lineTo(bot.sx + 4, bot.sy)
        ctx.stroke()

        ctx.fillStyle = isDark ? '#B4AFA3' : '#15293E'
        ctx.font = '600 9px "JetBrains Mono", monospace'
        ctx.textAlign = 'center'
        ctx.fillText(locale === 'zh' ? '光阑' : 'STOP', bot.sx, bot.sy + 24)
        ctx.restore()
      }
    })

    // 6. Image Plane Sensor Line (auto-expands to cover all off-axis field image heights & supports live drag-to-focus!) + Paraxial Focus Caret
    const imgZ = analysis.metrics.imagePlaneZ
    const imgTop = worldToScreen(imgZ, imgHalfH)
    const imgBot = worldToScreen(imgZ, -imgHalfH)
    const imgLabelY = Math.max(58, imgTop.sy - 8)
    const imgInteractive = isHoveringImgPlane || isDraggingImgPlane
    const imgAccent =
      isDraggingImgPlane && snappedToFocus
        ? isDark
          ? '#4EA87D'
          : '#1E6B4B'
        : isDark
          ? '#E2A028'
          : '#C2412D'

    ctx.save()
    if (imgInteractive) {
      ctx.strokeStyle =
        isDraggingImgPlane && snappedToFocus
          ? isDark
            ? 'rgba(78, 168, 125, 0.28)'
            : 'rgba(30, 107, 75, 0.22)'
          : isDark
            ? 'rgba(226, 160, 40, 0.25)'
            : 'rgba(194, 65, 45, 0.2)'
      ctx.lineWidth = 7
      ctx.beginPath()
      ctx.moveTo(imgTop.sx, imgTop.sy)
      ctx.lineTo(imgBot.sx, imgBot.sy)
      ctx.stroke()
    }

    ctx.strokeStyle = imgInteractive ? imgAccent : isDark ? '#EFECE4' : '#171A1C'
    ctx.lineWidth = imgInteractive ? 2.4 : 1.8
    ctx.beginPath()
    ctx.moveTo(imgTop.sx, imgTop.sy)
    ctx.lineTo(imgBot.sx, imgBot.sy)
    ctx.stroke()

    ctx.font = '600 10px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    const labelDisplay = canDragImagePlane ? `◂ ${imagePlaneLabel} ▸` : imagePlaneLabel
    const labelW = ctx.measureText(labelDisplay).width + 10
    const labelH = 15
    const pillX = imgTop.sx - labelW / 2
    const pillY = imgLabelY - 11

    if (canDragImagePlane) {
      ctx.fillStyle = imgInteractive
        ? imgAccent
        : isDark
          ? 'rgba(31, 30, 27, 0.92)'
          : 'rgba(250, 248, 243, 0.94)'
      ctx.strokeStyle = imgInteractive ? imgAccent : isDark ? '#47443C' : '#B4AB98'
      ctx.lineWidth = 1
      ctx.fillRect(pillX, pillY, labelW, labelH)
      ctx.strokeRect(pillX, pillY, labelW, labelH)
      ctx.fillStyle = imgInteractive
        ? isDark && !(isDraggingImgPlane && snappedToFocus)
          ? '#141412'
          : '#FFFFFF'
        : isDark
          ? '#EFECE4'
          : '#171A1C'
      ctx.fillText(labelDisplay, imgTop.sx, imgLabelY)
    } else {
      ctx.fillStyle = isDark ? '#B4AFA3' : '#171A1C'
      ctx.fillText(imagePlaneLabel, imgTop.sx, imgLabelY)
    }

    // Live Vernier Readout Pill while actively dragging the screen
    if (isDraggingImgPlane && prescription.surfaces.length > 0) {
      const lastThickness = prescription.surfaces[prescription.surfaces.length - 1].thickness
      const rms = analysis.metrics.rmsSpotUm
      const rmsText = rms < 1000 ? `${rms.toFixed(1)} µm` : `${(rms / 1000).toFixed(2)} mm`
      const badgeText = snappedToFocus
        ? locale === 'zh'
          ? `✓ 最佳焦点 · ${lastThickness.toFixed(2)} mm · ${rmsText}`
          : `✓ Best Focus · ${lastThickness.toFixed(2)} mm · ${rmsText}`
        : locale === 'zh'
          ? `像距 ${lastThickness.toFixed(1)} mm · 光斑 ${rmsText}`
          : `d = ${lastThickness.toFixed(1)} mm · RMS ${rmsText}`
      ctx.font = '600 10.5px "JetBrains Mono", monospace'
      const bw = ctx.measureText(badgeText).width + 14
      const bh = 20
      const preferRight = imgTop.sx + 10 + bw < size.width - 12
      const bx = preferRight ? imgTop.sx + 10 : Math.max(12, imgTop.sx - 10 - bw)
      const by = Math.max(56, Math.min(size.height - 40, imgBot.sy - bh))
      ctx.fillStyle = isDark ? 'rgba(20, 20, 18, 0.94)' : 'rgba(250, 248, 243, 0.96)'
      ctx.strokeStyle = imgAccent
      ctx.lineWidth = 1.2
      ctx.fillRect(bx, by, bw, bh)
      ctx.strokeRect(bx, by, bw, bh)
      ctx.fillStyle = snappedToFocus ? imgAccent : isDark ? '#EFECE4' : '#171A1C'
      ctx.textAlign = 'left'
      ctx.fillText(badgeText, bx + 7, by + 13.5)
    }
    ctx.restore()

    // 7. Ghost Baseline Rays (Before/After Snapshot Overlay)
    if (showGhost && ghostAnalysis) {
      ctx.save()
      ctx.strokeStyle = isDark ? 'rgba(215, 208, 194, 0.48)' : 'rgba(21, 41, 62, 0.36)'
      ctx.setLineDash([5, 4])
      ctx.lineWidth = 1.3
      for (const ray of ghostAnalysis.rays2D) {
        if (ray.points.length < 2) continue
        ctx.beginPath()
        ray.points.forEach((pt, idx) => {
          const sp = worldToScreen(pt.z, pt.y)
          if (idx === 0) ctx.moveTo(sp.sx, sp.sy)
          else ctx.lineTo(sp.sx, sp.sy)
        })
        ctx.stroke()
      }
      ctx.restore()
    }

    // 8. Live Exact Rays (Zemax-style Color by Field when multi-field, or Color by Fraunhofer F / d / C Wavelength)
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const activeWls = prescription.source.activeWavelengths.length > 0 ? prescription.source.activeWavelengths : ['d']
    const primaryWl = activeWls.includes('d') ? 'd' : activeWls[0]
    const multiWavelength = activeWls.length > 1
    const colorByField = effectiveRayColorMode === 'field'

    for (const ray of analysis.rays2D) {
      if (ray.points.length < 2) continue
      // When coloring by field, render one clean primary-wavelength fan per field to avoid 3x tangled overdraw!
      if (colorByField && multiWavelength && ray.wavelength !== primaryWl) continue

      const spec = WAVELENGTHS[ray.wavelength]
      const baseColor = colorByField
        ? getFieldColor(ray.fieldIndex, isDark)
        : isDark
          ? spec.color
          : spec.lightModeColor
      const isOffAxis = ray.fieldIndex > 0

      // Subtle ±0.85px chromatic screen offset in BOTH light and dark modes keeps overlapping F/d/C inks legible
      const screenYOffset =
        !colorByField && multiWavelength
          ? ray.wavelength === 'F'
            ? -0.85
            : ray.wavelength === 'C'
              ? 0.85
              : 0
          : 0

      const baseAlpha =
        ray.status === 'ok'
          ? colorByField
            ? isDark
              ? 0.88
              : 0.84
            : isOffAxis
              ? multiWavelength
                ? isDark
                  ? 0.58
                  : 0.52
                : 0.72
              : multiWavelength
                ? isDark
                  ? 0.8
                  : 0.74
                : 0.92
          : 0.35
      const baseWidth =
        !colorByField && multiWavelength
          ? Math.abs(ray.pupilY) < 0.05
            ? 1.55
            : isDark
              ? 1.15
              : 1.1
          : Math.abs(ray.pupilY) < 0.05
            ? 1.85
            : 1.32

      ctx.strokeStyle = baseColor
      ctx.globalAlpha = baseAlpha
      ctx.lineWidth = baseWidth
      // Keep rays solid in Color-by-Field mode (colors already distinguish fields cleanly like Zemax 2D Layout)
      if (!colorByField) {
        if (ray.fieldIndex === 1) ctx.setLineDash([7, 3])
        else if (ray.fieldIndex >= 2) ctx.setLineDash([3, 3])
        else ctx.setLineDash([])
      } else {
        ctx.setLineDash([])
      }

      ctx.beginPath()
      ray.points.forEach((pt, idx) => {
        const sp = worldToScreen(pt.z, pt.y)
        if (idx === 0) ctx.moveTo(sp.sx, sp.sy + screenYOffset)
        else ctx.lineTo(sp.sx, sp.sy + screenYOffset)
      })
      ctx.stroke()

      // Dashed ray extension behind the image plane / screen along final propagation direction
      if (showPostScreenRays && ray.status === 'ok') {
        const last = ray.points[ray.points.length - 1]
        if (last.surfaceIndex === prescription.surfaces.length) {
          const endWorld = computePostScreenRayEnd(last.z, last.y, ray.finalDir.z, ray.finalDir.y, {
            leftZ,
            rightZ,
            topY,
            botY,
            padMm: 20 / camera.pxPerMm
          })
          if (endWorld) {
            const startSp = worldToScreen(last.z, last.y)
            const endSp = worldToScreen(endWorld.z, endWorld.y)
            ctx.save()
            ctx.strokeStyle = baseColor
            ctx.globalAlpha = baseAlpha * 0.45
            ctx.lineWidth = Math.max(0.9, baseWidth * 0.82)
            ctx.setLineDash([5, 4])
            ctx.beginPath()
            ctx.moveTo(startSp.sx, startSp.sy + screenYOffset)
            ctx.lineTo(endSp.sx, endSp.sy + screenYOffset)
            ctx.stroke()
            ctx.restore()
          }
        }
      }

      if (ray.status === 'tir' || ray.status === 'vignetted') {
        const last = ray.points[ray.points.length - 1]
        const sp = worldToScreen(last.z, last.y)
        ctx.save()
        ctx.globalCompositeOperation = 'source-over'
        ctx.globalAlpha = 0.95
        ctx.fillStyle = isDark ? '#E06149' : '#C2412D'
        ctx.beginPath()
        ctx.arc(sp.sx, sp.sy, 2.8, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    }
    ctx.restore()

    // 8b. Incoming Field Angle Callout Labels matched to each field's color (with backing pill so beams never obscure text)
    const fields = prescription.source.fieldAnglesDeg
    if (fields.length > 1 || (fields.length === 1 && Math.abs(fields[0]) > 0.01)) {
      ctx.save()
      ctx.font = '700 10px "JetBrains Mono", monospace'
      ctx.textAlign = 'right'
      fields.forEach((deg, fi) => {
        const chiefRay = analysis.rays2D.find(
          (r) => r.fieldIndex === fi && Math.abs(r.pupilY) < 0.15 && (!colorByField || r.wavelength === primaryWl)
        )
        const startPt = chiefRay?.points[0]
        if (!startPt) return
        const sp = worldToScreen(startPt.z, startPt.y)
        const txt = `${deg > 0 ? '+' : ''}${deg}°`
        const tw = ctx.measureText(txt).width
        const tx = Math.max(tw + 10, sp.sx - 8)
        const ty = Math.max(64, Math.min(size.height - 28, sp.sy + 3))
        ctx.fillStyle = isDark ? 'rgba(20, 20, 18, 0.82)' : 'rgba(245, 242, 235, 0.88)'
        ctx.fillRect(tx - tw - 4, ty - 10, tw + 8, 13)
        ctx.fillStyle = colorByField ? getFieldColor(fi, isDark) : isDark ? '#B4AFA3' : '#15293E'
        ctx.fillText(txt, tx, ty)
      })
      ctx.restore()
    }

    // 8c. Best-Focus Caret & Always-Visible Minimal Label (aligned exactly with Auto-Focus & magnetic drag detent)
    const bestFocusZ = getBestFocusWorldZ(prescription, analysis)
    if (bestFocusZ !== null && Number.isFinite(bestFocusZ)) {
      const fPt = worldToScreen(bestFocusZ, 0)
      if (fPt.sx >= -24 && fPt.sx <= size.width + 24) {
        const focusSnapped = isDraggingImgPlane && snappedToFocus
        const focusColor = focusSnapped
          ? isDark
            ? '#4EA87D'
            : '#1E6B4B'
          : isDark
            ? '#E2A028'
            : '#C2412D'
        const focusLabel = locale === 'zh' ? '最佳焦点' : 'Best Focus'
        ctx.save()
        ctx.fillStyle = focusColor
        ctx.beginPath()
        ctx.moveTo(fPt.sx, fPt.sy + 3)
        ctx.lineTo(fPt.sx - 4.5, fPt.sy + 11)
        ctx.lineTo(fPt.sx + 4.5, fPt.sy + 11)
        ctx.closePath()
        ctx.fill()

        ctx.font = '600 9px "JetBrains Mono", monospace'
        const fw = ctx.measureText(focusLabel).width
        const pw = fw + 8
        const ph = 13
        const nearImageLine = Math.abs(fPt.sx - imgTop.sx) < pw / 2 + 6
        let fLabelX = fPt.sx
        if (nearImageLine) {
          if (fPt.sx < imgTop.sx - 0.5) {
            fLabelX = imgTop.sx - pw / 2 - 6
          } else if (imgTop.sx + pw + 12 < size.width) {
            fLabelX = imgTop.sx + pw / 2 + 6
          } else {
            fLabelX = imgTop.sx - pw / 2 - 6
          }
        }
        fLabelX = Math.max(pw / 2 + 6, Math.min(size.width - pw / 2 - 6, fLabelX))
        const fLabelY = Math.min(size.height - 14, fPt.sy + 22)

        ctx.fillStyle = isDark ? 'rgba(20, 20, 18, 0.88)' : 'rgba(250, 248, 243, 0.92)'
        ctx.strokeStyle =
          imgInteractive || focusSnapped
            ? focusColor
            : isDark
              ? 'rgba(226, 160, 40, 0.35)'
              : 'rgba(194, 65, 45, 0.3)'
        ctx.lineWidth = imgInteractive || focusSnapped ? 1 : 0.75
        ctx.fillRect(fLabelX - pw / 2, fLabelY - ph + 3, pw, ph)
        ctx.strokeRect(fLabelX - pw / 2, fLabelY - ph + 3, pw, ph)

        ctx.fillStyle = focusColor
        ctx.textAlign = 'center'
        ctx.fillText(focusLabel, fLabelX, fLabelY)
        ctx.restore()
      }
    }

    // 8d. Explore Element-Level Hover Vernier Badge (above nameplate / stop blade, clamped inside canvas)
    if (selectionMode === 'element' && hoveredExploreElement) {
      const topRim = getExploreElementTopRim(hoveredExploreElement)
      if (topRim) {
        const isZh = locale === 'zh'
        const kindLabel = getExploreElementKindLabel(hoveredExploreElement.kind, isZh)
        const badgeText =
          hoveredExploreElement.kind === 'mirror'
            ? `#${hoveredExploreElement.elementIndex + 1} ${kindLabel}`
            : `#${hoveredExploreElement.elementIndex + 1} ${kindLabel} · ${localizeMaterialName(
                hoveredExploreElement.primaryMaterial,
                locale
              )}`
        ctx.save()
        ctx.font = '600 10px "JetBrains Mono", monospace'
        const bw = ctx.measureText(badgeText).width + 14
        const bh = 19
        // Sit above the element's nameplate (up to 28px above rim) and the 14px stop blade
        const bx = Math.max(8, Math.min(size.width - bw - 8, topRim.sx - bw / 2))
        const by = Math.max(8, Math.min(size.height - bh - 8, topRim.sy - 40 - bh))
        ctx.fillStyle = isDark ? 'rgba(20, 20, 18, 0.94)' : 'rgba(250, 248, 243, 0.96)'
        ctx.strokeStyle = isDark ? '#F080C0' : '#8B1E6B'
        ctx.lineWidth = 1
        ctx.fillRect(bx, by, bw, bh)
        ctx.strokeRect(bx, by, bw, bh)
        ctx.fillStyle = isDark ? '#EFECE4' : '#171A1C'
        ctx.textAlign = 'left'
        ctx.fillText(badgeText, bx + 7, by + 13)
        ctx.restore()
      }
    }

    // 9. Plate Scale Bar (bottom-left precision millimeter reference)
    const scalePx = majorStep * camera.pxPerMm
    const barX = 16
    const barY = size.height - 16
    ctx.save()
    ctx.strokeStyle = isDark ? 'rgba(180, 175, 163, 0.7)' : 'rgba(23, 26, 28, 0.68)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(barX, barY - 5)
    ctx.lineTo(barX, barY)
    ctx.lineTo(barX + scalePx, barY)
    ctx.lineTo(barX + scalePx, barY - 5)
    ctx.stroke()

    ctx.fillStyle = isDark ? '#B4AFA3' : '#484F56'
    ctx.font = '500 10px "JetBrains Mono", monospace'
    ctx.textAlign = 'left'
    ctx.fillText(
      majorStep < 1 ? `${(majorStep * 1000).toFixed(0)} µm` : `${majorStep} mm`,
      barX + scalePx + 8,
      barY - 1
    )
    ctx.restore()
  }, [
    size,
    camera,
    theme,
    locale,
    prescription,
    analysis,
    ghostAnalysis,
    showGhost,
    selectedSurfaceIndex,
    hoveredSurfaceIndex,
    imagePlaneLabel,
    effectiveRayColorMode,
    showPostScreenRays,
    canDragImagePlane,
    imgHalfH,
    isHoveringImgPlane,
    isDraggingImgPlane,
    snappedToFocus,
    selectionMode,
    worldToScreen,
    screenToWorld
  ])

  const isPointOnImagePlane = useCallback(
    (mx: number, my: number): boolean => {
      if (!canDragImagePlane) return false
      const imgZ = analysis.metrics.imagePlaneZ
      const imgTop = worldToScreen(imgZ, imgHalfH)
      const imgBot = worldToScreen(imgZ, -imgHalfH)
      const imgLabelY = Math.max(58, imgTop.sy - 8)
      const onLine = Math.abs(mx - imgTop.sx) <= 11 && my >= imgLabelY - 14 && my <= imgBot.sy + 14
      const onPill = Math.abs(mx - imgTop.sx) <= 32 && my >= imgLabelY - 14 && my <= imgLabelY + 6
      return onLine || onPill
    },
    [canDragImagePlane, analysis.metrics.imagePlaneZ, imgHalfH, worldToScreen]
  )

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    setHoveredSurfaceIndex(null)
    const rect = e.currentTarget.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top
    const before = screenToWorld(mx, my)
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18
    const nextPx = Math.max(0.3, Math.min(450, camera.pxPerMm * factor))
    const nextCenterZ = before.z - (mx - size.width / 2) / nextPx
    const nextCenterY = before.y + (my - size.height / 2) / nextPx
    setCamera({ centerZ: nextCenterZ, centerY: nextCenterY, pxPerMm: nextPx })
    setUserManipulated(true)
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return
    const rect = e.currentTarget.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top

    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Ignore synthetic pointer events without active pointerId
    }

    if (isPointOnImagePlane(mx, my) && prescription.surfaces.length > 0) {
      const lastIdx = prescription.surfaces.length - 1
      const lastSurf = prescription.surfaces[lastIdx]
      const pointerWorld = screenToWorld(mx, my)
      setUserManipulated(true)
      setHoveredSurfaceIndex(null)
      onImageDragStart?.()
      setIsDraggingImgPlane(true)
      setIsHoveringImgPlane(true)
      setSnappedToFocus(false)
      imgDragRef.current = {
        cam: camera,
        lastSurfaceZ: analysis.surfaceZ[lastIdx] ?? 0,
        currentThickness: lastSurf.thickness,
        isMirrorSpace: lastSurf.material === 'MIRROR' || lastSurf.thickness < 0,
        grabOffsetZ: pointerWorld.z - analysis.metrics.imagePlaneZ
      }
      return
    }

    setIsDragging(true)
    setHoveredSurfaceIndex(null)
    dragStartRef.current = { x: e.clientX, y: e.clientY, cam: camera }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top
    setCursorMm(screenToWorld(mx, my))

    if (isDraggingImgPlane && imgDragRef.current && onChangeImageDistance) {
      const drag = imgDragRef.current
      const worldZ = drag.cam.centerZ + (mx - size.width / 2) / drag.cam.pxPerMm
      const targetZ = worldZ - drag.grabOffsetZ
      const snapTol = e.altKey ? 0 : Math.min(0.85, 5 / drag.cam.pxPerMm)
      const res = computeDraggedImageThickness({
        targetZ,
        lastSurfaceZ: drag.lastSurfaceZ,
        currentThickness: drag.currentThickness,
        isMirrorSpace: drag.isMirrorSpace,
        bestFocusThickness: analysis.metrics.bestFocusThickness,
        snapToleranceMm: snapTol
      })
      if (res) {
        setSnappedToFocus(res.snappedToFocus)
        onChangeImageDistance(res.thickness)
      }
      return
    }

    if (isDragging && dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x
      const dy = e.clientY - dragStartRef.current.y
      const startCam = dragStartRef.current.cam
      setCamera({
        centerZ: startCam.centerZ - dx / startCam.pxPerMm,
        centerY: startCam.centerY + dy / startCam.pxPerMm,
        pxPerMm: startCam.pxPerMm
      })
      setUserManipulated(true)
      return
    }

    const overImagePlane = isPointOnImagePlane(mx, my)
    setIsHoveringImgPlane(overImagePlane)
    if (overImagePlane) {
      setHoveredSurfaceIndex(null)
    } else {
      const world = screenToWorld(mx, my)
      const hitIdx = findHitOpticalSurface({
        worldZ: world.z,
        worldY: world.y,
        surfaces: prescription.surfaces,
        surfaceZ: analysis.surfaceZ,
        zToleranceMm: 14 / camera.pxPerMm + 4,
        yPaddingMm: 6
      })
      setHoveredSurfaceIndex(hitIdx >= 0 ? hitIdx : null)
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
    } catch {
      // Ignore synthetic events
    }

    if (isDraggingImgPlane) {
      setIsDraggingImgPlane(false)
      setSnappedToFocus(false)
      imgDragRef.current = null
      return
    }

    if (dragStartRef.current) {
      const moved = Math.hypot(e.clientX - dragStartRef.current.x, e.clientY - dragStartRef.current.y)
      if (moved < 4) {
        const rect = e.currentTarget.getBoundingClientRect()
        const world = screenToWorld(e.clientX - rect.left, e.clientY - rect.top)
        const hitIdx = findHitOpticalSurface({
          worldZ: world.z,
          worldY: world.y,
          surfaces: prescription.surfaces,
          surfaceZ: analysis.surfaceZ,
          zToleranceMm: 14 / camera.pxPerMm + 4,
          yPaddingMm: 6
        })
        if (hitIdx >= 0) onSelectSurface(hitIdx)
      }
    }
    setIsDragging(false)
    dragStartRef.current = null
  }

  return (
    <div
      ref={containerRef}
      className="relative h-[320px] shrink-0 w-full overflow-hidden select-none lg:h-auto lg:min-h-[260px] lg:flex-1"
    >
      <canvas
        ref={canvasRef}
        className={`block h-full w-full touch-none ${
          isDraggingImgPlane || isHoveringImgPlane
            ? 'cursor-ew-resize'
            : isDragging
              ? 'cursor-grabbing'
              : hoveredSurfaceIndex !== null
                ? 'cursor-pointer'
                : 'cursor-crosshair'
        }`}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          setIsDragging(false)
          setIsDraggingImgPlane(false)
          setSnappedToFocus(false)
          setHoveredSurfaceIndex(null)
          dragStartRef.current = null
          imgDragRef.current = null
        }}
        onPointerLeave={() => {
          if (!isDragging && !isDraggingImgPlane) {
            setIsHoveringImgPlane(false)
            setHoveredSurfaceIndex(null)
            setCursorMm(null)
          }
        }}
      />

      {/* Top Overlay: Left Legend & Warnings + Right Mechanical Viewport Toolbar (flex-wrap avoids overlap on narrow viewports) */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-2">
        <div data-testid="canvas-legend-bar" className="flex max-w-full flex-col items-start gap-1.5">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-panel)]/95 px-2 py-1 text-[11px]">
          <div className="inline-flex border border-[var(--border-subtle)] bg-[var(--bg-bench)]">
            <button
              type="button"
              onClick={() => setRayColorPref('field')}
              className={`px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                effectiveRayColorMode === 'field'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              title={locale === 'zh' ? '按不同视场角着色（多视场清晰对比）' : 'Color rays by field angle'}
            >
              {locale === 'zh' ? '按视场' : 'By Field'}
            </button>
            <button
              type="button"
              onClick={() => setRayColorPref('wavelength')}
              className={`px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                effectiveRayColorMode === 'wavelength'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              title={locale === 'zh' ? '按 F/d/C 光谱波长着色（观察色散）' : 'Color rays by F/d/C wavelength'}
            >
              {locale === 'zh' ? '按波长' : 'By λ'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleTogglePostScreenRays}
            className={`inline-flex items-center gap-1 border px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
              showPostScreenRays
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-bench)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            title={
              locale === 'zh'
                ? '显示或隐藏光屏后的光线虚线延伸'
                : 'Show or hide dashed ray extensions past the screen'
            }
          >
            <span className="inline-block w-3 border-t border-dashed border-current" />
            <span>{locale === 'zh' ? '屏后虚线' : 'Post-Screen'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 font-mono-num text-[10.5px] text-[var(--text-primary)]">
            {effectiveRayColorMode === 'field'
              ? prescription.source.fieldAnglesDeg.map((deg, idx) => (
                  <span key={`${deg}-${idx}`} className="inline-flex items-center gap-1 whitespace-nowrap">
                    <span
                      className="inline-block h-2 w-2.5 shrink-0"
                      style={{ backgroundColor: getFieldColor(idx, theme === 'dark') }}
                    />
                    <span>
                      {locale === 'zh'
                        ? deg === 0
                          ? '0° (轴上)'
                          : `${deg > 0 ? '+' : ''}${deg}°`
                        : deg === 0
                          ? '0° (On-axis)'
                          : `${deg > 0 ? '+' : ''}${deg}°`}
                    </span>
                  </span>
                ))
              : WAVELENGTH_ORDER.filter((w) => prescription.source.activeWavelengths.includes(w)).map((w) => (
                  <span
                    key={w}
                    className="inline-flex items-center gap-1 whitespace-nowrap"
                    title={localizeWavelengthLabel(w, locale)}
                  >
                    <span
                      className="inline-block h-2 w-2.5 shrink-0"
                      style={{
                        backgroundColor: theme === 'dark' ? WAVELENGTHS[w].color : WAVELENGTHS[w].lightModeColor
                      }}
                    />
                    <span>
                      {locale === 'zh'
                        ? w === 'F'
                          ? '蓝 F 486'
                          : w === 'd'
                            ? '黄 d 588'
                            : '红 C 656'
                        : `${w} ${Math.round(WAVELENGTHS[w].nm)}nm`}
                    </span>
                  </span>
                ))}
          </div>
        </div>

        {(geomAudit.hasSelfIntersection || geomAudit.hasAirCollision) && (
          <div
            role="alert"
            className="pointer-events-none flex items-center gap-1.5 border border-[var(--accent-crimson)] bg-[var(--bg-panel)]/95 px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-crimson)]"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>
              {geomAudit.hasSelfIntersection
                ? locale === 'zh'
                  ? '警告：镜片边缘厚度为负（前后镜面交叉穿模，现实无法加工）'
                  : 'Warning: Negative edge thickness (surfaces intersect — unmanufacturable)'
                : locale === 'zh'
                  ? '警告：相邻镜片发生物理碰撞重叠'
                  : 'Warning: Adjacent lens elements collide'}
            </span>
          </div>
        )}
      </div>

        {/* Top-Right Hairline Mechanical Viewport Toolbar */}
        <div
          data-testid="canvas-viewport-toolbar"
          className="pointer-events-auto ml-auto flex shrink-0 items-center border border-[var(--border-strong)] bg-[var(--bg-panel)]"
        >
        <button
          type="button"
          onClick={() => {
            setCamera((c) => ({ ...c, pxPerMm: Math.min(450, c.pxPerMm * 1.35) }))
            setUserManipulated(true)
          }}
          className="border-r border-[var(--border-subtle)] px-2 py-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          title={locale === 'zh' ? '放大视图' : 'Zoom in'}
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setCamera((c) => ({ ...c, pxPerMm: Math.max(0.3, c.pxPerMm / 1.35) }))
            setUserManipulated(true)
          }}
          className="border-r border-[var(--border-subtle)] px-2 py-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          title={locale === 'zh' ? '缩小视图' : 'Zoom out'}
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={fitView}
          className="flex items-center gap-1 border-r border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <Maximize2 className="h-3 w-3" />
          <span>{t.fitView}</span>
        </button>
        <button
          type="button"
          onClick={zoomToFocus}
          className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent-vermilion)] hover:bg-[var(--bg-hover)]"
        >
          <Crosshair className="h-3 w-3" />
          <span>{t.zoomFocus}</span>
        </button>
        {ghostAnalysis && (
          <button
            type="button"
            onClick={onToggleGhost}
            className={`flex items-center gap-1 border-l border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
              showGhost
                ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            {showGhost ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            <span>{showGhost ? t.ghostOn : t.ghostOff}</span>
          </button>
        )}
        </div>
      </div>

      {/* Bottom-Right Live Vernier Coordinate Readout */}
      {cursorMm && (
        <div className="font-mono-num pointer-events-none absolute bottom-3 right-3 border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
          Z {cursorMm.z.toFixed(2)} mm · Y {cursorMm.y >= 0 ? '+' : ''}
          {cursorMm.y.toFixed(2)} mm
        </div>
      )}
    </div>
  )
})
