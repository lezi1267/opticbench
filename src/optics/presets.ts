import { OpticalPrescription } from './types'

/**
 * 5 textbook public optical lens prescriptions with verified physical dimensions (mm).
 * All prescriptions use real Schott / public optical glass specifications.
 */
export const PRESET_LENSES: OpticalPrescription[] = [
  {
    id: 'achromatic-doublet',
    title: 'Fraunhofer Achromatic Doublet (F/4)',
    titleZh: '夫琅和费消色差双合透镜（F/4）',
    description:
      'Classic cemented N-BK7 crown + N-SF5 flint doublet at 100 mm focal length. Brings Fraunhofer F (blue) and C (red) wavelengths to a common focus while dramatically cutting spherical aberration.',
    descriptionZh:
      '经典胶合 N-BK7 冕牌 + N-SF5 火石消色差物镜（焦距 100 mm）。让蓝光（F 线）与红光（C 线）重合聚焦，同时大幅压低球差。',
    category: 'doublet',
    source: {
      entrancePupilDiameter: 25,
      fieldAnglesDeg: [0],
      rayCount: 9,
      activeWavelengths: ['F', 'd', 'C']
    },
    surfaces: [
      {
        id: 's1',
        label: 'Crown Front',
        radius: 58.236,
        thickness: 6.0,
        semiDiameter: 16,
        conic: 0,
        material: 'N-BK7',
        isStop: true,
        varRadius: true
      },
      {
        id: 's2',
        label: 'Cemented Interface',
        radius: -44.059,
        thickness: 2.5,
        semiDiameter: 16,
        conic: 0,
        material: 'N-SF5',
        varRadius: true
      },
      {
        id: 's3',
        label: 'Flint Rear',
        radius: -141.762,
        thickness: 95.807,
        semiDiameter: 16,
        conic: 0,
        material: 'AIR',
        varRadius: true,
        varThickness: true
      }
    ]
  },
  {
    id: 'bk7-singlet',
    title: 'N-BK7 Biconvex Singlet (F/4)',
    titleZh: 'N-BK7 双凸单透镜（F/4）',
    description:
      'Simple symmetric N-BK7 singlet (EFFL ≈ 100 mm). Clearly demonstrates both spherical aberration (marginal rays focus short) and chromatic dispersion (blue focuses ahead of red).',
    descriptionZh:
      '经典对称 N-BK7 单凸透镜（焦距约 100 mm），可直观观察球差（边缘光线偏早汇聚）与轴向色差（蓝光比红光更早聚焦）。',
    category: 'singlet',
    source: {
      entrancePupilDiameter: 25,
      fieldAnglesDeg: [0],
      rayCount: 9,
      activeWavelengths: ['F', 'd', 'C']
    },
    surfaces: [
      {
        id: 's1',
        label: 'Front Surface',
        radius: 102.0,
        thickness: 6.0,
        semiDiameter: 16,
        conic: 0,
        material: 'N-BK7',
        isStop: true,
        varRadius: true
      },
      {
        id: 's2',
        label: 'Rear Surface',
        radius: -102.0,
        thickness: 97.6,
        semiDiameter: 16,
        conic: 0,
        material: 'AIR',
        varRadius: true,
        varThickness: true
      }
    ]
  },
  {
    id: 'cooke-triplet',
    title: 'Cooke Triplet Wide-Field (50 mm, ±12°)',
    titleZh: '库克三片式广角镜头（50 mm, ±12°）',
    description:
      'H. Dennis Taylor’s landmark 1893 3-element photographic objective (N-SK16 / N-F2 / N-SK16) correcting all five Seidel aberrations plus chromatic color across wide fields.',
    descriptionZh:
      '丹尼斯·泰勒 1893 年经典三片式摄影物镜（N-SK16 / N-F2 / N-SK16），以最少三片玻璃平衡五种初级赛德尔像差与宽视场像质。',
    category: 'triplet',
    source: {
      entrancePupilDiameter: 14,
      fieldAnglesDeg: [0, 12],
      rayCount: 7,
      activeWavelengths: ['F', 'd', 'C']
    },
    surfaces: [
      {
        id: 's1',
        label: 'Front Crown +',
        radius: 20.933,
        thickness: 4.2,
        semiDiameter: 10.5,
        conic: 0,
        material: 'N-SK16',
        varRadius: true
      },
      {
        id: 's2',
        label: 'Front Air Gap',
        radius: 100.357,
        thickness: 5.82,
        semiDiameter: 10.5,
        conic: 0,
        material: 'AIR',
        varRadius: true,
        varThickness: true
      },
      {
        id: 's3',
        label: 'Center Flint −',
        radius: -26.63,
        thickness: 1.2,
        semiDiameter: 8.5,
        conic: 0,
        material: 'N-F2',
        varRadius: true
      },
      {
        id: 's4',
        label: 'Aperture Stop',
        radius: 17.818,
        thickness: 3.384,
        semiDiameter: 8.5,
        conic: 0,
        material: 'AIR',
        isStop: true,
        varRadius: true,
        varThickness: true
      },
      {
        id: 's5',
        label: 'Rear Crown +',
        radius: 35.242,
        thickness: 4.4,
        semiDiameter: 9.5,
        conic: 0,
        material: 'N-SK16',
        varRadius: true
      },
      {
        id: 's6',
        label: 'Rear Vertex',
        radius: -20.412,
        thickness: 43.272,
        semiDiameter: 9.5,
        conic: 0,
        material: 'AIR',
        varRadius: true,
        varThickness: true
      }
    ]
  },
  {
    id: 'aspheric-fast',
    title: 'Fast Aspheric Condenser (F/1.5)',
    titleZh: '大口径非球面透镜（F/1.5）',
    description:
      'High-speed N-LAK9 aspheric meniscus (EFFL 60 mm, k ≈ -0.35) collapsing F/1.5 monochromatic spherical aberration to near zero (|LSA| < 0.02 mm).',
    descriptionZh:
      '采用高折射率 N-LAK9 玻璃与精确收敛非球面系数（焦距 60 mm, k ≈ -0.35），将 F/1.5 大口径剧烈球差压至接近零（|LSA| < 0.02 mm）。',
    category: 'singlet',
    source: {
      entrancePupilDiameter: 40,
      fieldAnglesDeg: [0],
      rayCount: 11,
      activeWavelengths: ['F', 'd', 'C']
    },
    surfaces: [
      {
        id: 's1',
        label: 'Aspheric Front',
        radius: 26.667,
        thickness: 12.0,
        semiDiameter: 24,
        conic: -0.3513,
        material: 'N-LAK9',
        isStop: true,
        varRadius: true,
        varConic: true
      },
      {
        id: 's2',
        label: 'Meniscus Rear',
        radius: 60.949,
        thickness: 48.865,
        semiDiameter: 24,
        conic: 0,
        material: 'AIR',
        varRadius: true,
        varThickness: true
      }
    ]
  },
  {
    id: 'parabolic-telescope',
    title: 'Parabolic Primary Mirror (F/3)',
    titleZh: '抛物面反射望远镜主镜（F/3）',
    description:
      'Pure reflective parabolic primary (R = -240 mm, k = -1). Demonstrates exact zero chromatic aberration and exact zero on-axis spherical aberration for astronomical imaging.',
    descriptionZh:
      '经典天文抛物面主镜（R = -240 mm, k = -1），实现真正的零色差与零轴上球差完美聚焦。',
    category: 'mirror',
    source: {
      entrancePupilDiameter: 40,
      fieldAnglesDeg: [0],
      rayCount: 11,
      activeWavelengths: ['F', 'd', 'C']
    },
    surfaces: [
      {
        id: 's1',
        label: 'Parabolic Primary',
        radius: -240.0,
        thickness: -120.0,
        semiDiameter: 26,
        conic: -1.0,
        material: 'MIRROR',
        isStop: true,
        varRadius: true,
        varThickness: true,
        varConic: true
      }
    ]
  }
]

/**
 * Everyday K-12 science & classroom optical presets (100% real 3D Snell physics, zero cartoons).
 */
export const K12_PRESETS: OpticalPrescription[] = [
  {
    id: 'magnifying-glass',
    title: 'Magnifying Glass (Sunlight Focus)',
    titleZh: '放大镜聚太阳光（凸透镜聚焦）',
    description:
      'Classic thick convex glass lens (N-BK7). Slide the screen closer to ~60 mm to gather parallel sunlight into a blazing hot pinpoint.',
    descriptionZh:
      '生活中最常见的厚凸透镜（N-BK7 玻璃）。把屏幕滑到约 60 mm 处，就能把平行太阳光汇聚成一个发烫的小亮点！',
    category: 'singlet',
    source: {
      entrancePupilDiameter: 26,
      fieldAnglesDeg: [0],
      rayCount: 9,
      activeWavelengths: ['F', 'd', 'C']
    },
    surfaces: [
      {
        id: 'mg-1',
        label: 'Magnifier Front',
        radius: 65,
        thickness: 10,
        semiDiameter: 18,
        conic: 0,
        material: 'N-BK7',
        isStop: true,
        varRadius: true
      },
      {
        id: 'mg-2',
        label: 'Magnifier Rear',
        radius: -65,
        thickness: 76,
        semiDiameter: 18,
        conic: 0,
        material: 'AIR',
        varRadius: true,
        varThickness: true
      }
    ]
  },
  {
    id: 'myopia-eye',
    title: 'Nearsighted Eye & Concave Glasses',
    titleZh: '近视眼与凹透镜眼镜矫正',
    description:
      'Classroom eye model (2x scale). Without glasses, distant light focuses 9 mm in front of the retina (blurry). Put on concave glasses to push focus right onto the retina!',
    descriptionZh:
      '2 倍放大眼球教学模型：不戴眼镜时，远处光线提前聚在视网膜前方约 9 mm（看东西模糊）；戴上凹透镜眼镜后，光线微微发散再聚焦，清晰点正好落回视网膜！',
    category: 'custom',
    source: {
      entrancePupilDiameter: 16,
      fieldAnglesDeg: [0],
      rayCount: 9,
      activeWavelengths: ['F', 'd', 'C']
    },
    surfaces: [
      {
        id: 'eye-g1',
        label: 'Eyeglass Front',
        radius: null,
        thickness: 3,
        semiDiameter: 18,
        conic: 0,
        material: 'N-BK7',
        varRadius: false
      },
      {
        id: 'eye-g2',
        label: 'Eyeglass Rear',
        radius: null,
        thickness: 22,
        semiDiameter: 18,
        conic: 0,
        material: 'AIR',
        varRadius: true
      },
      {
        id: 'eye-c1',
        label: 'Eye Lens Front',
        radius: 36,
        thickness: 8,
        semiDiameter: 14,
        conic: 0,
        material: 'PMMA',
        isStop: true,
        varRadius: false
      },
      {
        id: 'eye-c2',
        label: 'Eye Lens Rear',
        radius: -36,
        thickness: 43.8,
        semiDiameter: 14,
        conic: 0,
        material: 'AIR',
        varRadius: false,
        varThickness: false
      }
    ]
  },
  {
    id: 'rainbow-crystal',
    title: 'Rainbow Crystal Lens (Color Dispersion)',
    titleZh: '彩虹水晶镜（为什么会产生彩虹色散）',
    description:
      'Ultra-high-dispersion dense flint glass (N-SF6, Vd = 25). Blue light bends dramatically harder than red light, visibly splitting colors by over 2 mm!',
    descriptionZh:
      '高色散重火石水晶玻璃（N-SF6，阿贝数 25）：玻璃对蓝光的弯折力远大于红光，蓝红焦点直接错开 2 mm 以上，肉眼就能看见彩虹分离原理！',
    category: 'singlet',
    source: {
      entrancePupilDiameter: 26,
      fieldAnglesDeg: [0],
      rayCount: 9,
      activeWavelengths: ['F', 'd', 'C']
    },
    surfaces: [
      {
        id: 'rb-1',
        label: 'Crystal Front',
        radius: 110,
        thickness: 10,
        semiDiameter: 18,
        conic: 0,
        material: 'N-SF6',
        isStop: true,
        varRadius: true
      },
      {
        id: 'rb-2',
        label: 'Crystal Rear',
        radius: -110,
        thickness: 65.5,
        semiDiameter: 18,
        conic: 0,
        material: 'AIR',
        varRadius: true,
        varThickness: true
      }
    ]
  }
]

export function isMyopiaEyeModel(p: OpticalPrescription): boolean {
  return p.id === 'myopia-eye' && p.surfaces.length >= 4 && p.surfaces[0].id === 'eye-g1'
}

export function isMyopiaGlassesWearing(p: OpticalPrescription): boolean {
  if (!isMyopiaEyeModel(p)) return false
  const rear = p.surfaces[1]
  return rear.radius !== null && rear.radius > 30 && rear.radius < 400
}

export function applyMyopiaGlasses(p: OpticalPrescription, wearGlasses: boolean): OpticalPrescription {
  const next = clonePrescription(p)
  if (next.surfaces.length >= 2) {
    next.surfaces[0].radius = null
    // Plano-concave N-BK7 lens: R2 = +76 mm (f ≈ -147 mm) shifts focus ~9 mm backward right onto the retina!
    next.surfaces[1].radius = wearGlasses ? 76 : null
  }
  return next
}

export function createBlankPrescription(): OpticalPrescription {
  return {
    id: `blank-${Date.now()}`,
    title: 'Blank Optical Bench',
    titleZh: '空白光学工作台',
    description: 'Clean empty optical rail with collimated beam ready for custom lenses, doublets, or mirrors.',
    descriptionZh: '干净的空白光学导轨，仅保留平行入射光束，可自由添加单透镜、双合透镜或反射镜。',
    category: 'custom',
    source: {
      entrancePupilDiameter: 24,
      fieldAnglesDeg: [0],
      rayCount: 9,
      activeWavelengths: ['F', 'd', 'C']
    },
    surfaces: [
      {
        id: `s-stop-${Date.now()}`,
        label: 'Aperture Stop',
        radius: null,
        thickness: 100,
        semiDiameter: 16,
        conic: 0,
        material: 'AIR',
        isStop: true,
        varRadius: false,
        varThickness: true
      }
    ]
  }
}

export function clonePrescription(p: OpticalPrescription): OpticalPrescription {
  return {
    ...p,
    source: {
      ...p.source,
      fieldAnglesDeg: [...p.source.fieldAnglesDeg],
      activeWavelengths: [...p.source.activeWavelengths]
    },
    surfaces: p.surfaces.map((s) => ({ ...s }))
  }
}
