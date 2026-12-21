import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Crosshair, Eye, EyeOff, Maximize2, ZoomIn, ZoomOut } from 'lucide-react'
import { COPY, Locale, localizeMaterialName, localizeSurfaceLabel, localizeWavelengthLabel } from '../i18n'
import { getGlassEntry, isGlassMedium } from '../optics/glasses'
import { auditLensGeometry, computeDraggedImageThickness, computePostScreenRayEnd, surfaceSag } from '../optics/raytracer'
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
  selectedSurfaceIndex: number
  onSelectSurface: (index: number) => void
  onUserZoomFocus?: () => void
  imagePlaneLabel?: string
  theme: 'dark' | 'light'
  locale: Locale
}

interface Camera {
  centerZ: number
  centerY: number
  pxPerMm: number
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
    selectedSurfaceIndex,
    onSelectSurface,
    onUserZoomFocus,
    imagePlaneLabel = 'IMG',
    theme,
    locale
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

  useImperativeHandle(
    ref,
    () => ({
      exportPng: () => canvasRef.current?.toDataURL('image/png') ?? null,
      fitView,
      zoomToFocus
    }),
    [fitView, zoomToFocus]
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
          const labelY = prevIsGlass ? midTop.sy - 21 : midTop.sy - 8
          ctx.fillStyle = isDark ? '#B4AFA3' : '#2C3540'
          ctx.font = '600 10px "JetBrains Mono", monospace'
          ctx.textAlign = 'center'
          const label =
            s.material === 'CUSTOM'
              ? `n=${(s.customNd ?? 1.52).toFixed(2)}`
              : localizeMaterialName(s.material, locale)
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

    // 5. Highlight Selected Surface (High-Contrast Archival Plum/Orchid Vernier so it never clashes with red C-line!) & Aperture Stop Blades
    prescription.surfaces.forEach((s, idx) => {
      const pts = sampleSurface(idx, s.semiDiameter)
      if (idx === selectedSurfaceIndex && pts.length >= 2) {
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

    if (analysis.metrics.paraxialFocusZ !== null) {
      const fPt = worldToScreen(analysis.metrics.paraxialFocusZ, 0)
      ctx.fillStyle = isDark ? '#E2A028' : '#C2412D'
      ctx.beginPath()
      ctx.moveTo(fPt.sx, fPt.sy + 3)
      ctx.lineTo(fPt.sx - 4.5, fPt.sy + 11)
      ctx.lineTo(fPt.sx + 4.5, fPt.sy + 11)
      ctx.closePath()
      ctx.fill()
      if (imgInteractive) {
        ctx.font = '700 9px "JetBrains Mono", monospace'
        ctx.textAlign = 'center'
        ctx.fillText("F'", fPt.sx, fPt.sy + 21)
      }
    }
    ctx.restore()

    // 7. Ghost Baseline Rays (Before/After Snapshot Overlay)
    if (showGhost && ghostAnalysis) {
      ctx.save()
      ctx.strokeStyle = isDark ? 'rgba(180, 175, 163, 0.34)' : 'rgba(23, 26, 28, 0.25)'
      ctx.setLineDash([4, 4])
      ctx.lineWidth = 1.15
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

    if (isDark && !colorByField && multiWavelength) {
      ctx.globalCompositeOperation = 'lighter'
    }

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

      // On light drafting paper in wavelength mode, subtle 0.85px chromatic offset keeps overlapping F/d/C inks all legible
      const screenYOffset =
        !colorByField && !isDark && multiWavelength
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
                ? 0.52
                : 0.72
              : multiWavelength
                ? isDark
                  ? 0.62
                  : 0.74
                : 0.92
          : 0.35
      const baseWidth =
        !colorByField && !isDark && multiWavelength
          ? Math.abs(ray.pupilY) < 0.05
            ? 1.55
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
    imagePlaneLabel,
    effectiveRayColorMode,
    showPostScreenRays,
    canDragImagePlane,
    imgHalfH,
    isHoveringImgPlane,
    isDraggingImgPlane,
    snappedToFocus,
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

    setIsHoveringImgPlane(isPointOnImagePlane(mx, my))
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
        let bestIdx = -1
        let bestDist = 14 / camera.pxPerMm + 4
        analysis.surfaceZ.forEach((z, idx) => {
          const dist = Math.abs(world.z - z)
          if (dist < bestDist && Math.abs(world.y) <= prescription.surfaces[idx].semiDiameter + 6) {
            bestDist = dist
            bestIdx = idx
          }
        })
        if (bestIdx >= 0) onSelectSurface(bestIdx)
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
          dragStartRef.current = null
          imgDragRef.current = null
        }}
        onPointerLeave={() => {
          if (!isDragging && !isDraggingImgPlane) {
            setIsHoveringImgPlane(false)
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
