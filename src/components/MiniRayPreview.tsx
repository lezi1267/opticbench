import { useMemo } from 'react'
import { getGlassEntry, isGlassMedium } from '../optics/glasses'
import { analyzeOpticalSystem, surfaceSag } from '../optics/raytracer'
import { OpticalPrescription, WAVELENGTHS } from '../optics/types'

interface MiniRayPreviewProps {
  prescription: OpticalPrescription
  theme: 'dark' | 'light'
}

export function MiniRayPreview({ prescription, theme }: MiniRayPreviewProps) {
  const isDark = theme === 'dark'

  const { viewBox, lensPolygons, mirrorPaths, rayPaths } = useMemo(() => {
    const compact: OpticalPrescription = {
      ...prescription,
      source: {
        ...prescription.source,
        rayCount: Math.min(7, prescription.source.rayCount)
      }
    }
    const analysis = analyzeOpticalSystem(compact)
    let minZ = -18
    let maxZ = Math.max(40, analysis.metrics.imagePlaneZ + 8)
    let maxY = Math.max(14, compact.source.entrancePupilDiameter * 0.7)

    analysis.surfaceZ.forEach((z, idx) => {
      minZ = Math.min(minZ, z - 18)
      maxZ = Math.max(maxZ, z + 10)
      maxY = Math.max(maxY, compact.surfaces[idx].semiDiameter * 1.15)
    })

    for (const r of analysis.rays2D) {
      for (const p of r.points) {
        if (Number.isFinite(p.z) && Number.isFinite(p.y) && Math.abs(p.z) < 1200 && Math.abs(p.y) < 500) {
          minZ = Math.min(minZ, p.z)
          maxZ = Math.max(maxZ, p.z)
          maxY = Math.max(maxY, Math.abs(p.y))
        }
      }
    }

    const w = Math.max(30, maxZ - minZ)
    const h = Math.max(24, maxY * 2.3)
    const padX = w * 0.06
    const padY = h * 0.14
    const vb = `${(minZ - padX).toFixed(1)} ${(-h / 2 - padY).toFixed(1)} ${(w + padX * 2).toFixed(1)} ${(h + padY * 2).toFixed(1)}`

    const sample = (idx: number, yMax: number) => {
      const s = compact.surfaces[idx]
      const zV = analysis.surfaceZ[idx]
      const pts: Array<{ z: number; y: number }> = []
      for (let k = 0; k <= 20; k++) {
        const y = -yMax + (2 * yMax * k) / 20
        const sag = surfaceSag(s.radius, s.conic, Math.abs(y))
        if (sag !== null) pts.push({ z: zV + sag, y: -y })
      }
      return pts
    }

    const polygons: Array<{ d: string; fill: string; stroke: string }> = []
    const mirrors: string[] = []

    compact.surfaces.forEach((s, i) => {
      if (isGlassMedium(s.material) && i + 1 < compact.surfaces.length) {
        const next = compact.surfaces[i + 1]
        const glass = getGlassEntry(s.material)
        const isFlint = glass.category === 'flint'
        const isEd = glass.category === 'ed'
        const rim = Math.max(s.semiDiameter, next.semiDiameter)
        const front = sample(i, Math.min(rim, s.semiDiameter))
        const back = sample(i + 1, Math.min(rim, next.semiDiameter))
        if (front.length >= 2 && back.length >= 2) {
          const all = [...front, ...[...back].reverse()]
          const d =
            all.map((p, k) => `${k === 0 ? 'M' : 'L'} ${p.z.toFixed(2)} ${p.y.toFixed(2)}`).join(' ') + ' Z'
          polygons.push({
            d,
            fill: isDark
              ? isFlint
                ? 'rgba(226,160,40,0.16)'
                : 'rgba(130,178,224,0.14)'
              : isFlint
                ? 'rgba(184,122,20,0.12)'
                : isEd
                  ? 'rgba(30,107,75,0.12)'
                  : 'rgba(21,69,118,0.10)',
            stroke: isDark ? (isFlint ? '#D99B38' : '#8BB8E0') : isFlint ? '#8C5214' : '#15293E'
          })
        }
      } else if (s.material === 'MIRROR') {
        const pts = sample(i, s.semiDiameter)
        if (pts.length >= 2) {
          mirrors.push(pts.map((p, k) => `${k === 0 ? 'M' : 'L'} ${p.z.toFixed(2)} ${p.y.toFixed(2)}`).join(' '))
        }
      }
    })

    const rays = analysis.rays2D
      .filter((r) => r.points.length >= 2)
      .map((r) => ({
        d: r.points.map((p, k) => `${k === 0 ? 'M' : 'L'} ${p.z.toFixed(2)} ${(-p.y).toFixed(2)}`).join(' '),
        color: isDark ? WAVELENGTHS[r.wavelength].color : WAVELENGTHS[r.wavelength].lightModeColor,
        opacity: r.fieldIndex > 0 ? 0.5 : 0.78
      }))

    return { viewBox: vb, lensPolygons: polygons, mirrorPaths: mirrors, rayPaths: rays }
  }, [prescription, isDark])

  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      className="h-28 w-full border border-[var(--border-subtle)] bg-[var(--bg-bench)]"
      aria-hidden="true"
    >
      {lensPolygons.map((poly, idx) => (
        <path
          key={idx}
          d={poly.d}
          fill={poly.fill}
          stroke={poly.stroke}
          strokeWidth={1.2}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {mirrorPaths.map((d, idx) => (
        <path
          key={idx}
          d={d}
          fill="none"
          stroke={isDark ? '#EFECE4' : '#15293E'}
          strokeWidth={2.2}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {rayPaths.map((r, idx) => (
        <path
          key={idx}
          d={r.d}
          fill="none"
          stroke={r.color}
          strokeOpacity={isDark ? r.opacity * 0.7 : r.opacity}
          strokeWidth={1.1}
          style={isDark ? { mixBlendMode: 'screen' } : undefined}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  )
}
