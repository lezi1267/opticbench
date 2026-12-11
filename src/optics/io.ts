import { getGlassEntry } from './glasses'
import { OpticalPrescription } from './types'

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
