import { GlassEntry, OpticalSurface, WAVELENGTHS, WavelengthId } from './types'

export const GLASS_CATALOG: GlassEntry[] = [
  {
    id: 'AIR',
    name: 'Air',
    catalog: 'BASIC',
    nd: 1.0,
    vd: 999,
    nF: 1.0,
    nC: 1.0,
    category: 'air',
    tintDark: 'transparent',
    tintLight: 'transparent',
    strokeDark: '#64748B',
    strokeLight: '#64748B',
    description: 'Standard air space (n = 1.000)',
    descriptionZh: '标准空气间隔（n = 1.000）'
  },
  {
    id: 'MIRROR',
    name: 'Mirror',
    catalog: 'BASIC',
    nd: 1.0,
    vd: 999,
    nF: 1.0,
    nC: 1.0,
    category: 'mirror',
    tintDark: 'rgba(226, 232, 240, 0.16)',
    tintLight: 'rgba(71, 85, 105, 0.15)',
    strokeDark: '#E2E8F0',
    strokeLight: '#334155',
    description: 'Ideal reflective mirror surface (zero chromatic dispersion)',
    descriptionZh: '理想反射镜面（零色散）'
  },
  {
    id: 'N-BK7',
    name: 'N-BK7',
    catalog: 'SCHOTT',
    nd: 1.5168,
    vd: 64.17,
    nF: 1.52238,
    nC: 1.51432,
    category: 'crown',
    tintDark: 'rgba(125, 211, 252, 0.14)',
    tintLight: 'rgba(14, 165, 233, 0.14)',
    strokeDark: '#7DD3FC',
    strokeLight: '#0284C7',
    description: 'Classic borosilicate crown — workhorse optical glass',
    descriptionZh: '经典硼硅冕牌玻璃，最常用的通用光学玻璃'
  },
  {
    id: 'N-FK51A',
    name: 'N-FK51A',
    catalog: 'SCHOTT',
    nd: 1.48656,
    vd: 84.47,
    nF: 1.49056,
    nC: 1.4848,
    category: 'ed',
    tintDark: 'rgba(52, 211, 153, 0.15)',
    tintLight: 'rgba(16, 185, 129, 0.14)',
    strokeDark: '#34D399',
    strokeLight: '#059669',
    description: 'Fluorite ED crown — ultra-low dispersion for apochromats',
    descriptionZh: '萤石超低色散玻璃（ED），用于复消色差镜头'
  },
  {
    id: 'CAF2',
    name: 'CaF2',
    catalog: 'SPECIAL',
    nd: 1.43384,
    vd: 95.23,
    nF: 1.43705,
    nC: 1.43249,
    category: 'ed',
    tintDark: 'rgba(45, 212, 191, 0.16)',
    tintLight: 'rgba(20, 184, 166, 0.14)',
    strokeDark: '#2DD4BF',
    strokeLight: '#0D9488',
    description: 'Calcium fluoride crystal — extreme Abbe number (Vd = 95.2)',
    descriptionZh: '氟化钙晶体，极高阿贝数（Vd = 95.2），近乎消除二级光谱'
  },
  {
    id: 'FUSED_SILICA',
    name: 'Fused Silica',
    catalog: 'SPECIAL',
    nd: 1.45846,
    vd: 67.82,
    nF: 1.46313,
    nC: 1.45637,
    category: 'crown',
    tintDark: 'rgba(165, 243, 252, 0.14)',
    tintLight: 'rgba(6, 182, 212, 0.13)',
    strokeDark: '#67E8F9',
    strokeLight: '#0891B2',
    description: 'Synthetic quartz — high UV transmission & thermal stability',
    descriptionZh: '熔融石英，高紫外透过率与极低热膨胀'
  },
  {
    id: 'N-K5',
    name: 'N-K5',
    catalog: 'SCHOTT',
    nd: 1.52249,
    vd: 59.48,
    nF: 1.5286,
    nC: 1.51982,
    category: 'crown',
    tintDark: 'rgba(147, 197, 253, 0.14)',
    tintLight: 'rgba(59, 130, 246, 0.13)',
    strokeDark: '#93C5FD',
    strokeLight: '#2563EB',
    description: 'Standard crown glass slightly higher dispersion than N-BK7',
    descriptionZh: '标准冕牌玻璃，折射率略高于 N-BK7'
  },
  {
    id: 'N-BAK4',
    name: 'N-BAK4',
    catalog: 'SCHOTT',
    nd: 1.56883,
    vd: 55.98,
    nF: 1.5759,
    nC: 1.56574,
    category: 'crown',
    tintDark: 'rgba(129, 140, 248, 0.15)',
    tintLight: 'rgba(99, 102, 241, 0.13)',
    strokeDark: '#A5B4FC',
    strokeLight: '#4F46E5',
    description: 'Barium crown — popular in binoculars and prisms',
    descriptionZh: '钡冕玻璃，常用于双筒望远镜与棱镜'
  },
  {
    id: 'N-SK16',
    name: 'N-SK16',
    catalog: 'SCHOTT',
    nd: 1.62041,
    vd: 60.32,
    nF: 1.62756,
    nC: 1.61727,
    category: 'crown',
    tintDark: 'rgba(96, 165, 250, 0.17)',
    tintLight: 'rgba(37, 99, 235, 0.14)',
    strokeDark: '#60A5FA',
    strokeLight: '#1D4ED8',
    description: 'Dense barium crown — classic Cooke Triplet positive glass',
    descriptionZh: '重钡冕玻璃，库克三片式镜头的经典正透镜材料'
  },
  {
    id: 'N-LAK9',
    name: 'N-LAK9',
    catalog: 'SCHOTT',
    nd: 1.691,
    vd: 54.71,
    nF: 1.69979,
    nC: 1.68716,
    category: 'crown',
    tintDark: 'rgba(167, 139, 250, 0.17)',
    tintLight: 'rgba(124, 58, 237, 0.14)',
    strokeDark: '#C4B5FD',
    strokeLight: '#6D28D9',
    description: 'Lanthanum crown — high index with low dispersion for fast lenses',
    descriptionZh: '镧冕玻璃，高折射率低色散，适合大光圈镜头'
  },
  {
    id: 'N-BAF10',
    name: 'N-BAF10',
    catalog: 'SCHOTT',
    nd: 1.67003,
    vd: 47.11,
    nF: 1.67997,
    nC: 1.66575,
    category: 'flint',
    tintDark: 'rgba(251, 191, 36, 0.13)',
    tintLight: 'rgba(217, 119, 6, 0.13)',
    strokeDark: '#FCD34D',
    strokeLight: '#B45309',
    description: 'Barium flint — intermediate dispersion for compound objectives',
    descriptionZh: '钡火石玻璃，中等色散，常用于复合消色差物镜'
  },
  {
    id: 'N-KZFS4',
    name: 'N-KZFS4',
    catalog: 'SCHOTT',
    nd: 1.61336,
    vd: 44.49,
    nF: 1.62308,
    nC: 1.6093,
    category: 'ed',
    tintDark: 'rgba(192, 132, 252, 0.16)',
    tintLight: 'rgba(147, 51, 234, 0.14)',
    strokeDark: '#D8B4FE',
    strokeLight: '#7E22CE',
    description: 'Short flint — anomalous partial dispersion partner for apochromats',
    descriptionZh: '特种短火石玻璃，与萤石配对消除二级光谱'
  },
  {
    id: 'N-KF9',
    name: 'N-KF9',
    catalog: 'SCHOTT',
    nd: 1.52346,
    vd: 51.54,
    nF: 1.53057,
    nC: 1.52041,
    category: 'flint',
    tintDark: 'rgba(253, 224, 71, 0.12)',
    tintLight: 'rgba(202, 138, 4, 0.12)',
    strokeDark: '#FDE047',
    strokeLight: '#A16207',
    description: 'Crown flint — light dispersion corrective glass',
    descriptionZh: '冕火石玻璃，轻度色散校正材料'
  },
  {
    id: 'N-F2',
    name: 'N-F2',
    catalog: 'SCHOTT',
    nd: 1.62004,
    vd: 36.37,
    nF: 1.63208,
    nC: 1.61503,
    category: 'flint',
    tintDark: 'rgba(251, 191, 36, 0.16)',
    tintLight: 'rgba(245, 158, 11, 0.15)',
    strokeDark: '#FBBF24',
    strokeLight: '#D97706',
    description: 'Classic flint glass — standard negative element in Cooke Triplets',
    descriptionZh: '经典火石玻璃，库克三片式中央负透镜标准材料'
  },
  {
    id: 'N-SF2',
    name: 'N-SF2',
    catalog: 'SCHOTT',
    nd: 1.64769,
    vd: 33.82,
    nF: 1.66122,
    nC: 1.64207,
    category: 'flint',
    tintDark: 'rgba(251, 146, 60, 0.16)',
    tintLight: 'rgba(234, 88, 12, 0.14)',
    strokeDark: '#FB923C',
    strokeLight: '#C2410C',
    description: 'Dense flint — widely paired with N-BK7 in achromatic doublets',
    descriptionZh: '重火石玻璃，常与 N-BK7 搭配消色差双合透镜'
  },
  {
    id: 'N-SF5',
    name: 'N-SF5',
    catalog: 'SCHOTT',
    nd: 1.6727,
    vd: 32.21,
    nF: 1.6875,
    nC: 1.66661,
    category: 'flint',
    tintDark: 'rgba(249, 115, 22, 0.17)',
    tintLight: 'rgba(234, 88, 12, 0.15)',
    strokeDark: '#F97316',
    strokeLight: '#EA580C',
    description: 'Classic Fraunhofer doublet dense flint (high dispersion)',
    descriptionZh: '经典夫琅和费消色差双合透镜重火石玻璃'
  },
  {
    id: 'N-SF6',
    name: 'N-SF6',
    catalog: 'SCHOTT',
    nd: 1.80518,
    vd: 25.36,
    nF: 1.8278,
    nC: 1.79609,
    category: 'flint',
    tintDark: 'rgba(244, 63, 94, 0.16)',
    tintLight: 'rgba(225, 29, 72, 0.14)',
    strokeDark: '#FB7185',
    strokeLight: '#BE123C',
    description: 'Very high-index dense flint for compact high-power elements',
    descriptionZh: '超高折射率重火石玻璃，适用于紧凑高光焦度镜片'
  },
  {
    id: 'N-SF11',
    name: 'N-SF11',
    catalog: 'SCHOTT',
    nd: 1.78472,
    vd: 25.76,
    nF: 1.80645,
    nC: 1.77599,
    category: 'flint',
    tintDark: 'rgba(244, 63, 94, 0.15)',
    tintLight: 'rgba(225, 29, 72, 0.14)',
    strokeDark: '#FDA4AF',
    strokeLight: '#E11D48',
    description: 'High-index flint — strong dispersion & compact curvature',
    descriptionZh: '高折射率重火石，强色散，常用于高速物镜校正'
  },
  {
    id: 'N-LASF9',
    name: 'N-LASF9',
    catalog: 'SCHOTT',
    nd: 1.85026,
    vd: 32.17,
    nF: 1.86894,
    nC: 1.8425,
    category: 'flint',
    tintDark: 'rgba(232, 121, 249, 0.16)',
    tintLight: 'rgba(192, 38, 211, 0.14)',
    strokeDark: '#E879F9',
    strokeLight: '#A21CAF',
    description: 'Lanthanum dense flint — extreme n_d = 1.85 for fast camera lenses',
    descriptionZh: '镧重火石，n_d 高达 1.85，常用于高阶摄影定焦镜头'
  },
  {
    id: 'PMMA',
    name: 'PMMA',
    catalog: 'POLYMER',
    nd: 1.49176,
    vd: 57.44,
    nF: 1.49776,
    nC: 1.4892,
    category: 'polymer',
    tintDark: 'rgba(148, 163, 184, 0.17)',
    tintLight: 'rgba(100, 116, 139, 0.15)',
    strokeDark: '#CBD5E1',
    strokeLight: '#475569',
    description: 'Optical acrylic polymer — lightweight moldable aspherics',
    descriptionZh: '光学亚克力树脂，轻量化且适合注塑非球面'
  },
  {
    id: 'POLYCARB',
    name: 'Polycarb',
    catalog: 'POLYMER',
    nd: 1.58547,
    vd: 29.91,
    nF: 1.59944,
    nC: 1.57986,
    category: 'polymer',
    tintDark: 'rgba(251, 146, 60, 0.14)',
    tintLight: 'rgba(180, 83, 9, 0.13)',
    strokeDark: '#FDBA74',
    strokeLight: '#9A3412',
    description: 'Optical polycarbonate — polymer flint-like dispersion',
    descriptionZh: '聚碳酸酯，具备类似火石玻璃的高色散特性'
  }
]

const GLASS_MAP = new Map<string, GlassEntry>(GLASS_CATALOG.map((g) => [g.id, g]))

export function getGlassEntry(id: string): GlassEntry {
  return GLASS_MAP.get(id) ?? GLASS_MAP.get('AIR')!
}

export function isGlassMedium(material: string): boolean {
  return material !== 'AIR' && material !== 'MIRROR'
}

/**
 * Exact Cauchy two-term dispersion calibrated to (nd, Vd) so (nd - 1)/(nF - nC) === Vd exactly.
 */
export function computeCauchyIndex(nd: number, vd: number, wavelength: WavelengthId): number {
  if (wavelength === 'd' || vd >= 900) return nd
  const invLamF2 = 1 / (WAVELENGTHS.F.nm * WAVELENGTHS.F.nm)
  const invLamD2 = 1 / (WAVELENGTHS.d.nm * WAVELENGTHS.d.nm)
  const invLamC2 = 1 / (WAVELENGTHS.C.nm * WAVELENGTHS.C.nm)
  const deltaN = (nd - 1) / Math.max(vd, 5)
  const B = deltaN / (invLamF2 - invLamC2)
  const invLam2 = wavelength === 'F' ? invLamF2 : invLamC2
  return nd + B * (invLam2 - invLamD2)
}

export function getRefractiveIndex(surface: OpticalSurface, wavelength: WavelengthId): number {
  if (surface.material === 'AIR' || surface.material === 'MIRROR') return 1.0
  if (surface.material === 'CUSTOM') {
    const nd = surface.customNd ?? 1.52
    const vd = surface.customVd ?? 58
    return computeCauchyIndex(nd, vd, wavelength)
  }
  const glass = getGlassEntry(surface.material)
  if (wavelength === 'F') return glass.nF
  if (wavelength === 'C') return glass.nC
  return glass.nd
}
