import { getGlassEntry } from './glasses'
import { OpticalMetrics, OpticalPrescription } from './types'

/**
 * Export prescription to standard Zemax OpticStudio ASCII .zmx format
 * so optical engineers and students can continue analysis in desktop software.
 */
export function exportToZmx(p: OpticalPrescription): string {
  const lines: string[] = [
    'VERS 230101 100 12345',
    'MODE SEQ',
    `NAME ${p.title.replace(/[\r\n]+/g, ' ')}`,
    'UNIT MM X W X CM MR CPMM',
    `ENPD ${p.source.entrancePupilDiameter.toFixed(4)}`,
    'FTYP 0 0 1 3 0 0 0',
    `YFLN ${p.source.fieldAnglesDeg.map((a) => a.toFixed(4)).join(' ')}`,
    'WAVM 1 0.4861327 1.0',
    'WAVM 2 0.5875618 1.0',
    'WAVM 3 0.6562725 1.0',
    'PWAV 2',
    'SURF 0',
    '  TYPE STANDARD',
    '  CURV 0.0',
    '  DISZ INFINITY'
  ]

  p.surfaces.forEach((s, idx) => {
    const curv = s.radius !== null && Number.isFinite(s.radius) && Math.abs(s.radius) > 1e-6 ? 1 / s.radius : 0
    lines.push(`SURF ${idx + 1}`)
    if (s.isStop) lines.push('  STOP')
    lines.push('  TYPE STANDARD')
    if (s.label) lines.push(`  COMM ${s.label.replace(/[\r\n]+/g, ' ')}`)
    lines.push(`  CURV ${curv.toExponential(8)}`)
    lines.push(`  DISZ ${s.thickness.toFixed(6)}`)
    lines.push(`  DIAM ${s.semiDiameter.toFixed(4)}`)
    if (Math.abs(s.conic) > 1e-7) {
      lines.push(`  CONI ${s.conic.toFixed(6)}`)
    }
    if (s.material === 'MIRROR') {
      lines.push('  GLAS MIRROR')
    } else if (s.material === 'CUSTOM') {
      const nd = (s.customNd ?? 1.52).toFixed(5)
      const vd = (s.customVd ?? 58).toFixed(2)
      lines.push(`  GLAS ___BLANK 1 0 ${nd} ${vd} 0 0 0 0 0 0`)
    } else if (s.material !== 'AIR') {
      const g = getGlassEntry(s.material)
      lines.push(`  GLAS ${g.name} 0 0 ${g.nd.toFixed(5)} ${g.vd.toFixed(2)}`)
    }
  })

  lines.push(`SURF ${p.surfaces.length + 1}`)
  lines.push('  TYPE STANDARD')
  lines.push('  COMM Image Plane')
  lines.push('  CURV 0.0')
  lines.push('  DISZ 0.0')

  return lines.join('\r\n') + '\r\n'
}

export function exportToCsv(p: OpticalPrescription): string {
  const header = 'Surface,Label,Radius_mm,Thickness_mm,Material,SemiDiameter_mm,Conic_k,Stop'
  const rows = p.surfaces.map((s, idx) =>
    [
      idx + 1,
      `"${(s.label || '').replace(/"/g, '""')}"`,
      s.radius === null ? 'Infinity' : s.radius,
      s.thickness,
      s.material === 'CUSTOM' ? `CUSTOM(${s.customNd ?? 1.52}/${s.customVd ?? 58})` : s.material,
      s.semiDiameter,
      s.conic,
      s.isStop ? 'YES' : ''
    ].join(',')
  )
  return [header, ...rows].join('\n')
}

export function encodePrescriptionToHash(p: OpticalPrescription): string {
  const json = JSON.stringify(p)
  const bytes = new TextEncoder().encode(json)
  let binary = ''
  bytes.forEach((b) => {
    binary += String.fromCharCode(b)
  })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodePrescriptionFromHash(encoded: string): OpticalPrescription | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4)
    const binary = atob(padded)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    const json = new TextDecoder().decode(bytes)
    const parsed = JSON.parse(json) as OpticalPrescription
    if (!parsed || !Array.isArray(parsed.surfaces) || !parsed.source) return null
    return parsed
  } catch {
    return null
  }
}

export function buildShareUrl(
  origin: string,
  prescription: OpticalPrescription,
  options?: { mode?: 'workbench' | 'explore'; publicSlug?: string | null }
): string {
  const mode = options?.mode ?? 'workbench'
  const publicSlug = options?.publicSlug
  if (publicSlug && mode !== 'explore') {
    return `${origin}/share/${encodeURIComponent(publicSlug)}`
  }
  const hash = encodePrescriptionToHash(prescription)
  if (mode === 'explore') {
    return `${origin}/?mode=explore#s=${hash}`
  }
  return `${origin}/#s=${hash}`
}

export function resolveHashShareTarget(pathname: string, search: string): 'explore' | 'workbench' {
  let mode: string | null = null
  try {
    mode = new URLSearchParams(search).get('mode')?.toLowerCase() ?? null
  } catch {
    mode = null
  }
  if (mode === 'explore' || mode === 'explorer' || mode === 'kids' || mode === 'k12') {
    return 'explore'
  }
  if (pathname.startsWith('/explore')) return 'explore'
  return 'workbench'
}

export function formatExportPlateFooter(
  prescription: OpticalPrescription,
  metrics: OpticalMetrics,
  locale: 'en' | 'zh',
  mode: 'workbench' | 'explore'
): { titleLine: string; modeBadge: string; metricsLine: string; brandLine: string } {
  const isZh = locale === 'zh'
  const rawTitle = isZh && prescription.titleZh ? prescription.titleZh : prescription.title
  const titleLine =
    rawTitle && rawTitle.trim() ? rawTitle : isZh ? 'OpticBench 实验' : 'OpticBench Lab'
  const modeBadge =
    mode === 'explore' ? (isZh ? '探索模式' : 'Explore Mode') : isZh ? '工程模式' : 'Engineer Mode'

  const rms = metrics.rmsSpotUm
  const rmsStr = Number.isFinite(rms)
    ? rms < 1000
      ? `${rms.toFixed(rms < 10 ? 2 : 1)} µm`
      : `${(rms / 1000).toFixed(2)} mm`
    : '—'
  const efflStr =
    metrics.effl !== null && Number.isFinite(metrics.effl) ? `${metrics.effl.toFixed(1)} mm` : '—'
  const fNumStr =
    metrics.fNumber !== null && Number.isFinite(metrics.fNumber)
      ? `F/${metrics.fNumber.toFixed(1)}`
      : '—'
  const lcaStr =
    metrics.lcaMm !== null && Number.isFinite(metrics.lcaMm)
      ? mode === 'explore'
        ? `${Math.abs(metrics.lcaMm).toFixed(2)} mm`
        : `${metrics.lcaMm.toFixed(3)} mm`
      : '—'
  const lsaStr =
    metrics.lsaMm !== null && Number.isFinite(metrics.lsaMm) ? `${metrics.lsaMm.toFixed(3)} mm` : '—'
  const tpStr = Number.isFinite(metrics.throughputPct)
    ? `${Math.round(Math.min(100, Math.max(0, metrics.throughputPct)))}%`
    : '—'

  const epd = prescription.source.entrancePupilDiameter
  const epdStr = Number.isFinite(epd) ? epd.toFixed(0) : '—'

  const metricsLine =
    mode === 'explore'
      ? isZh
        ? `焦距 ${efflStr} · 清晰度 ${rmsStr} · 彩虹色边 ${lcaStr} · 光束 ${epdStr} mm`
        : `Focal Length ${efflStr} · Clarity ${rmsStr} · Rainbow Edge ${lcaStr} · Beam ${epdStr} mm`
      : isZh
        ? `EFFL ${efflStr} · ${fNumStr} · RMS ${rmsStr} · LCA ${lcaStr} · LSA ${lsaStr} · 透过率 ${tpStr}`
        : `EFFL ${efflStr} · ${fNumStr} · RMS ${rmsStr} · LCA ${lcaStr} · LSA ${lsaStr} · Throughput ${tpStr}`

  const brandLine = isZh
    ? 'OpticBench · 3D 精确光学追踪'
    : 'OpticBench · Exact 3D Snell Ray-Tracing'

  return { titleLine, modeBadge, metricsLine, brandLine }
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
