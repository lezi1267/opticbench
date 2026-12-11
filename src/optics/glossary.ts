export type ConceptId =
  | 'effl'
  | 'bfl'
  | 'fnum'
  | 'rms'
  | 'airy'
  | 'lca'
  | 'lsa'
  | 'throughput'
  | 'radius'
  | 'thickness'
  | 'conic'
  | 'stop'
  | 'epd'
  | 'field'
  | 'fraunhofer'
  | 'abbe'
  | 'spotDiagram'
  | 'rayFan'

export interface OpticalConcept {
  id: ConceptId
  term: string
  termZh: string
  short: string
  shortZh: string
  explanation: string
  explanationZh: string
  formula?: string
  tryIt: string
  tryItZh: string
}

export const OPTICAL_CONCEPTS: Record<ConceptId, OpticalConcept> = {
  effl: {
    id: 'effl',
    term: 'EFFL (Effective Focal Length)',
    termZh: 'EFFL（有效焦距）',
    short: 'How strongly the lens bends parallel light to a focus.',
    shortZh: '衡量镜头把平行光汇聚到一点的“聚光能力”。',
    explanation:
      'Distance from the rear principal plane of the lens system to its focal point. Shorter EFFL means stronger bending and wider field of view; longer EFFL magnifies distant objects like a telephoto lens.',
    explanationZh:
      '从镜头主平面到焦点的距离。焦距越短，光线弯折越剧烈、视野越广（广角）；焦距越长，放大倍率越高（长焦/望远镜）。',
    formula: '1/f ≈ (n − 1)(1/R₁ − 1/R₂)',
    tryIt: 'Drag Surface #1 Radius R closer to 0 (more curved) and watch EFFL get shorter!',
    tryItZh: '试着把表面 #1 的曲率半径 R 调小（镜面更弯），观察 EFFL 实时变短！'
  },
  bfl: {
    id: 'bfl',
    term: 'BFL (Back Focal Length)',
    termZh: 'BFL（后截距）',
    short: 'Physical air clearance from the last glass surface to the focus.',
    shortZh: '从最后一片玻璃顶点到焦点的实际空间距离。',
    explanation:
      'Unlike EFFL (measured from an abstract principal plane), BFL tells engineers where to physically place the camera sensor or eyepiece behind the final glass surface.',
    explanationZh:
      '不同于从抽象主平面起算的 EFFL，BFL 是实打实的物理间隙——告诉工程师相机传感器或目镜应该放在镜片后方多少毫米处。',
    tryIt: 'Click "Auto-Focus" on the last surface to snap the IMG sensor plane right onto the focus.',
    tryItZh: '点击最后一个表面的「自动对焦」，传感器像面（IMG）会自动对齐最佳焦点。'
  },
  fnum: {
    id: 'fnum',
    term: 'F/# (F-Number)',
    termZh: 'F/#（光圈 F 数）',
    short: 'Ratio of focal length to aperture diameter — controls brightness & aberration difficulty.',
    shortZh: '焦距与入瞳直径之比，决定镜头进光量与设计难度。',
    explanation:
      'A smaller F-number (like F/1.5) collects far more light ("fast lens") and creates shallower depth of field, but bends marginal rays steeply—making spherical aberration much harder to control.',
    explanationZh:
      'F 数越小（如 F/1.5 大光圈），进光量越大、背景虚化越强；但边缘光线弯折角度极大，球差会急剧恶化，因此高速大光圈镜头极难设计。',
    formula: 'F/# = EFFL / Entrance Pupil Diameter',
    tryIt: 'Drag Entrance Pupil wider in Beam & Source and watch F/# drop while spherical aberration grows!',
    tryItZh: '调大「入瞳直径 EPD」，观察 F/# 变小（光圈变大）时边缘光线球差如何迅速放大！'
  },
  rms: {
    id: 'rms',
    term: 'RMS Spot Radius (µm)',
    termZh: 'RMS 弥散斑半径（µm）',
    short: 'Average blur radius of all traced rays hitting the sensor — smaller means sharper.',
    shortZh: '所有光线打在传感器上的平均光斑半径，越小成像越锐利。',
    explanation:
      'Root-mean-square distance of every ray intersection from the spot centroid at the image plane. When RMS Spot drops below the Airy Disk radius, the lens is optically "diffraction-limited" (essentially perfect).',
    explanationZh:
      '衡量成像清晰度的核心指标：计算像面上所有光线落点到光斑中心的均方根距离。一旦小于艾里斑半径，就达到了物理极限的「衍射极限画质」。',
    tryIt: 'Click "Auto-Optimize" in the top bar and watch RMS Spot collapse!',
    tryItZh: '点击顶栏「自动优化」，看 RMS 光斑如何瞬间压缩、虚线残影收拢成锐点！'
  },
  airy: {
    id: 'airy',
    term: 'Airy Disk Radius (µm)',
    termZh: '艾里斑半径（衍射极限）',
    short: 'The fundamental physical sharpness limit set by the wave nature of light.',
    shortZh: '由光的波动衍射决定的物理清晰度天花板。',
    explanation:
      'Even a mathematically flawless lens cannot focus light to a zero-width point because light waves diffract through the circular aperture. Shown as the green dashed circle in the Spot Diagram.',
    explanationZh:
      '哪怕镜片几何形状 100% 完美，光波穿过圆形孔径也会发生衍射形成光斑。点列图中的绿色虚线圈就是艾里斑，光线全落入圈内即达物理极限。',
    formula: 'r_Airy = 1.22 × λ × (F/#)',
    tryIt: 'Switch to the "Parabolic Primary Mirror" preset to see rays focus well inside the green Airy circle!',
    tryItZh: '切换到「抛物面反射主镜」预设，观察所有光线完美落入绿色艾里斑虚线圈内！'
  },
  lca: {
    id: 'lca',
    term: 'LCA (Longitudinal Chromatic Aberration)',
    termZh: 'LCA（轴向色差）',
    short: 'Focus distance gap between blue (F) and red (C) light.',
    shortZh: '蓝光（F 线）与红光（C 线）焦点沿光轴分开的距离。',
    explanation:
      'Glass bends blue light more strongly than red light (dispersion), causing color fringing. Pairing a low-dispersion Crown positive lens with a high-dispersion Flint negative lens cancels LCA back to ~0 mm.',
    explanationZh:
      '玻璃对蓝光的折射率高于红光，导致单透镜蓝光偏早聚焦、红光偏晚聚焦（紫边/红边）。用低色散冕牌正透镜 + 高色散火石负透镜胶合即可把 LCA 消除到近乎 0。',
    formula: 'LCA = BFL(656 nm Red) − BFL(486 nm Blue)',
    tryIt: 'Compare the N-BK7 Singlet (LCA ≈ 1.5 mm) against the Fraunhofer Achromatic Doublet (LCA ≈ 0.000 mm)!',
    tryItZh: '对比「N-BK7 单透镜（LCA ≈ 1.5 mm）」和「夫琅和费双合透镜（LCA ≈ 0.000 mm）」的区别！'
  },
  lsa: {
    id: 'lsa',
    term: 'LSA (Longitudinal Spherical Aberration)',
    termZh: 'LSA（轴向球差）',
    short: 'Focus distance gap between edge (marginal) rays and center (paraxial) rays.',
    shortZh: '边缘光线与近轴中心光线焦点错开的距离。',
    explanation:
      'Spherical surfaces bend outer edge rays too strongly, focusing them in front of center rays and creating a soft halo. You can reduce LSA by asymmetric lens bending, doublets, or aspheric conic surfaces.',
    explanationZh:
      '普通球面镜对边缘光线弯折过猛，使其比中心光线更早汇聚，导致画面发雾。可通过透镜弯曲、双合透镜或引入非球面系数 k 消除。',
    formula: 'LSA = z_marginal − z_paraxial',
    tryIt: 'Open Lab 2 or drag Conic k toward −0.6 on a fast singlet to see marginal rays lock onto the exact focus.',
    tryItZh: '在实验 2 调弯曲比例，或在非球面预设中调整二次曲面 k，即可亲眼看到边缘光线对齐中心焦点。'
  },
  throughput: {
    id: 'throughput',
    term: 'Ray Throughput (%)',
    termZh: '光线通过率（%）',
    short: 'Percentage of launched rays that safely reach the image sensor.',
    shortZh: '成功穿过所有镜片并到达像面的光线比例。',
    explanation:
      'Rays are lost if they exceed a surface’s Semi-Diameter (vignetting/clipping) or hit glass at too steep an angle (Total Internal Reflection, marked with a crimson dot on the canvas).',
    explanationZh:
      '如果光线超出镜片半口径（渐晕遮拦）或入射角过大发生全内反射（TIR，画布上会标红点），光线就会中断无法成像。',
    tryIt: 'Try shrinking Semi-Diam on Surface #1 below half the Entrance Pupil to see aperture clipping live.',
    tryItZh: '把表面 #1 的半口径调小于入瞳半径，即可观察镜框截断边缘光线。'
  },
  radius: {
    id: 'radius',
    term: 'Radius of Curvature R (mm)',
    termZh: '曲率半径 R（mm）',
    short: 'How curved the glass face is (∞ = flat; + curves right, − curves left).',
    shortZh: '镜面弯曲程度：∞ 为平面，正值向右凸，负值向左凹。',
    explanation:
      'Standard optical sign convention: R > 0 means the sphere’s center sits to the right (+z), so light hitting from the left sees a convex bulge. Smaller |R| means a steeper, stronger curve.',
    explanationZh:
      '遵循 Zemax 国际光学符号约定：R > 0 表示球心在右侧（对左入射光呈凸面），R < 0 表示球心在左侧。|R| 越小，镜面越弯、屈光力越强。',
    tryIt: 'Click ∞ to flatten a surface into a plano-convex lens, or scrub the slider smoothly past zero curvature.',
    tryItZh: '点 ∞ 按钮可一键设为平面（如平凸透镜），滑动条支持平滑跨过平面无跳变。'
  },
  thickness: {
    id: 'thickness',
    term: 'Thickness / Spacing d (mm)',
    termZh: '厚度 / 间距 d（mm）',
    short: 'Axial distance along the optical axis to the next surface (or sensor).',
    shortZh: '当前表面顶点到下一个表面（或像面）的轴向距离。',
    explanation:
      'Inside a glass material, thickness is the physical center thickness of the lens element. In air, it is the air gap between elements. On the final surface, it is the distance to the Image Plane (IMG).',
    explanationZh:
      '在玻璃介质后代表镜片中心厚度；在空气（Air）后代表镜片间距；最后一个表面的厚度代表到像面（IMG）的成像距离。',
    tryIt: 'On a mirror surface, thickness is negative because reflected light travels backward (−z)!',
    tryItZh: '注意：反射镜后的厚度为负值，因为反射光沿 -z 方向向左折返！'
  },
  conic: {
    id: 'conic',
    term: 'Conic Constant k (Asphericity)',
    termZh: '二次曲面常数 k（非球面系数）',
    short: 'Deforms a sphere into an ellipse, parabola, or hyperbola to erase spherical aberration.',
    shortZh: '将球面微调为椭球、抛物面或双曲面，根除球差。',
    explanation:
      'k = 0 is a standard sphere (cheap to grind, has spherical aberration). k = −1 is an exact paraboloid (focuses parallel light with zero spherical aberration!). k < −1 is a hyperboloid.',
    explanationZh:
      'k = 0 是普通球面（好加工但有球差）；k = -1 是理想抛物面（天文望远镜主镜核心参数，完美消除平行光球差）；k < -1 是双曲面。',
    formula: 'z(r) = cr² / (1 + √(1 − (1 + k)c²r²))',
    tryIt: 'Open Lab 4 or Lab 5 and set k = −1 on a telescope mirror to watch spherical aberration vanish to 0.00 µm!',
    tryItZh: '在实验 5 中把望远镜主镜的 k 设为 -1，即可亲眼见证球差直接清零到 0.00 µm！'
  },
  stop: {
    id: 'stop',
    term: 'Aperture Stop (STOP)',
    termZh: '孔径光阑（STOP）',
    short: 'The physical iris diaphragm that limits the light cone and anchors off-axis rays.',
    shortZh: '限制光束粗细、决定视场主光线锚点的“相机光圈”。',
    explanation:
      'Every real lens has one Aperture Stop (like camera iris blades). Moving the Stop between elements dramatically changes off-axis aberrations like coma, astigmatism, and distortion.',
    explanationZh:
      '类似相机镜头里的光圈叶片。在库克三片式等广角镜头中，把光阑放在对称中位能极大抵消彗差、像散与畸变。',
    tryIt: 'Load the Cooke Triplet preset and click "Stop" on different surfaces to see off-axis rays pivot!',
    tryItZh: '加载「库克三片式」预设，点击不同表面的 Stop 切换光阑位置，观察斜入射光束如何绕光阑旋转！'
  },
  epd: {
    id: 'epd',
    term: 'Entrance Pupil Diameter (EPD)',
    termZh: '入瞳直径（EPD）',
    short: 'Diameter of the incoming parallel light beam entering the optical system.',
    shortZh: '进入光学系统的入射光束直径（决定通光口径）。',
    explanation:
      'Increasing EPD lets more light into the lens (lower F/#), which brightens the image and shrinks the Airy diffraction disk, but exposes outer zones of the lens where aberrations grow cubically.',
    explanationZh:
      '增大入瞳直径可降低 F 数、缩小艾里斑、提高亮度；但边缘区域像差会随口径的三次方急剧增长。',
    tryIt: 'Slide Entrance Pupil from 10 mm up to 35 mm and watch the Spot Diagram bloom.',
    tryItZh: '把入瞳直径从 10 mm 拖到 35 mm，对比观察点列图与艾里斑的反向变化！'
  },
  field: {
    id: 'field',
    term: 'Field Angle (θ)',
    termZh: '视场角（Field Angle）',
    short: 'Off-axis incoming light angle from objects away from the center of the image.',
    shortZh: '来自画面边缘物体的斜入射光线与光轴之间的夹角。',
    explanation:
      '0° represents a point at the exact center of the photo. Adding off-axis fields (e.g. 7° or 14°) reveals off-axis aberrations—coma, astigmatism, field curvature, and vignetting—that on-axis rays alone never show.',
    explanationZh:
      '0° 对应画面正中心物体；加入离轴视场（如 7°、14° 或对称 ±10°）后，就能看到仅靠轴上光线看不出来的彗差、像散、场曲与渐晕，并可在点列图切换不同视场对比。',
    formula: "Image Height  h' ≈ EFFL × tan(θ)",
    tryIt: 'Click "0° / 7° / 14°" in Beam & Source, then compare On-Axis vs 14° in the Spot Diagram below!',
    tryItZh: '点击光源区的「0° / 7° / 14°」快捷视场，再在下方点列图切换 0° 与 14° 对比彗差和像散！'
  },
  fraunhofer: {
    id: 'fraunhofer',
    term: 'Fraunhofer Spectral Lines (F, d, C)',
    termZh: '夫琅和费标准谱线（F / d / C）',
    short: 'The three standard wavelengths optics engineers use to measure color dispersion.',
    shortZh: '光学工程衡量色散与消色差的三大国际标准波长。',
    explanation:
      'F-line (486.1 nm, cyan-blue Hydrogen line), d-line (587.6 nm, yellow Helium reference), and C-line (656.3 nm, red Hydrogen line). Overlapping F+d+C renders as white light on the dark bench until glass dispersion separates them!',
    explanationZh:
      'F 线（486.1 nm 蓝光）、d 线（587.6 nm 黄光基准）与 C 线（656.3 nm 红光）。暗室模式下三色共线混合为白光，一旦经棱镜/镜片色散即分离显现三色！',
    tryIt: 'Click F, d, or C toggles to isolate a single color or view full-spectrum dispersion.',
    tryItZh: '点击右上角 F / d / C 按钮可单独查看单色光路或开启三色全光谱对比。'
  },
  abbe: {
    id: 'abbe',
    term: 'Abbe Glass Map (n_d vs V_d)',
    termZh: '阿贝玻璃图（折射率 n_d 与阿贝数 V_d）',
    short: 'The periodic table of optical glass: high V_d = low color spread (Crown), low V_d = high color spread (Flint).',
    shortZh: '光学玻璃的“元素周期表”：阿贝数 Vd 越高色散越低（冕牌），越低色散越强（火石）。',
    explanation:
      'By convention, the horizontal Abbe number axis runs backwards (100 → 20). Left side holds low-dispersion Crown & Fluorite ED glasses (N-BK7, CaF2); right side holds high-dispersion Flint glasses (N-SF5, N-SF11).',
    explanationZh:
      '行业习惯横轴 Vd 从左到右递减（100 → 20）：左侧是低色散的冕牌/萤石玻璃（如 N-BK7、CaF2），右侧是高色散火石玻璃（如 N-SF5）。左右配对正负透镜即可消色差！',
    formula: 'V_d = (n_d − 1) / (n_F − n_C)',
    tryIt: 'Open the Abbe Glass Map tab below and click any glass dot to swap your selected lens surface live!',
    tryItZh: '切到下方「阿贝玻璃图」标签，直接点击任意玻璃圆点即可实时给当前镜片换材料！'
  },
  spotDiagram: {
    id: 'spotDiagram',
    term: 'Spot Diagram',
    termZh: '点列图（Spot Diagram）',
    short: 'Microscope view of where a grid of rays hits the camera sensor (in micrometers).',
    shortZh: '显微镜视角下的像面光线落点分布图（单位：微米 µm）。',
    explanation:
      'Traces a dense 2D circular pupil grid of rays through the lens and plots their exact landing positions at the image plane. Tighter clusters inside the green dashed Airy disk mean crisper images.',
    explanationZh:
      '从圆形入瞳均匀发射密集 3D 光线网格，记录每条光线打在传感器上的微米级落点。落点越紧凑并收进绿色虚线艾里斑内，镜头越锐利。',
    tryIt: 'Watch the blue/yellow/red rings shrink as you scrub Image Dist or run Auto-Optimize.',
    tryItZh: '拖动像距或运行自动优化时，紧盯点列图里三色光环向中心急剧收缩的过程！'
  },
  rayFan: {
    id: 'rayFan',
    term: 'Transverse Ray Aberration Fan',
    termZh: '横向像差曲线（Ray Fan）',
    short: 'Plots how far each ray misses the ideal focus across the lens aperture.',
    shortZh: '展示从镜片中心到边缘每条光线偏离理想焦点的微米误差。',
    explanation:
      'Horizontal axis is normalized pupil height (−1 bottom edge to +1 top edge); vertical axis is transverse error Δy (µm). A perfectly flat horizontal line along 0 means zero aberration; an S-curve signals classic spherical aberration!',
    explanationZh:
      '横轴为归一化入瞳位置（-1 到 +1），纵轴为光线落点偏差 Δy。完全贴紧水平零线代表零像差；典型的「S 形三次曲线」就是教科书级球差特征！',
    tryIt: 'Load the N-BK7 Singlet to see a textbook cubic S-curve, then compare with the Parabolic Mirror (flat zero line).',
    tryItZh: '加载「N-BK7 单透镜」可见标准 S 形球差曲线；再切到「抛物面主镜」会看到完美的水平零线！'
  }
}

export const GLOSSARY_ORDER: ConceptId[] = [
  'effl',
  'bfl',
  'fnum',
  'rms',
  'airy',
  'lca',
  'lsa',
  'radius',
  'thickness',
  'conic',
  'abbe',
  'fraunhofer',
  'stop',
  'epd',
  'field',
  'spotDiagram',
  'rayFan',
  'throughput'
]
