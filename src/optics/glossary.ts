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
  | 'mtf'

export interface OpticalConcept {
  id: ConceptId
  term: string
  termZh: string
  short: string
  shortZh: string
  analogy: string
  analogyZh: string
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
    analogy:
      'Like holding a magnifying glass in sunlight — focal length is how far behind the lens all the sunbeams gather into one tiny bright dot.',
    analogyZh:
      '就像在太阳下拿放大镜聚光——焦距就是太阳光汇聚成一个最亮小点时，纸片离镜片的距离。',
    explanation:
      'Distance from the rear principal plane of the lens system to its focal point. Shorter EFFL means stronger bending and wider field of view; longer EFFL magnifies distant objects like a telephoto lens.',
    explanationZh:
      '从镜头主平面到焦点的距离。焦距越短，光线弯折越剧烈、视野越广（广角）；焦距越长，放大倍率越高（长焦/望远镜）。',
    formula: '1/f ≈ (n − 1)(1/R₁ − 1/R₂)',
    tryIt: 'Drag Surface #1 Radius R closer to 0 (more curved) and watch EFFL get shorter!',
    tryItZh: '试着把镜面调得更弯（曲率半径变小），观察焦距实时变短！'
  },
  bfl: {
    id: 'bfl',
    term: 'BFL (Back Focal Length)',
    termZh: 'BFL（后截距）',
    short: 'Physical air clearance from the last glass surface to the focus.',
    shortZh: '从最后一片玻璃顶点到焦点的实际空间距离。',
    analogy:
      'Think of it as the empty room between the back of a magnifying glass and the paper screen where the sharp spot appears.',
    analogyZh:
      '把它想象成镜片背面到白纸（或视网膜、相机芯片）之间空出来的真实距离。',
    explanation:
      'Unlike EFFL (measured from an abstract principal plane), BFL tells engineers where to physically place the camera sensor or eyepiece behind the final glass surface.',
    explanationZh:
      '不同于从抽象主平面起算的 EFFL，BFL 是实打实的物理间隙——告诉我们相机传感器或眼睛视网膜应该放在镜片后方多少毫米处。',
    tryIt: 'Click "Auto-Focus" to snap the screen right onto the sharpest focus point.',
    tryItZh: '点击「自动对焦」，屏幕（IMG）会自动对齐最佳焦点。'
  },
  fnum: {
    id: 'fnum',
    term: 'F/# (F-Number)',
    termZh: 'F/#（光圈 F 数）',
    short: 'Ratio of focal length to aperture diameter — controls brightness & aberration difficulty.',
    shortZh: '焦距与入瞳直径之比，决定镜头进光量与设计难度。',
    analogy:
      'Like opening your eyes wide in the dark: a smaller F-number (F/1.5) is a huge window letting in tons of light, while F/8 is a tiny pinhole.',
    analogyZh:
      '就像在暗处睁大瞳孔：F 数越小（如 F/1.5）窗口越大、画面越亮；F 数越大窗口越窄、进光越少但画面更稳。',
    explanation:
      'A smaller F-number (like F/1.5) collects far more light ("fast lens") and creates shallower depth of field, but bends marginal rays steeply—making spherical aberration much harder to control.',
    explanationZh:
      'F 数越小（如 F/1.5 大光圈），进光量越大、背景虚化越强；但边缘光线弯折角度极大，球差会急剧恶化，因此高速大光圈镜头极难设计。',
    formula: 'F/# = EFFL / Entrance Pupil Diameter',
    tryIt: 'Make the light beam wider and watch F/# drop while the edge rays become harder to focus!',
    tryItZh: '调粗光束直径（入瞳 EPD），观察 F/# 变小时边缘光线球差如何迅速放大！'
  },
  rms: {
    id: 'rms',
    term: 'RMS Spot Radius (µm)',
    termZh: 'RMS 弥散斑半径（µm）',
    short: 'Average blur radius of all traced rays hitting the sensor — smaller means sharper.',
    shortZh: '所有光线打在传感器上的平均光斑半径，越小成像越锐利。',
    analogy:
      'Imagine throwing darts at a bullseye: RMS is the average spread of all darts. A tiny number (under 10 µm — thinner than a hair!) means a crystal-clear picture.',
    analogyZh:
      '想象向靶心投飞镖：RMS 就是所有飞镖散开的平均半径。数字越小（小于 10 µm，比一根头发丝细得多！）说明成像越清晰。',
    explanation:
      'Root-mean-square distance of every ray intersection from the spot centroid at the image plane. When RMS Spot drops below the Airy Disk radius, the lens is optically "diffraction-limited" (essentially perfect).',
    explanationZh:
      '衡量成像清晰度的核心指标：计算像面上所有光线落点到光斑中心的均方根距离。一旦小于艾里斑半径，就达到了物理极限的「衍射极限画质」。',
    tryIt: 'Click "Auto-Optimize" in the top bar and watch the blurry spot shrink to a pinpoint!',
    tryItZh: '点击顶栏「一键优化」，看模糊光斑瞬间收拢成一个锐利小点！'
  },
  airy: {
    id: 'airy',
    term: 'Airy Disk Radius (µm)',
    termZh: '艾里斑半径（衍射极限）',
    short: 'The fundamental physical sharpness limit set by the wave nature of light.',
    shortZh: '由光的波动衍射决定的物理清晰度天花板。',
    analogy:
      'Like ripples spreading out when water waves pass through a gap in a wall — because light is a wave, even a perfect lens makes a tiny glowing bullseye instead of a zero-size dot.',
    analogyZh:
      '就像水波穿过狭窄缺口会微微散开一样：因为光本质上是波，哪怕镜片造得 100% 完美，聚出来的光斑也存在一个极小的物理底线。',
    explanation:
      'Even a mathematically flawless lens cannot focus light to a zero-width point because light waves diffract through the circular aperture. Shown as the green dashed circle in the Spot Diagram.',
    explanationZh:
      '哪怕镜片几何形状 100% 完美，光波穿过圆形孔径也会发生衍射形成光斑。点列图中的绿色虚线圈就是艾里斑，光线全落入圈内即达物理极限。',
    formula: 'r_Airy = 1.22 × λ × (F/#)',
    tryIt: 'Try the Parabolic Mirror preset to see every ray land right inside the green Airy circle!',
    tryItZh: '试试「抛物面反射主镜」，观察所有光线完美落入绿色艾里斑虚线圈内！'
  },
  lca: {
    id: 'lca',
    term: 'LCA (Longitudinal Chromatic Aberration)',
    termZh: 'LCA（轴向色差 / 彩虹色边）',
    short: 'Focus distance gap between blue (F) and red (C) light.',
    shortZh: '蓝光（F 线）与红光（C 线）焦点沿光轴分开的距离。',
    analogy:
      'Glass acts like a mini rainbow prism: it bends blue light harder than red light, so blue focuses closer and red focuses farther, creating colorful halos.',
    analogyZh:
      '每块玻璃都像一块小三棱镜：它对蓝光“用力更猛”，所以蓝光提前聚焦、红光靠后聚焦，照片边缘就会冒出彩虹色边。',
    explanation:
      'Glass bends blue light more strongly than red light (dispersion), causing color fringing. Pairing a low-dispersion Crown positive lens with a high-dispersion Flint negative lens cancels LCA back to ~0 mm.',
    explanationZh:
      '玻璃对蓝光的折射率高于红光，导致单透镜蓝光偏早聚焦、红光偏晚聚焦（紫边/红边）。用低色散冕牌正透镜 + 高色散火石负透镜胶合即可把 LCA 消除到近乎 0。',
    formula: 'LCA = BFL(656 nm Red) − BFL(486 nm Blue)',
    tryIt: 'Compare the Rainbow Crystal lens (LCA > 2 mm) against the Star Telescope Doublet (LCA = 0.000 mm)!',
    tryItZh: '对比「彩虹水晶镜（LCA > 2 mm）」和「双合望远物镜（LCA = 0.000 mm）」的蓝红光路差别！'
  },
  lsa: {
    id: 'lsa',
    term: 'LSA (Longitudinal Spherical Aberration)',
    termZh: 'LSA（轴向球差 / 边缘跑焦）',
    short: 'Focus distance gap between edge (marginal) rays and center (paraxial) rays.',
    shortZh: '边缘光线与近轴中心光线焦点错开的距离。',
    analogy:
      'Like runners on a curved track who take a shortcut on the outer lane — rays hitting the steep outer rim of a round glass lens cross too early and miss the center focus.',
    analogyZh:
      '就像操场外道选手拐弯太急提前冲线：穿过普通球面镜最外圈的光线拐弯太猛，比中心光线更早交叉，导致图像像蒙了一层薄雾。',
    explanation:
      'Spherical surfaces bend outer edge rays too strongly, focusing them in front of center rays and creating a soft halo. You can reduce LSA by asymmetric lens bending, doublets, or aspheric conic surfaces.',
    explanationZh:
      '普通球面镜对边缘光线弯折过猛，使其比中心光线更早汇聚，导致画面发雾。可通过透镜弯曲、双合透镜或引入非球面系数 k 消除。',
    formula: 'LSA = z_marginal − z_paraxial',
    tryIt: 'Zoom into the focus of a single lens to see outer rays crossing ahead of the center rays.',
    tryItZh: '放大单透镜的焦点，就能亲眼看到最外圈光线比中心光线提前交叉！'
  },
  throughput: {
    id: 'throughput',
    term: 'Ray Throughput (%)',
    termZh: '光线通过率（%）',
    short: 'Percentage of launched rays that safely reach the image sensor.',
    shortZh: '成功穿过所有镜片并到达像面的光线比例。',
    analogy:
      'Like counting how many raindrops make it through a funnel into a bottle — if the lens is too small or too steep, rays spill outside or bounce back inside.',
    analogyZh:
      '就像统计有多少雨滴顺利穿过漏斗流进瓶子：如果镜框太小挡住了边缘光，或者玻璃太陡把光弹回去了，通过率就会下降。',
    explanation:
      'Rays are lost if they exceed a surface’s Semi-Diameter (vignetting/clipping) or hit glass at too steep an angle (Total Internal Reflection, marked with a crimson dot on the canvas).',
    explanationZh:
      '如果光线超出镜片半口径（渐晕遮拦）或入射角过大发生全内反射（TIR，画布上会标红点），光线就会中断无法成像。',
    tryIt: 'Shrink Semi-Diam below half the beam width to watch the lens rim block outer rays.',
    tryItZh: '把半口径调小于光束半径，就能观察镜框截断边缘光线。'
  },
  radius: {
    id: 'radius',
    term: 'Radius of Curvature R (mm)',
    termZh: '曲率半径 R（mm）',
    short: 'How curved the glass face is (∞ = flat; + curves right, − curves left).',
    shortZh: '镜面弯曲程度：∞ 为平面，正值向右凸，负值向左凹。',
    analogy:
      'Imagine cutting a slice off a giant glass soap bubble: a tiny bubble makes a strongly curved lens, while an infinitely huge bubble is completely flat like a windowpane.',
    analogyZh:
      '想象从一个玻璃泡泡上切下一片：泡泡越小，切下来的镜片越鼓、聚光越猛；泡泡无限大（∞）就是一块平平的窗户玻璃。',
    explanation:
      'Standard optical sign convention: R > 0 means the sphere’s center sits to the right (+z), so light hitting from the left sees a convex bulge. Smaller |R| means a steeper, stronger curve.',
    explanationZh:
      '遵循 Zemax 国际光学符号约定：R > 0 表示球心在右侧（对左入射光呈凸面），R < 0 表示球心在左侧。|R| 越小，镜面越弯、屈光力越强。',
    tryIt: 'Click ∞ to flatten a surface into a flat window, or curve it from concave to convex.',
    tryItZh: '点 ∞ 可一键变平，拖动弯度滑块可以从凹面平滑过渡到凸面。'
  },
  thickness: {
    id: 'thickness',
    term: 'Thickness / Spacing d (mm)',
    termZh: '厚度 / 间距 d（mm）',
    short: 'Axial distance along the optical axis to the next surface (or sensor).',
    shortZh: '当前表面顶点到下一个表面（或像面）的轴向距离。',
    analogy:
      'Inside glass, it is how chunky the lens is; in air, it is how far apart two lenses (or the movie screen) sit on the track.',
    analogyZh:
      '在玻璃里代表镜片有多厚；在空气里代表两块镜片之间（或镜片到屏幕之间）拉开了多远。',
    explanation:
      'Inside a glass material, thickness is the physical center thickness of the lens element. In air, it is the air gap between elements. On the final surface, it is the distance to the Image Plane (IMG).',
    explanationZh:
      '在玻璃介质后代表镜片中心厚度；在空气（Air）后代表镜片间距；最后一个表面的厚度代表到像面（IMG）的成像距离。',
    tryIt: 'On a mirror surface, thickness is negative because reflected light travels backward (−z)!',
    tryItZh: '注意：反射镜后的厚度为负值，因为反射光沿反方向向左折返！'
  },
  conic: {
    id: 'conic',
    term: 'Conic Constant k (Asphericity)',
    termZh: '二次曲面常数 k（非球面系数）',
    short: 'Deforms a sphere into an ellipse, parabola, or hyperbola to erase spherical aberration.',
    shortZh: '将球面微调为椭球、抛物面或双曲面，根除球差。',
    analogy:
      '0 is a round basketball shape; -1 is a parabola like a flashlight reflector or satellite dish that aims every parallel ray straight to one exact spot.',
    analogyZh:
      '0 像篮球一样的圆球面；-1 则是手电筒反光杯或卫星锅盖用的「抛物面」，能让所有平行光一分不差地聚到同一个点。',
    explanation:
      'k = 0 is a standard sphere (cheap to grind, has spherical aberration). k = −1 is an exact paraboloid (focuses parallel light with zero spherical aberration!). k < −1 is a hyperboloid.',
    explanationZh:
      'k = 0 是普通球面（好加工但有球差）；k = -1 是理想抛物面（天文望远镜主镜核心参数，完美消除平行光球差）；k < -1 是双曲面。',
    formula: 'z(r) = cr² / (1 + √(1 − (1 + k)c²r²))',
    tryIt: 'Try the Solar Cooker / Parabolic Mirror (k = −1) to watch spherical blur drop to 0.00 µm!',
    tryItZh: '试试「太阳灶 / 抛物面主镜（k = -1）」，亲眼看球差直接归零到 0.00 µm！'
  },
  stop: {
    id: 'stop',
    term: 'Aperture Stop (STOP)',
    termZh: '孔径光阑（STOP）',
    short: 'The physical iris diaphragm that limits the light cone and anchors off-axis rays.',
    shortZh: '限制光束粗细、决定视场主光线锚点的“相机光圈”。',
    analogy:
      'Just like the colored iris around your pupil that opens and closes to control how much light enters your eye!',
    analogyZh:
      '就像你眼睛里的瞳孔光圈，自动张大或缩小来控制有多少光线可以进入镜头！',
    explanation:
      'Every real lens has one Aperture Stop (like camera iris blades). Moving the Stop between elements dramatically changes off-axis aberrations like coma, astigmatism, and distortion.',
    explanationZh:
      '类似相机镜头里的光圈叶片。在库克三片式等广角镜头中，把光阑放在对称中位能极大抵消彗差、像散与畸变。',
    tryIt: 'Load the Cooke Triplet preset and click "Stop" on different surfaces to see slanted rays pivot!',
    tryItZh: '加载「库克三片式」预设，切换不同表面的 Stop，观察斜入射光束如何绕光阑旋转！'
  },
  epd: {
    id: 'epd',
    term: 'Entrance Pupil Diameter (EPD)',
    termZh: '入瞳直径（EPD / 光束宽度）',
    short: 'Diameter of the incoming parallel light beam entering the optical system.',
    shortZh: '进入光学系统的入射光束直径（决定通光口径）。',
    analogy:
      'Think of it as how wide the flashlight beam is: a skinny laser pointer hits only the easy center of the glass, while a wide sunbeam tests the tricky curved edges too.',
    analogyZh:
      '可以理解为入射手电筒光束有多粗：细激光只照镜片正中心，粗光束则会同时考验镜片最边缘的聚焦本领。',
    explanation:
      'Increasing EPD lets more light into the lens (lower F/#), which brightens the image and shrinks the Airy diffraction disk, but exposes outer zones of the lens where aberrations grow cubically.',
    explanationZh:
      '增大入瞳直径可降低 F 数、缩小艾里斑、提高亮度；但边缘区域像差会随口径的三次方急剧增长。',
    tryIt: 'Slide Beam Width from 10 mm up to 35 mm and watch how much harder the edges are to focus.',
    tryItZh: '把光束宽度从 10 mm 拖到 35 mm，看看光斑大小的变化！'
  },
  field: {
    id: 'field',
    term: 'Field Angle (θ)',
    termZh: '视场角（光线倾斜角度）',
    short: 'Off-axis incoming light angle from objects away from the center of the image.',
    shortZh: '来自画面边缘物体的斜入射光线与光轴之间的夹角。',
    analogy:
      '0° is a star straight ahead of your telescope; 10° is a tree off to the side of your camera view — slanted rays land higher or lower on the screen.',
    analogyZh:
      '0° 是正前方的星星；10° 是偏在画面一侧的大树——斜着射进来的光会落在屏幕上偏上或偏下的位置。',
    explanation:
      '0° represents a point at the exact center of the photo. Adding off-axis fields (e.g. 7° or 14°) reveals off-axis aberrations—coma, astigmatism, field curvature, and vignetting—that on-axis rays alone never show.',
    explanationZh:
      '0° 对应画面正中心物体；加入离轴视场（如 7°、14° 或对称 ±10°）后，就能看到仅靠轴上光线看不出来的彗差、像散、场曲与渐晕。',
    formula: "Image Height  h' ≈ EFFL × tan(θ)",
    tryIt: 'Click "0° / 7° / 14°" and see slanted rays hit different heights on the sensor!',
    tryItZh: '点一下「0° / 7° / 14°」或「5°」，看斜射光束打在屏幕的不同高度上！'
  },
  fraunhofer: {
    id: 'fraunhofer',
    term: 'Fraunhofer Spectral Lines (F, d, C)',
    termZh: '夫琅和费标准谱线（蓝 F / 黄 d / 红 C）',
    short: 'The three standard wavelengths optics engineers use to measure color dispersion.',
    shortZh: '光学工程衡量色散与消色差的三大国际标准波长。',
    analogy:
      'White sunlight is secretly a bundle of rainbow colors traveling together — we trace Blue (F), Yellow (d), and Red (C) rays so you can see whenever glass splits them apart!',
    analogyZh:
      '白色太阳光其实藏着红橙黄绿蓝靛紫——我们同时追踪蓝（F）、黄（d）、红（C）三条代表色光，一经过玻璃就能看清它们怎么分家！',
    explanation:
      'F-line (486.1 nm, cyan-blue Hydrogen line), d-line (587.6 nm, yellow Helium reference), and C-line (656.3 nm, red Hydrogen line). Overlapping F+d+C renders as white light on the dark bench until glass dispersion separates them!',
    explanationZh:
      'F 线（486.1 nm 蓝光）、d 线（587.6 nm 黄光基准）与 C 线（656.3 nm 红光）。暗室模式下三色共线混合为白光，一旦经棱镜/镜片色散即分离显现三色！',
    tryIt: 'Toggle F, d, or C on and off to follow a single color or watch all three race through glass.',
    tryItZh: '点击右上角 F / d / C 按钮可单独查看单色光路或开启三色全光谱对比。'
  },
  abbe: {
    id: 'abbe',
    term: 'Abbe Glass Map (n_d vs V_d)',
    termZh: '阿贝玻璃图（折射率 n_d 与阿贝数 V_d）',
    short: 'The periodic table of optical glass: high V_d = low color spread (Crown), low V_d = high color spread (Flint).',
    shortZh: '光学玻璃的“元素周期表”：阿贝数 Vd 越高色散越低（冕牌），越低色散越强（火石）。',
    analogy:
      'Think of Abbe number as a glass’s "anti-rainbow score": Fluorite (95) barely splits rainbows at all, while Dense Flint (25) sparkles with huge rainbow fire like crystal jewelry!',
    analogyZh:
      '把阿贝数当成玻璃的「抗彩虹分数」：萤石（95 分）几乎不出彩虹边，而重火石（25 分）像水晶吊坠一样特别爱散出强烈彩虹！',
    explanation:
      'By convention, the horizontal Abbe number axis runs backwards (100 → 20). Left side holds low-dispersion Crown & Fluorite ED glasses (N-BK7, CaF2); right side holds high-dispersion Flint glasses (N-SF5, N-SF11).',
    explanationZh:
      '行业习惯横轴 Vd 从左到右递减（100 → 20）：左侧是低色散的冕牌/萤石玻璃（如 N-BK7、CaF2），右侧是高色散火石玻璃（如 N-SF5）。左右配对正负透镜即可消色差！',
    formula: 'V_d = (n_d − 1) / (n_F − n_C)',
    tryIt: 'Open the Abbe Glass Map tab below and click any glass dot to swap your lens material live!',
    tryItZh: '切到下方「阿贝玻璃图」标签，直接点击任意玻璃圆点即可实时给镜片换材料！'
  },
  spotDiagram: {
    id: 'spotDiagram',
    term: 'Spot Diagram',
    termZh: '点列图（显微镜看光斑）',
    short: 'Microscope view of where a grid of rays hits the camera sensor (in micrometers).',
    shortZh: '显微镜视角下的像面光线落点分布图（单位：微米 µm）。',
    analogy:
      'Like looking at the glowing sunlight dot on paper through a super microscope — every dot is where one ray landed!',
    analogyZh:
      '就像拿一台超级显微镜近看白纸上的聚光点——图里每一个彩色小点都是一条光线真正打中的位置！',
    explanation:
      'Traces a dense 2D circular pupil grid of rays through the lens and plots their exact landing positions at the image plane. Tighter clusters inside the green dashed Airy disk mean crisper images.',
    explanationZh:
      '从圆形入瞳均匀发射密集 3D 光线网格，记录每条光线打在传感器上的微米级落点。落点越紧凑并收进绿色虚线艾里斑内，镜头越锐利。',
    tryIt: 'Watch the blue/yellow/red rings shrink as you slide the screen distance or optimize.',
    tryItZh: '拖动屏幕位置或运行优化时，紧盯点列图里三色光环向中心急剧收缩的过程！'
  },
  rayFan: {
    id: 'rayFan',
    term: 'Transverse Ray Aberration Fan',
    termZh: '横向像差曲线（Ray Fan）',
    short: 'Plots how far each ray misses the ideal focus across the lens aperture.',
    shortZh: '展示从镜片中心到边缘每条光线偏离理想焦点的微米误差。',
    analogy:
      'Like a report card for every ray from the bottom edge to the top edge of the lens: a flat straight line across zero means every single ray scored 100%!',
    analogyZh:
      '就像给镜片从下边缘到上边缘每一条光线打的「成绩单」：贴着中间零线拉成一条直线说明全部满分，弯成 S 形说明边缘光线跑偏了！',
    explanation:
      'Horizontal axis is normalized pupil height (−1 bottom edge to +1 top edge); vertical axis is transverse error Δy (µm). A perfectly flat horizontal line along 0 means zero aberration; an S-curve signals classic spherical aberration!',
    explanationZh:
      '横轴为归一化入瞳位置（-1 到 +1），纵轴为光线落点偏差 Δy。完全贴紧水平零线代表零像差；典型的「S 形三次曲线」就是教科书级球差特征！',
    tryIt: 'Compare the Magnifying Glass (big S-curve) against the Parabolic Mirror (perfect flat zero line).',
    tryItZh: '对比「放大镜（标准 S 形球差曲线）」和「抛物面主镜（完美水平零线）」！'
  },
  mtf: {
    id: 'mtf',
    term: 'MTF (Modulation Transfer Function)',
    termZh: 'MTF（调制传递函数 / 锐度曲线）',
    short: 'How well the lens preserves fine contrast (0%–100%) across spatial frequencies (lp/mm).',
    shortZh: '衡量镜头把不同粗细黑白条纹（线对/毫米 lp/mm）清晰还原出来的对比度保留率。',
    analogy:
      'Think of looking at a shirt with finer and finer pinstripes: MTF tells you what percentage of sharp black-and-white contrast survives before the stripes blur into flat gray.',
    analogyZh:
      '就像看一件条纹越来越密的黑白细条纹衬衫：MTF 曲线告诉你条纹从粗到细时，镜头还能保留多少黑白反差，跌到 0 就彻底糊成一片灰。',
    explanation:
      'OpticBench computes a polychromatic diffraction-bounded geometric MTF directly from the 3D ray-traced spot PSF Fourier transform multiplied by the circular-aperture diffraction limit. Solid curves show Tangential (T) contrast; dashed curves show Sagittal (S) contrast per field.',
    explanationZh:
      'OpticBench 直接对 3D 实追迹点列图做傅里叶变换并叠加圆形光阑衍射极限，生成各视场的子午（T，实线）与弧矢（S，虚线）MTF 曲线。30–50 lp/mm 处曲线越高，代表成像越锐利。',
    formula: 'MTF(ν) ≈ MTF_diff(ν) × |FT{PSF_geo}(ν)|,  ν_c = 1 / (λ · F/#)',
    tryIt: 'Compare MTF @ 50 lp/mm before and after clicking Auto-Optimize or adding an off-axis field!',
    tryItZh: '试试在添加离轴视场或点击「自动优化」前后，观察 50 lp/mm 处的 MTF 对比度变化！'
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
  'mtf',
  'throughput'
]
