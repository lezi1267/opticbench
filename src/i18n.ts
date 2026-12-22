export type Locale = 'en' | 'zh'

export const COPY = {
  en: {
    appTagline: 'Browser Optical Ray-Tracing Lab',
    navWorkbench: 'Engineer Workbench',
    navExplore: 'Explore (K-12)',
    navLabs: 'Guided Labs',
    navGallery: 'Library & Presets',
    presets: 'Presets',
    newBlank: 'Blank Bench',
    autoOptimize: 'Auto-Optimize',
    autoFocus: 'Auto-Focus',
    guide: 'Guide',
    glossary: 'Concepts',
    shareExport: 'Share / Export',
    myDesigns: 'Saved',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    cloudConnected: 'Amplify Cloud',
    localSandbox: 'Local Sandbox',
    fitView: 'Fit',
    zoomFocus: 'Zoom Focus',
    ghostOn: 'Ghost On',
    ghostOff: 'Ghost Off',
    captureSnapshot: 'Snapshot',
    darkBench: 'Dark Bench',
    lightPaper: 'Lab Paper',
    metrics: {
      effl: 'EFFL',
      bfl: 'BFL',
      fnum: 'F/#',
      rms: 'RMS Spot',
      airy: 'Airy Disk',
      lca: 'LCA (F–C)',
      lsa: 'LSA',
      throughput: 'Throughput',
      diffractionLimited: 'Diffraction-Limited'
    },
    analysis: {
      spotDiagram: 'Spot Diagram',
      mtfCurve: 'MTF Curve',
      rayFan: 'Ray Fan',
      abbeMap: 'Abbe Glass Map',
      clickGlassHint: 'Click any glass to assign it to the selected surface',
      selectedSurface: 'Selected Surface',
      onAxis: 'On-Axis 0°',
      offAxis: 'Field'
    },
    editor: {
      sourceTitle: 'Beam & Source',
      epd: 'Entrance Pupil (mm)',
      rayCount: 'Rays / Fan',
      fieldMode: 'Field Angles',
      wavelengths: 'Fraunhofer Lines',
      surfacesTitle: 'Lens Data Editor',
      addSurface: 'Surface',
      addLens: 'Singlet',
      addDoublet: 'Doublet',
      addMirror: 'Mirror',
      radius: 'Radius R (mm)',
      planar: 'Planar ∞',
      thickness: 'Thickness d (mm)',
      imageDist: 'Image Dist (mm)',
      semiDiam: 'Semi-Diam (mm)',
      material: 'Glass / Medium',
      conic: 'Conic k',
      stop: 'Stop',
      varR: 'Var R',
      varT: 'Var d',
      varK: 'Var k',
      customNd: 'Index nd',
      customVd: 'Abbe Vd',
      removeSurface: 'Remove surface'
    },
    labs: {
      heading: 'Interactive Optical Design Labs',
      subtitle:
        'Master real-world lens design through 6 deterministic physics challenges. Tune curvatures, pair Crown & Flint glasses, or introduce aspherics — every criterion is verified live by exact Snell ray tracing.',
      startLab: 'Open in Workbench',
      continueLab: 'Practice Again',
      completed: 'Completed',
      inProgress: 'Not Passed',
      activeLab: 'Active Lab',
      exitLab: 'Exit Lab',
      resetLab: 'Reset Starter',
      showHints: 'Hints',
      hideHints: 'Hide Hints',
      missionPassed: 'All physics criteria passed!',
      saveProgress: 'Progress saved',
      criteriaProgress: 'Criteria Passed'
    },
    gallery: {
      heading: 'Community & Reference Optics Library',
      subtitle:
        'Explore community optical designs synced via AWS Amplify or inspect classic textbook objectives. Open any lens on your bench or fork it to experiment.',
      openBench: 'Inspect',
      forkRemix: 'Fork & Edit',
      publishMine: 'Publish Current Bench',
      forks: 'forks',
      cloudLive: 'Synced with AWS Amplify Cloud',
      localNote: 'Local offline mode — showing built-in references and browser-saved designs',
      emptyPublic: 'No community designs published yet. Share your current bench to publish the first one!'
    },
    drawer: {
      title: 'Saved Benches & Snapshots',
      saveCurrent: 'Save Current Lens',
      designName: 'Design title',
      designDesc: 'Brief optical notes (optional)',
      makePublic: 'Publish to Community Gallery & public share link',
      saveBtn: 'Save Design',
      saving: 'Saving...',
      snapshotsTitle: 'Before / After Snapshots',
      takeSnapshot: 'Capture Current State',
      compareGhost: 'Compare Ghost',
      stopGhost: 'Hide Ghost',
      load: 'Load',
      delete: 'Delete',
      publicBadge: 'Public',
      privateBadge: 'Private',
      emptyDesigns: 'No saved designs yet. Save your current optical bench above.',
      signInPrompt: 'Sign in to sync your saved optical designs, snapshots, and lab progress across devices.'
    },
    auth: {
      signInTitle: 'Sign In to OpticBench',
      signUpTitle: 'Create OpticBench Account',
      subtitleCloud: 'Sync your designs and lab progress across devices (powered by AWS Amplify).',
      subtitleLocal:
        'Running in local offline mode — your designs, snapshots, and lab progress are saved directly in this browser.',
      nameLabel: 'Display Name',
      emailLabel: 'Email',
      passwordLabel: 'Password (min 8 chars)',
      submitSignIn: 'Sign In',
      submitSignUp: 'Create Account',
      switchToSignUp: 'Need an account? Sign up',
      switchToSignIn: 'Already have an account? Sign in',
      working: 'Authenticating...'
    },
    share: {
      title: 'Share & Export Prescription',
      linkTitle: 'Instant Shareable Link',
      linkDescCloud: 'Cloud permalink (saved in AWS Amplify Cloud) or self-contained URL hash:',
      linkDescLocal: 'Self-contained optical prescription URL — opens identically in any browser:',
      copyLink: 'Copy Link',
      copied: 'Copied!',
      exportTitle: 'Engineering Exports',
      exportZmx: 'Zemax OpticStudio (.zmx)',
      exportCsv: 'Lens Data Table (.csv)',
      exportJson: 'OpticBench JSON (.json)',
      exportPng: 'Optical Layout Image (.png)',
      importJson: 'Import JSON Prescription'
    }
  },
  zh: {
    appTagline: '浏览器交互式光学实验室',
    navWorkbench: '工程工作台',
    navExplore: '探索模式（中小学）',
    navLabs: '闯关实验',
    navGallery: '预设库与社区方案',
    presets: '经典镜头',
    newBlank: '新建空白台',
    autoOptimize: '自动优化',
    autoFocus: '自动对焦',
    guide: '新手引导',
    glossary: '光学概念',
    shareExport: '分享 / 导出',
    myDesigns: '我的方案',
    signIn: '登录',
    signOut: '退出',
    cloudConnected: 'Amplify 云端',
    localSandbox: '本地沙箱',
    fitView: '自适应',
    zoomFocus: '放大焦点',
    ghostOn: '残影对比开',
    ghostOff: '残影对比关',
    captureSnapshot: '存快照',
    darkBench: '暗室台面',
    lightPaper: '亮色课堂',
    metrics: {
      effl: '有效焦距',
      bfl: '后截距',
      fnum: '光圈 F 数',
      rms: 'RMS 光斑',
      airy: '艾里斑半径',
      lca: '轴向色差',
      lsa: '轴向球差',
      throughput: '光线通过率',
      diffractionLimited: '衍射极限内'
    },
    analysis: {
      spotDiagram: '点列图',
      mtfCurve: 'MTF 曲线',
      rayFan: '横向像差曲线',
      abbeMap: '阿贝玻璃图',
      clickGlassHint: '点击任意玻璃节点即可实时替换当前选中表面的材料',
      selectedSurface: '当前表面',
      onAxis: '轴上 0°',
      offAxis: '视场'
    },
    editor: {
      sourceTitle: '光源与孔径设置',
      epd: '入瞳直径 (mm)',
      rayCount: '光扇光线数',
      fieldMode: '视场角模式',
      wavelengths: '夫琅和费谱线',
      surfacesTitle: '镜头数据编辑器',
      addSurface: '空白面',
      addLens: '单透镜',
      addDoublet: '双合镜',
      addMirror: '反射镜',
      radius: '曲率半径 R (mm)',
      planar: '平面 ∞',
      thickness: '厚度 / 间距 d (mm)',
      imageDist: '像面距离 (mm)',
      semiDiam: '半口径 (mm)',
      material: '玻璃 / 介质',
      conic: '二次曲面 k',
      stop: '光阑',
      varR: '半径可变',
      varT: '厚度可变',
      varK: '非球面可变',
      customNd: '折射率 nd',
      customVd: '阿贝数 Vd',
      removeSurface: '删除表面'
    },
    labs: {
      heading: '交互式光学设计闯关实验',
      subtitle:
        '通过 6 个物理引擎实时判分的经典光学实验，亲手掌握透镜弯曲消球差、冕牌/火石消色差配对、非球面与抛物面修形。',
      startLab: '进入实验工作台',
      continueLab: '再次练习',
      completed: '已通关',
      inProgress: '未通关',
      activeLab: '当前闯关实验',
      exitLab: '退出实验',
      resetLab: '重置初始镜头',
      showHints: '提示',
      hideHints: '隐藏提示',
      missionPassed: '全部物理指标已达标通关！',
      saveProgress: '通关记录已保存',
      criteriaProgress: '已达标项'
    },
    gallery: {
      heading: '社区共享与经典光学方案库',
      subtitle:
        '浏览社区公开分享的光学方案，或一键检视经典教材镜头，支持直接打开与派生改造（AWS Amplify 云端驱动）。',
      openBench: '打开检视',
      forkRemix: '派生改造',
      publishMine: '发布当前光路',
      forks: '次派生',
      cloudLive: '已连接 AWS Amplify 云端同步',
      localNote: '当前为本地离线模式，展示内置经典库与浏览器本地保存方案',
      emptyPublic: '社区暂未发布公开方案，保存并分享你的当前光路成为第一个吧！'
    },
    drawer: {
      title: '我的方案与历史快照',
      saveCurrent: '保存当前光路',
      designName: '方案标题',
      designDesc: '简要光学说明（选填）',
      makePublic: '公开到社区方案库并生成永久分享链接',
      saveBtn: '保存方案',
      saving: '正在保存...',
      snapshotsTitle: '优化前后快照对比',
      takeSnapshot: '捕获当前状态快照',
      compareGhost: '叠加残影对比',
      stopGhost: '关闭残影',
      load: '加载',
      delete: '删除',
      publicBadge: '公开',
      privateBadge: '私有',
      emptyDesigns: '暂无已保存方案，可在上方保存当前光学台配置。',
      signInPrompt: '登录云端账号即可跨设备同步你的光学方案、历史快照与实验通关记录。'
    },
    auth: {
      signInTitle: '登录 OpticBench',
      signUpTitle: '注册 OpticBench 账号',
      subtitleCloud: '使用云端账号跨设备安全同步你的光学方案与实验进度（AWS Amplify 云端驱动）',
      subtitleLocal: '当前为本地离线模式，你的方案、快照与闯关记录均安全保存在本机浏览器中。',
      nameLabel: '显示昵称',
      emailLabel: '邮箱地址',
      passwordLabel: '密码（至少 8 位）',
      submitSignIn: '登录',
      submitSignUp: '创建账号',
      switchToSignUp: '还没有账号？立即注册',
      switchToSignIn: '已有账号？直接登录',
      working: '正在验证...'
    },
    share: {
      title: '分享与工程导出',
      linkTitle: '一键分享链接',
      linkDescCloud: '云端永久分享链接或自包含光路参数链接：',
      linkDescLocal: '自包含光路参数链接 — 在任意浏览器打开即可精确复现当前光路：',
      copyLink: '复制链接',
      copied: '已复制！',
      exportTitle: '光学工程导出',
      exportZmx: 'Zemax 镜头处方 (.zmx)',
      exportCsv: '镜头数据表 (.csv)',
      exportJson: 'OpticBench 设计文件 (.json)',
      exportPng: '高清光路截图 (.png)',
      importJson: '导入 JSON 设计文件'
    }
  }
} as const

const SURFACE_LABEL_ZH: Record<string, string> = {
  'Aperture Stop': '孔径光阑',
  'Crown Front': '冕牌前表面',
  'Cemented Interface': '胶合面',
  'Cemented Face': '胶合面',
  'Flint Rear': '火石后表面',
  'Front Surface': '前表面',
  'Rear Surface': '后表面',
  'Front Crown +': '前冕牌正镜',
  'Front Air Gap': '前空气间隔',
  'Center Flint −': '中火石负镜',
  'Center Flint -': '中火石负镜',
  'Rear Crown +': '后冕牌正镜',
  'Rear Vertex': '后镜顶点',
  'Aspheric Front': '非球面前表面',
  'Front Surface (Asphere)': '非球面前表面',
  'Meniscus Rear': '弯月后表面',
  'Parabolic Primary': '抛物面主镜',
  'Primary Mirror': '望远镜主镜',
  'ED / Crown Front': 'ED / 冕牌前表面',
  'Flint Interface': '火石胶合面',
  'Magnifier Front': '放大镜前表面',
  'Magnifier Rear': '放大镜后表面',
  'Eyeglass Front': '眼镜前表面',
  'Eyeglass Rear': '眼镜后表面',
  'Eye Lens Front': '晶状体前表面',
  'Eye Lens Rear': '晶状体后表面',
  'Crystal Front': '水晶前表面',
  'Crystal Rear': '水晶后表面',
  'Lens Front': '透镜前表面',
  'Lens Rear': '透镜后表面',
  'Convex Front': '凸透镜前表面',
  'Convex Rear': '凸透镜后表面',
  'Concave Front': '凹透镜前表面',
  'Concave Rear': '凹透镜后表面',
  'Concave Mirror': '凹面反射镜',
  'Reading Glass Front': '老花镜前表面',
  'Reading Glass Rear': '老花镜后表面',
  'Peephole Concave Front': '猫眼凹镜前表面',
  'Peephole Concave Rear': '猫眼凹镜后表面',
  'Eyepiece Convex Front': '目镜凸面前端',
  'Eyepiece Convex Rear': '目镜凸面后端',
  'Front Condenser +': '前聚光凸镜',
  'Condenser Air Gap': '聚光镜空气间隔',
  'Rear Condenser +': '后聚光凸镜',
  'Entrance Pupil': '入射光瞳',
  'Secondary Mirror': '双曲面次镜',
  'Primary Baffle': '主镜中心孔',
  'Air Gap 1': '前空气间隔',
  'CaF2 Fluorite +': 'CaF2 萤石正镜',
  'Air Gap 2': '后空气间隔',
  'Flint Corrector -': '火石校正负镜',
  'Eye Relief Stop': '出瞳距光阑',
  'Eye Flint Outer': '目端火石外表面',
  'Eye Cemented': '目端胶合面',
  'Center Air Gap': '中央空气间隔',
  'Field Crown Inner': '场端冕牌内表面',
  'Field Cemented': '场端胶合面',
  'Field Flint Outer': '场端火石外表面',
  'Barrel Front': '镜筒前间隔',
  'Waterhouse Stop': '镜筒光阑',
  'Rear Flint -': '后组火石负镜',
  'Rear Air Gap': '后组空气间隔'
}

export function localizeSurfaceLabel(label: string, locale: Locale): string {
  if (locale !== 'zh') return label
  const direct = SURFACE_LABEL_ZH[label]
  if (direct) return direct
  const surfaceMatch = label.match(/^Surface\s+(\d+)$/i)
  if (surfaceMatch) return `表面 ${surfaceMatch[1]}`
  return label
}

export function localizeMaterialName(material: string, locale: Locale, customNd?: number): string {
  if (material === 'CUSTOM') {
    const nd = (customNd ?? 1.52).toFixed(2)
    return locale === 'zh' ? `自定义 n=${nd}` : `n=${nd}`
  }
  if (locale === 'zh') {
    switch (material) {
      case 'AIR':
        return '空气'
      case 'MIRROR':
        return '反射镜'
      case 'FUSED_SILICA':
        return '熔融石英'
      case 'POLYCARB':
        return '聚碳酸酯'
      case 'CAF2':
        return 'CaF2'
      default:
        return material
    }
  }
  switch (material) {
    case 'AIR':
      return 'Air'
    case 'MIRROR':
      return 'Mirror'
    case 'FUSED_SILICA':
      return 'Fused Silica'
    case 'POLYCARB':
      return 'Polycarb'
    case 'CAF2':
      return 'CaF2'
    default:
      return material
  }
}

export function localizeWavelengthLabel(wl: 'F' | 'd' | 'C', locale: Locale): string {
  if (locale === 'zh') {
    if (wl === 'F') return '蓝 F (486.1 nm)'
    if (wl === 'd') return '黄 d (587.6 nm)'
    return '红 C (656.3 nm)'
  }
  if (wl === 'F') return 'F (486.1 nm)'
  if (wl === 'd') return 'd (587.6 nm)'
  return 'C (656.3 nm)'
}

export function localizeBackendError(err: string, locale: Locale): string {
  if (locale !== 'zh') return err
  const exactMap: Record<string, string> = {
    'Unexpected Amplify error.': 'AWS Amplify 服务发生未知错误，请稍后重试。',
    'Invalid email or password.': '邮箱或密码错误，请重新输入。',
    'No account found with this email. Try signing up instead.': '未找到该邮箱对应的账号，请先注册。',
    'An account with this email already exists. Try signing in instead.': '该邮箱已注册账号，请直接登录。',
    'Password must be at least 8 characters long.': '密码长度须至少为 8 位字符。',
    'Unable to reach the Amplify backend right now. Local bench remains fully usable.':
      '当前暂时无法连接 Amplify 云端，本地实验台仍可正常使用。',
    'The cloud database is waking up. Please retry in a few seconds.':
      '云端数据库正在唤醒，请几秒后重试。',
    'Permission denied by Row Level Security policy. Please sign in.':
      '当前未通过数据库行级安全（RLS）校验，请先登录账号。',
    'Write rejected by database policy or duplicate slug. Please retry.':
      '写入被数据库策略拒绝或链接标识重复，请稍后重试。',
    'Account created! Please check your email if verification is enabled, or try signing in.':
      '账号已创建！如开启了邮箱验证请查收邮件，或直接尝试登录。',
    'Password must be at least 8 characters and include uppercase, lowercase, number, and symbol.':
      '密码须至少 8 位，并同时包含大写字母、小写字母、数字和符号。',
    'Incorrect verification code. Please check your email and try again.': '验证码不正确，请核对邮件后重试。',
    'Verification code expired. Click resend to request a new code.': '验证码已过期，请点击重新发送获取新验证码。',
    'Too many attempts. Please wait a moment and retry.': '尝试次数过多，请稍候片刻再试。',
    'Please enter the 6-digit verification code sent to your email.': '请输入发送到您邮箱的 6 位验证码。',
    'Unexpected backend error.': '后端服务发生未知错误，请稍后重试。',
    'Cloud backend is not configured in this local preview.': '当前本地预览尚未配置云端后端，数据将保存在浏览器本地。',
    'Email verified! Please sign in with your password.': '邮箱验证成功！请使用密码登录。',
    'Password reset required before signing in.': '登录前需要先重置密码。',
    'A new password is required by Cognito policy.': '安全策略要求您先设置新密码。',
    'Failed to save design to Amplify Data.': '保存方案至云端失败，请稍后重试。',
    'Design not found.': '未找到对应的光学方案。',
    'Failed to publish to Community Gallery.': '发布到社区方案库失败，请稍后重试。'
  }
  if (exactMap[err]) return exactMap[err]
  if (err.startsWith('Additional authentication step required')) {
    return '需要额外的身份验证步骤才能完成登录。'
  }
  return err
}
