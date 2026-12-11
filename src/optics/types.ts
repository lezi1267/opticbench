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

export interface SystemAnalysis {
  surfaceZ: number[]
  rays2D: TracedRay[]
  metrics: OpticalMetrics
  spotSamples: SpotSample[]
  rayFan: RayFanSample[]
  centroidYUmByField: number[]
}
