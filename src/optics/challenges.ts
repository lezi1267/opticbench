import { OpticalMetrics, OpticalPrescription } from './types'

export interface ChallengeCriterion {
  id: string
  label: string
  labelZh: string
  evaluate: (metrics: OpticalMetrics, prescription: OpticalPrescription) => {
    passed: boolean
    currentText: string
    targetText: string
  }
}

export interface OpticalChallenge {
  id: string
  order: number
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
  difficultyZh: '入门' | '进阶' | '高阶'
  title: string
  titleZh: string
  summary: string
  summaryZh: string
  concept: string
  conceptZh: string
  hints: string[]
  hintsZh: string[]
  targetEffl: number
  minimizeLca?: boolean
  starter: OpticalPrescription
  criteria: ChallengeCriterion[]
}

function fmt(v: number | null, digits = 2, unit = ''): string {
  if (v === null || !Number.isFinite(v)) return '—'
  return `${v.toFixed(digits)}${unit}`
}

function fmtRms(rmsUm: number | null, digits = 1): string {
  if (rmsUm === null || !Number.isFinite(rmsUm)) return '—'
  return rmsUm >= 1000 ? `${(rmsUm / 1000).toFixed(2)} mm` : `${rmsUm.toFixed(digits)} µm`
}

export const OPTICAL_CHALLENGES: OpticalChallenge[] = [
  {
    id: 'lab-1-focus-finder',
    order: 1,
    difficulty: 'Beginner',
    difficultyZh: '入门',
    title: 'Lab 1: Focus Calibration',
    titleZh: '实验 1：单透镜焦距校准',
    summary:
      'Calibrate an out-of-focus N-BK7 singlet so its effective focal length hits 100 mm and rays focus cleanly on the image plane.',
    summaryZh:
      '调节失焦的 N-BK7 单透镜曲率与像距，使有效焦距达到 100 mm，并让光线在像面上清晰聚焦。',
    concept: 'Lensmaker’s Equation & Back Focal Length',
    conceptZh: '磨镜者公式与后截距（BFL）',
    hints: [
      'Lower curvature radii (stronger curve) shorten EFFL; larger radii lengthen EFFL.',
      'Click Surface #2 in the Lens Data Editor, then adjust Image Dist or click "Auto-Focus" next to it so rays focus cleanly on IMG.'
    ],
    hintsZh: [
      '减小曲率半径（镜面更弯）会缩短焦距，增大半径会拉长焦距。',
      '在右侧表格点击「面 2」，调节「像面距离」或点击像面距离旁的「自动对焦」，让像面落到最佳焦点处。'
    ],
    targetEffl: 100,
    starter: {
      id: 'lab-1-starter',
      title: 'Lab 1: Detuned N-BK7 Singlet',
      titleZh: '实验 1：失焦 N-BK7 单透镜',
      description: 'Detuned singlet waiting for focal calibration.',
      descriptionZh: '等待焦距校准的初始失焦单透镜。',
      category: 'singlet',
      source: {
        entrancePupilDiameter: 20,
        fieldAnglesDeg: [0],
        rayCount: 9,
        activeWavelengths: ['d']
      },
      surfaces: [
        {
          id: 's1',
          label: 'Front Surface',
          radius: 145,
          thickness: 5,
          semiDiameter: 14,
          conic: 0,
          material: 'N-BK7',
          isStop: true,
          varRadius: true
        },
        {
          id: 's2',
          label: 'Rear Surface',
          radius: -145,
          thickness: 115,
          semiDiameter: 14,
          conic: 0,
          material: 'AIR',
          varRadius: true,
          varThickness: true
        }
      ]
    },
    criteria: [
      {
        id: 'effl',
        label: 'Effective Focal Length',
        labelZh: '有效焦距 EFFL',
        evaluate: (m) => ({
          passed: m.effl !== null && Math.abs(m.effl - 100) <= 2.0,
          currentText: fmt(m.effl, 2, ' mm'),
          targetText: '100 ± 2.0 mm'
        })
      },
      {
        id: 'rms',
        label: 'RMS Spot',
        labelZh: 'RMS 光斑',
        evaluate: (m) => ({
          passed: m.rmsSpotUm < 90,
          currentText: fmtRms(m.rmsSpotUm, 1),
          targetText: '< 90 µm'
        })
      },
      {
        id: 'throughput',
        label: 'Unclipped Rays',
        labelZh: '光线通过率',
        evaluate: (m) => ({
          passed: m.throughputPct >= 95,
          currentText: `${m.throughputPct.toFixed(0)}%`,
          targetText: '≥ 95%'
        })
      }
    ]
  },
  {
    id: 'lab-2-spherical-bending',
    order: 2,
    difficulty: 'Beginner',
    difficultyZh: '入门',
    title: 'Lab 2: Bend Out Spherical Aberration',
    titleZh: '实验 2：透镜弯曲消球差',
    summary:
      'Keep focal length at 100 mm on a monochromatic F/4 N-BK7 singlet, but bend its front and rear curvatures asymmetrically (Coddington shape factor) to slash spherical aberration.',
    summaryZh:
      '保持 F/4 单色 N-BK7 单透镜焦距为 100 mm，通过非对称调节前后表面曲率（透镜弯曲因子）大幅压低球差。',
    concept: 'Coddington Shape Factor & Best-Form Singlet',
    conceptZh: '科丁顿弯曲因子与最佳形状单透镜',
    hints: [
      'A best-form singlet for an object at infinity is strongly curved on the front (~60 mm) and nearly flat on the rear (~-300 mm).',
      'Watch the marginal rays converge tightly as you shift bending power to the front face, then re-focus!'
    ],
    hintsZh: [
      '无穷远物距下的最佳单透镜形态通常是前表面更弯（约 60 mm）、后表面近乎平坦（约 -300 mm）。',
      '将屈光度更多分配到前表面并重新对焦，即可看到边缘光线球差显著收敛。'
    ],
    targetEffl: 100,
    starter: {
      id: 'lab-2-starter',
      title: 'Lab 2: Symmetric Singlet (High Spherical)',
      titleZh: '实验 2：对称单透镜（高球差）',
      description: 'Symmetric singlet with strong spherical aberration.',
      descriptionZh: '带有明显球差的对称结构单透镜。',
      category: 'singlet',
      source: {
        entrancePupilDiameter: 25,
        fieldAnglesDeg: [0],
        rayCount: 11,
        activeWavelengths: ['d']
      },
      surfaces: [
        {
          id: 's1',
          label: 'Front Surface',
          radius: 102,
          thickness: 6,
          semiDiameter: 16,
          conic: 0,
          material: 'N-BK7',
          isStop: true,
          varRadius: true
        },
        {
          id: 's2',
          label: 'Rear Surface',
          radius: -102,
          thickness: 96.5,
          semiDiameter: 16,
          conic: 0,
          material: 'AIR',
          varRadius: true,
          varThickness: true
        }
      ]
    },
    criteria: [
      {
        id: 'effl',
        label: 'Effective Focal Length',
        labelZh: '有效焦距 EFFL',
        evaluate: (m) => ({
          passed: m.effl !== null && Math.abs(m.effl - 100) <= 2.5,
          currentText: fmt(m.effl, 2, ' mm'),
          targetText: '100 ± 2.5 mm'
        })
      },
      {
        id: 'rms',
        label: 'Monochromatic RMS Spot',
        labelZh: '单色 RMS 光斑',
        evaluate: (m) => ({
          passed: m.rmsSpotUm < 50,
          currentText: fmtRms(m.rmsSpotUm, 1),
          targetText: '< 50 µm'
        })
      },
      {
        id: 'lsa',
        label: 'Longitudinal Spherical (|LSA|)',
        labelZh: '轴向球差 |LSA|',
        evaluate: (m) => ({
          passed: m.lsaMm !== null && Math.abs(m.lsaMm) < 1.6,
          currentText: fmt(m.lsaMm !== null ? Math.abs(m.lsaMm) : null, 2, ' mm'),
          targetText: '< 1.60 mm'
        })
      }
    ]
  },
  {
    id: 'lab-3-achromatic-doublet',
    order: 3,
    difficulty: 'Intermediate',
    difficultyZh: '进阶',
    title: 'Lab 3: Craft an Achromatic Doublet',
    titleZh: '实验 3：设计消色差双合透镜',
    summary:
      'Replace the second glass or tune the cemented Crown + Flint radii so red (C) and blue (F) wavelengths unite at the same focal plane (|LCA| < 0.15 mm).',
    summaryZh:
      '通过搭配高阿贝数冕牌玻璃与低阿贝数火石玻璃并调节三面曲率，使红光（C）与蓝光（F）焦距重合（|LCA| < 0.15 mm）。',
    concept: 'Achromatic Condition (φ₁/V₁ + φ₂/V₂ = 0)',
    conceptZh: '消色差条件（φ₁/V₁ + φ₂/V₂ = 0）',
    hints: [
      'Keep Surface 1 as a high-Abbe Crown (N-BK7, Vd = 64) and switch Surface 2 to a high-dispersion Flint (N-SF5, Vd = 32) on the Abbe Map!',
      'Make the cemented interface strongly negative (~ -45 mm) so the Flint element contributes negative power that cancels the Crown dispersion.'
    ],
    hintsZh: [
      '保留表面 1 为高阿贝数冕牌（N-BK7），在阿贝玻璃图上把表面 2 改为低阿贝数火石玻璃（如 N-SF5）！',
      '让胶合面曲率为较强的负半径（约 -45 mm），使火石负透镜抵消冕牌色散，再用自动优化微调。'
    ],
    targetEffl: 100,
    minimizeLca: true,
    starter: {
      id: 'lab-3-starter',
      title: 'Lab 3: Uncorrected Doublet',
      titleZh: '实验 3：未消色差双合透镜',
      description: 'Doublet made with two identical crowns — heavy chromatic split.',
      descriptionZh: '由两片普通冕牌玻璃组成的初始双合透镜，色差明显。',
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
          radius: 75,
          thickness: 6,
          semiDiameter: 16,
          conic: 0,
          material: 'N-BK7',
          isStop: true,
          varRadius: true
        },
        {
          id: 's2',
          label: 'Cemented Interface',
          radius: -70,
          thickness: 2.5,
          semiDiameter: 16,
          conic: 0,
          material: 'N-K5',
          varRadius: true
        },
        {
          id: 's3',
          label: 'Rear Surface',
          radius: -200,
          thickness: 96,
          semiDiameter: 16,
          conic: 0,
          material: 'AIR',
          varRadius: true,
          varThickness: true
        }
      ]
    },
    criteria: [
      {
        id: 'effl',
        label: 'Effective Focal Length',
        labelZh: '有效焦距 EFFL',
        evaluate: (m) => ({
          passed: m.effl !== null && Math.abs(m.effl - 100) <= 3.0,
          currentText: fmt(m.effl, 2, ' mm'),
          targetText: '100 ± 3.0 mm'
        })
      },
      {
        id: 'lca',
        label: 'Chromatic Shift |LCA| (F–C)',
        labelZh: '轴向色差 |LCA|',
        evaluate: (m) => ({
          passed: m.lcaMm !== null && Math.abs(m.lcaMm) < 0.15,
          currentText: fmt(m.lcaMm !== null ? Math.abs(m.lcaMm) : null, 3, ' mm'),
          targetText: '< 0.150 mm'
        })
      },
      {
        id: 'rms',
        label: 'Polychromatic RMS Spot',
        labelZh: '复色 RMS 光斑',
        evaluate: (m) => ({
          passed: m.rmsSpotUm < 35,
          currentText: fmtRms(m.rmsSpotUm, 1),
          targetText: '< 35 µm'
        })
      }
    ]
  },
  {
    id: 'lab-4-aspheric-fast',
    order: 4,
    difficulty: 'Intermediate',
    difficultyZh: '进阶',
    title: 'Lab 4: Aspheric F/1.5 Perfection',
    titleZh: '实验 4：F/1.5 非球面极限消像差',
    summary:
      'A spherical F/1.5 lens suffers catastrophic spherical aberration (>400 µm). Introduce a conic constant k on the front surface to achieve near-diffraction-limited focusing (< 8 µm).',
    summaryZh:
      '球面 F/1.5 大口径透镜存在严重球差（>400 µm）。给前表面引入非球面二次曲面系数 k，将单色光斑压缩至衍射级（< 8 µm）。',
    concept: 'Conic Constant (Ellipsoid / Paraboloid / Hyperboloid)',
    conceptZh: '非球面二次曲面常数 k 的波前校正',
    hints: [
      'Adjust Surface 1 conic constant k into negative territory (around -0.5 to -0.8).',
      'Fine-tune the image plane thickness after setting k to land on the exact caustic waist.'
    ],
    hintsZh: [
      '将表面 1 的二次曲面系数 k 调为负值（约 -0.5 至 -0.8 之间）。',
      '调整完 k 后微调后表面像距，即可看到焦斑锐减两个数量级。'
    ],
    targetEffl: 60,
    starter: {
      id: 'lab-4-starter',
      title: 'Lab 4: Spherical F/1.5 Singlet',
      titleZh: '实验 4：球面 F/1.5 大光圈单透镜',
      description: 'Fast spherical lens suffering massive spherical aberration.',
      descriptionZh: '存在严重球差的 F/1.5 球面大口径单透镜。',
      category: 'singlet',
      source: {
        entrancePupilDiameter: 40,
        fieldAnglesDeg: [0],
        rayCount: 11,
        activeWavelengths: ['d']
      },
      surfaces: [
        {
          id: 's1',
          label: 'Front Surface (Asphere)',
          radius: 46.8,
          thickness: 12,
          semiDiameter: 24,
          conic: 0,
          material: 'N-LAK9',
          isStop: true,
          varRadius: true,
          varConic: true
        },
        {
          id: 's2',
          label: 'Rear Surface',
          radius: -320,
          thickness: 52.5,
          semiDiameter: 24,
          conic: 0,
          material: 'AIR',
          varRadius: true,
          varThickness: true
        }
      ]
    },
    criteria: [
      {
        id: 'effl',
        label: 'Effective Focal Length',
        labelZh: '有效焦距 EFFL',
        evaluate: (m) => ({
          passed: m.effl !== null && Math.abs(m.effl - 60) <= 2.5,
          currentText: fmt(m.effl, 2, ' mm'),
          targetText: '60 ± 2.5 mm'
        })
      },
      {
        id: 'fnum',
        label: 'Fast Aperture (F/#)',
        labelZh: '大光圈 F 数',
        evaluate: (m) => ({
          passed: m.fNumber !== null && m.fNumber <= 1.6,
          currentText: m.fNumber !== null ? `F/${m.fNumber.toFixed(2)}` : '—',
          targetText: '≤ F/1.60'
        })
      },
      {
        id: 'rms',
        label: 'Diffraction-Grade RMS Spot',
        labelZh: '锐利焦点 RMS 光斑',
        evaluate: (m) => ({
          passed: m.rmsSpotUm < 8,
          currentText: fmtRms(m.rmsSpotUm, 2),
          targetText: '< 8.0 µm'
        })
      }
    ]
  },
  {
    id: 'lab-5-parabolic-mirror',
    order: 5,
    difficulty: 'Intermediate',
    difficultyZh: '进阶',
    title: 'Lab 5: Telescope Mirror Parabolization',
    titleZh: '实验 5：天文望远镜主镜抛物面化',
    summary:
      'Turn a spherical telescope mirror (k = 0) into a true diffraction-limited Newtonian parabolic primary at 120 mm focal length with zero chromatic aberration.',
    summaryZh:
      '把存在球差的球面反射主镜（k = 0）修磨为抛物面主镜，在 120 mm 焦距处实现零色差、零球差的理想星点成像。',
    concept: 'Parabolic Conic Reflection (k = −1)',
    conceptZh: '抛物面无球差反射原理（k = -1）',
    hints: [
      'A spherical mirror has f = -R/2, so R = -240 mm yields EFFL = 120 mm.',
      'Set conic constant k = -1.0 (exact paraboloid) and thickness = -120 mm (focus sits 120 mm left of the mirror).'
    ],
    hintsZh: [
      '球面镜焦距 f = -R/2，因此 R = -240 mm 对应有效焦距 120 mm。',
      '将二次曲面常数 k 设为 -1.0（理想抛物面），并将像距调至 -120 mm（主镜左侧 120 mm 处）。'
    ],
    targetEffl: 120,
    starter: {
      id: 'lab-5-starter',
      title: 'Lab 5: Spherical Telescope Mirror',
      titleZh: '实验 5：球面望远镜主镜',
      description: 'Spherical mirror showing noticeable marginal ray focus error.',
      descriptionZh: '边缘光线明显跑焦的球面反射主镜。',
      category: 'mirror',
      source: {
        entrancePupilDiameter: 48,
        fieldAnglesDeg: [0],
        rayCount: 11,
        activeWavelengths: ['F', 'd', 'C']
      },
      surfaces: [
        {
          id: 's1',
          label: 'Primary Mirror',
          radius: -270,
          thickness: -130,
          semiDiameter: 28,
          conic: 0,
          material: 'MIRROR',
          isStop: true,
          varRadius: true,
          varThickness: true,
          varConic: true
        }
      ]
    },
    criteria: [
      {
        id: 'effl',
        label: 'Focal Length',
        labelZh: '有效焦距 EFFL',
        evaluate: (m) => ({
          passed: m.effl !== null && Math.abs(m.effl - 120) <= 2.0,
          currentText: fmt(m.effl, 2, ' mm'),
          targetText: '120 ± 2.0 mm'
        })
      },
      {
        id: 'rms',
        label: 'Pinpoint RMS Spot',
        labelZh: '理想星点 RMS',
        evaluate: (m) => ({
          passed: m.rmsSpotUm < 1.0,
          currentText: fmtRms(m.rmsSpotUm, 3),
          targetText: '< 1.0 µm'
        })
      },
      {
        id: 'lca',
        label: 'Zero Chromatic Shift',
        labelZh: '零轴向色差',
        evaluate: (m) => ({
          passed: m.lcaMm !== null && Math.abs(m.lcaMm) < 0.001,
          currentText: fmt(m.lcaMm !== null ? Math.abs(m.lcaMm) : null, 4, ' mm'),
          targetText: '0.000 mm'
        })
      }
    ]
  },
  {
    id: 'lab-6-apochromat',
    order: 6,
    difficulty: 'Advanced',
    difficultyZh: '高阶',
    title: 'Lab 6: Fluorite Apochromat Mastery',
    titleZh: '实验 6：萤石复消色差极限挑战',
    summary:
      'Use anomalous-dispersion ED/Fluorite glass (CaF2 or N-FK51A) paired with N-KZFS4 short flint to drive longitudinal color below 0.04 mm and RMS spot below 14 µm at F/4.',
    summaryZh:
      '采用超低色散萤石玻璃（CaF2 或 N-FK51A）与短火石玻璃（N-KZFS4）搭配，将 F/4 物镜的色差压至 0.04 mm 以内、复色光斑压至 14 µm 以内。',
    concept: 'Secondary Spectrum & Anomalous Partial Dispersion',
    conceptZh: '二级光谱抑制与反常相对部分色散',
    hints: [
      'Swap Surface 1 to CaF2 or N-FK51A and Surface 2 to N-KZFS4 (or N-SF5) from the Abbe Glass Map.',
      'Mark all three radii and final thickness as Variables (V), then run Auto-Optimize with EFFL = 100 mm & Color Correction enabled!'
    ],
    hintsZh: [
      '在阿贝玻璃图上把表面 1 换成 CaF2 或 N-FK51A，把表面 2 换成 N-KZFS4（短火石）。',
      '勾选三面曲率与最后像距的变量（V），再执行自动优化即可逼近衍射极限！'
    ],
    targetEffl: 100,
    minimizeLca: true,
    starter: {
      id: 'lab-6-starter',
      title: 'Lab 6: Standard Achromat Baseline',
      titleZh: '实验 6：标准消色差基准物镜',
      description: 'Upgrade a classic doublet into a fluorite apochromat.',
      descriptionZh: '将经典消色差双合透镜升级为萤石复消色差物镜。',
      category: 'doublet',
      source: {
        entrancePupilDiameter: 25,
        fieldAnglesDeg: [0],
        rayCount: 11,
        activeWavelengths: ['F', 'd', 'C']
      },
      surfaces: [
        {
          id: 's1',
          label: 'ED / Crown Front',
          radius: 61.5,
          thickness: 8.5,
          semiDiameter: 16,
          conic: 0,
          material: 'N-BK7',
          isStop: true,
          varRadius: true
        },
        {
          id: 's2',
          label: 'Flint Interface',
          radius: -44.6,
          thickness: 2.5,
          semiDiameter: 16,
          conic: 0,
          material: 'N-SF5',
          varRadius: true
        },
        {
          id: 's3',
          label: 'Rear Surface',
          radius: -130.0,
          thickness: 95.3,
          semiDiameter: 16,
          conic: 0,
          material: 'AIR',
          varRadius: true,
          varThickness: true
        }
      ]
    },
    criteria: [
      {
        id: 'effl',
        label: 'Effective Focal Length',
        labelZh: '有效焦距 EFFL',
        evaluate: (m) => ({
          passed: m.effl !== null && Math.abs(m.effl - 100) <= 3.0,
          currentText: fmt(m.effl, 2, ' mm'),
          targetText: '100 ± 3.0 mm'
        })
      },
      {
        id: 'lca',
        label: 'Ultra-Low |LCA|',
        labelZh: '超低轴向色差 |LCA|',
        evaluate: (m) => ({
          passed: m.lcaMm !== null && Math.abs(m.lcaMm) < 0.04,
          currentText: fmt(m.lcaMm !== null ? Math.abs(m.lcaMm) : null, 4, ' mm'),
          targetText: '< 0.0400 mm'
        })
      },
      {
        id: 'rms',
        label: 'Polychromatic RMS Spot',
        labelZh: '复色 RMS 光斑',
        evaluate: (m) => ({
          passed: m.rmsSpotUm < 14,
          currentText: fmtRms(m.rmsSpotUm, 1),
          targetText: '< 14.0 µm'
        })
      }
    ]
  }
]

export function evaluateChallenge(
  challenge: OpticalChallenge,
  metrics: OpticalMetrics,
  prescription: OpticalPrescription
) {
  const results = challenge.criteria.map((c) => ({
    ...c,
    ...c.evaluate(metrics, prescription)
  }))
  const passedCount = results.filter((r) => r.passed).length
  return {
    results,
    passedCount,
    totalCount: results.length,
    completed: passedCount === results.length
  }
}
