export type WavelengthId = 'F' | 'd' | 'C'

export interface WavelengthSpec {
  id: WavelengthId
  nm: number
  label: string
  color: string
  lightModeColor: string
  weight: number
}

export const WAVELENGTHS: Record<WavelengthId, WavelengthSpec> = {
  F: {
    id: 'F',
    nm: 486.1327,
    label: 'F (486.1 nm)',
    color: '#5CB3F8',
    lightModeColor: '#1A5FA8',
    weight: 1
  },
  d: {
    id: 'd',
    nm: 587.5618,
    label: 'd (587.6 nm)',
    color: '#F2C94C',
    lightModeColor: '#B87A14',
    weight: 1.5
  },
  C: {
    id: 'C',
    nm: 656.2725,
    label: 'C (656.3 nm)',
    color: '#F06A5E',
    lightModeColor: '#C2352B',
    weight: 1
  }
}

export const WAVELENGTH_ORDER: WavelengthId[] = ['F', 'd', 'C']

/** Shared high-contrast field palette used identically across 2D Layout, Spot Diagram, and MTF plots */
export const FIELD_PALETTE: Array<{ light: string; dark: string }> = [
  { light: '#1D4ED8', dark: '#60A5FA' }, // Field 0 (e.g. 0°): Sapphire Blue
  { light: '#047857', dark: '#34D399' }, // Field 1 (e.g. +5° / +7°): Forest Emerald
  { light: '#C2412D', dark: '#F87171' }, // Field 2 (e.g. +10° / +14°): Vermilion Crimson
  { light: '#7E22CE', dark: '#C084FC' }, // Field 3: Royal Violet
  { light: '#B45309', dark: '#FBBF24' }, // Field 4: Ochre Amber
  { light: '#0E7490', dark: '#22D3EE' } // Field 5: Slate Teal
]

export function getFieldColor(fieldIndex: number, isDark: boolean): string {
  const entry = FIELD_PALETTE[fieldIndex % FIELD_PALETTE.length]
  return isDark ? entry.dark : entry.light
}

export type GlassCategory = 'crown' | 'flint' | 'ed' | 'polymer' | 'air' | 'mirror'

export interface GlassEntry {
  id: string
  name: string
  catalog: 'SCHOTT' | 'SPECIAL' | 'POLYMER' | 'BASIC'
  nd: number
  vd: number
  nF: number
  nC: number
  category: GlassCategory
  tintDark: string
  tintLight: string
  strokeDark: string
  strokeLight: string
  description: string
  descriptionZh: string
}

export interface OpticalSurface {
  id: string
  label: string
  /** Radius of curvature in mm; null represents a planar (infinite radius) surface */
  radius: number | null
  /** Signed axial thickness/spacing to next surface in mm (last surface thickness = distance to image plane) */
  thickness: number
  /** Clear semi-diameter (half aperture height) in mm */
  semiDiameter: number
  /** Conic constant k: 0 = sphere, -1 = paraboloid, <-1 = hyperboloid */
  conic: number
  /** Material ID from GLASS_CATALOG or 'CUSTOM' */
  material: string
  /** Used only when material === 'CUSTOM' */
  customNd?: number
  /** Used only when material === 'CUSTOM' */
  customVd?: number
  isStop?: boolean
  varRadius?: boolean
  varThickness?: boolean
  varConic?: boolean
}

export interface SourceConfig {
  /** Entrance pupil diameter in mm */
  entrancePupilDiameter: number
  /** Field half-angles in degrees (e.g., [0] or [0, 12]) */
  fieldAnglesDeg: number[]
  /** Number of meridional rays traced per field per wavelength in 2D layout */
  rayCount: number
  /** Active spectral lines */
  activeWavelengths: WavelengthId[]
}

export type PrescriptionCategory =
  | 'singlet'
  | 'doublet'
  | 'triplet'
  | 'wide-angle'
  | 'mirror'
  | 'custom'

export interface OpticalPrescription {
  id: string
  title: string
  titleZh?: string
  description: string
  descriptionZh?: string
  category: PrescriptionCategory
  surfaces: OpticalSurface[]
  source: SourceConfig
}

export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface RayPoint {
  x: number
  y: number
  z: number
  surfaceIndex: number
  incidenceAngleDeg?: number
  refractedAngleDeg?: number
}

export interface TracedRay {
  wavelength: WavelengthId
  fieldIndex: number
  fieldAngleDeg: number
  pupilX: number
  pupilY: number
  points: RayPoint[]
  status: 'ok' | 'vignetted' | 'tir' | 'missed'
  clippedAtSurface?: number
  finalDir: Vec3
}

export interface OpticalMetrics {
  effl: number | null
  bfl: number | null
  fNumber: number | null
  na: number | null
  rmsSpotUm: number
  offAxisRmsSpotUm: number | null
  airyRadiusUm: number | null
  lsaMm: number | null
  lcaMm: number | null
  totalTrackMm: number
  throughputPct: number
  imagePlaneZ: number
  paraxialFocusZ: number | null
  bestFocusThickness: number | null
  surfaceCount: number
}

export interface SpotSample {
  xUm: number
  yUm: number
  wavelength: WavelengthId
  fieldIndex: number
}

export interface RayFanSample {
  pupilPy: number
  deltaYUm: number
  wavelength: WavelengthId
  fieldIndex: number
}

export interface MtfFieldCurve {
  fieldIndex: number
  fieldAngleDeg: number
  tangential: number[]
  sagittal: number[]
  mtf30T: number | null
  mtf30S: number | null
  mtf50T: number | null
  mtf50S: number | null
}

export interface MtfAnalysis {
  frequenciesLpMm: number[]
  diffractionLimit: number[]
  cutoffLpMm: number | null
  fields: MtfFieldCurve[]
}

export interface SystemAnalysis {
  surfaceZ: number[]
  rays2D: TracedRay[]
  metrics: OpticalMetrics
  spotSamples: SpotSample[]
  rayFan: RayFanSample[]
  centroidYUmByField: number[]
  rmsUmByField: number[]
}
