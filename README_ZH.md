# OpticBench — 浏览器端交互式 3D 光学光线追迹实验室

<p align="center">
  <a href="./README.md">English</a> | <strong>简体中文</strong>
</p>

<p align="center">
  <a href="https://opticbench.amplify.app">
    <img src="https://img.shields.io/badge/在线体验-打开%20OpticBench-C84B31?style=for-the-badge" alt="在线体验" />
  </a>
  <a href="https://opticbench.amplify.app/?mode=explore">
    <img src="https://img.shields.io/badge/中小学生探索模式-一键进入-15293E?style=for-the-badge" alt="探索模式" />
  </a>
  <a href="https://github.com/lezi1267/opticbench/releases/tag/v2.0.0">
    <img src="https://img.shields.io/badge/演示视频-观看%202分40秒%201080p-1E6B4B?style=for-the-badge" alt="观看 2 分 40 秒 1080p 演示视频" />
  </a>
  <a href="https://github.com/lezi1267/opticbench/actions/workflows/ci.yml">
    <img src="https://github.com/lezi1267/opticbench/actions/workflows/ci.yml/badge.svg" alt="CI 状态" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/协议-MIT-2E7D32.svg" alt="MIT 协议" />
  </a>
</p>

> **在线体验地址（Amplify Gen 3）：** https://opticbench.amplify.app · **K-12 探索模式直达：** https://opticbench.amplify.app/?mode=explore
> **技术栈：** Vite 8 + React 19 + TypeScript + Tailwind CSS v4 · **AWS Amplify Gen 3**（全球托管 CDN + Managed PostgreSQL 17 & 严格行级安全 RLS + Better Auth + PostgREST Data API）
> **开源协议：** MIT · **运行成本：** `$0.00 / 月`（AWS Amplify Gen 3 Basic 免费套餐）

**OpticBench** 是一款开源、免安装、开箱即用的浏览器交互式光学实验室。它把原本需要数千美元授权费且受限于 Windows 桌面的真实物理光学设计（Zemax 风格 3D 光线追迹、点列图、物理 MTF 与阻尼最小二乘自动优化），带入任何现代浏览器与低配 Chromebook，服务于 **K-12 科学课堂、高校光学实验与光学工程自学者**。

<p align="center">
  <img src="./docs/screenshots/workbench-zh.png" alt="OpticBench 全中文工程师工作台 — 多视场夫琅禾费双合透镜与物理 MTF 曲线" width="100%" />
</p>

## 实机界面预览

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/screenshots/workbench-cooke.png" alt="库克三片式多视场光线追迹与点列图" />
      <br /><sub><strong>库克三片式广角镜头（±12°）与点列图</strong> — 多视场分色、ISO 10110 玻璃剖面线与艾里斑</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/screenshots/explore-myopia.png" alt="K-12 探索模式：近视眼与凹透镜矫正模拟器" />
      <br /><sub><strong>K-12 探索模式：近视眼与眼镜矫正</strong> — 一键戴上凹透镜将提前交叉的光线精准推回视网膜</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/screenshots/workbench-mtf.png" alt="物理衍射与多色 MTF 曲线（英文模式）" />
      <br /><sub><strong>物理衍射极限与多色 MTF 图板</strong> — 同步对比 0° / +7° / +14° 子午（T）与弧矢（S）对比度</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/screenshots/guided-labs.png" alt="6 大物理实测光学设计闯关实验" />
      <br /><sub><strong>6 大物理实测闯关实验室</strong> — 基于精确斯涅尔光线追迹实时自动判分</sub>
    </td>
  </tr>
</table>

---

## 核心特性

### 1. 60 fps 精确 3D 光学追迹引擎（`src/optics/`）
- **精确二次曲面求交与 3D 向量斯涅尔折射/反射**：求解非球面圆锥方程 $z(r) = \frac{c r^2}{1 + \sqrt{1 - (1+k)c^2 r^2}}$，采用 Spencer–Murty 顶点判定与 Citardauq 数值稳健求根，支持全反射（TIR）与口径渐晕判断。
- **真实夫琅禾费三色色散**：精确追迹 **F 蓝光（486.1 nm）**、**d 黄光（587.6 nm）**、**C 红光（656.3 nm）**，内置 **21 种光学介质/材料**（空气、反射镜，以及 `N-BK7`、`N-SF5`、`N-SK16`、`N-F2`、`N-FK51A`、`CaF2`、熔融石英、`N-KZFS4`、`N-SF6`、`N-LASF9`、`PMMA`、聚碳酸酯等 19 种真实玻璃/晶体/光学树脂，外加自定义 $n_d / V_d$ 柯西连续玻璃）。
- **浏览器同步 LM-DLS 自动优化器**：内置真正的 **Levenberg–Marquardt 阻尼最小二乘（DLS）** 优化器，结合 Zemax 风格的 **`MNEG`（最小玻璃边缘厚度）** 与 **`MNCA`（最小空气间隙防碰撞）** 可加工约束，约 **11 ms** 即可收敛至经典 Coddington 最佳弯曲镜型，并叠加 **优化前后虚影光线（Ghost Rays）** 直观对比。

### 2. 直接操控光学绘图台与 4 大物理分析图板
- **所见即所得交互画布**：支持在画布中直接左右拖动 **屏幕 / 像面** 竖线并触发 **翠绿磁吸对齐** 到最小 RMS **最佳焦点（`bestFocusZ`）** 小红三角；支持可持久化开关的 **屏后虚线延伸**、贴合曲面矢高的精准点选与 **50 步撤销/重做（`Ctrl+Z` / `Ctrl+Y`）**。
- **档案图纸美学与多视场**：暖色档案纸浅色默认主题（`#F5F2EB`，支持深色主题）、ISO 10110 玻璃斜剖面线、`-45°..+45°` 多视场按色区分与焦点放大镜。
- **底部 4 联实时分析图板（`AnalysisDock`）**：
  1. **点列图（Spot Diagram）**：带艾里斑（Airy Disk）参考圈与 `全部 / F / d / C` 单波长独立筛选。
  2. **物理 MTF 调制传递函数曲线**：包含圆孔径精确衍射极限参考曲线，以及多色子午/弧矢（T/S）MTF 曲线（`50 / 100 / 200 lp/mm`）。
  3. **横向光线像差扇（Transverse Ray Fan）**：直观展示球差、慧差与色差形态。
  4. **交互式阿贝玻璃图（Abbe Glass Map）**：配合右侧 **实时玻璃规格卡（$n_d$ / $V_d$）**，点击任意散点即可为当前镜面更换玻璃材料。
- **课堂与工程互通导出**：支持导出标准 **Zemax `.zmx`** 处方文件、**CSV**、**JSON**、**自带底部参数图签条的 PNG 实验图**，以及无损 URL Hash 分享链接（工程模式 `/#s=...` 与课堂探索直达 `/?mode=explore#s=...`）。

### 3. 双模式教学与全站中英双语（`EN` / `中文`）
- **探索模式（`/?mode=explore`）**：独立 K-12 实验室，拥有大白话指标（焦距、聚焦清晰度、彩虹色边）、**实时物理解说卡片**、**8 个生活光学实验**（含物理精确 **近视眼与凹透镜**、**远视/老花眼与凸透镜**、**防盗门猫眼**、**投影仪聚光镜**、太阳灶、观星望远镜等）、**自由多片叠加（最多 6 组凸透镜/凹透镜/反光镜，支持整片高亮与逐片调节）**，以及 **5 个小小光学探索任务**。
- **工程师工作台（Workbench）**：Zemax 风格镜头数据表（LDE）+ 游标微调滑块、按需出现的 **8 步引导望远镜项目**，以及 **6 个基于真实光线追迹判分的光学实验关卡**。
- **全站中文深度本地化 & 19 张一键概念卡片**：点击任意术语即弹出生活类比、原理解释、公式与动手建议，并加入 `notranslate` 保护防止浏览器机翻破坏专业术语。

---

## 系统架构与安全隔离（AWS Amplify Gen 3）

当前在线环境完整部署于 **AWS Amplify Gen 3**（[`amplify.jsonc`](amplify.jsonc) + [`migrations/20261211132000_init_opticbench.sql`](migrations/20261211132000_init_opticbench.sql)，区域 `us-east-2`，Basic 免费套餐），离线或本地未配置云端环境变量时自动无缝降级为 **本地沙盒模式（Local Sandbox）**。

- **PostgreSQL 17 严格行级安全（RLS）**：`optical_designs`、`design_snapshots`、`challenge_progress` 三张表均显式开启 RLS，所有策略使用 `(select auth.uid())` 校验归属，匿名角色仅拥有公开方案的只读权限且零写入权限。
- **安全社区 Fork 计数 RPC**：`public.increment_fork_count(uuid)` 采用 `SECURITY DEFINER set search_path = ''`，仅限已登录用户对 `is_public = true` 的记录递增计数。
- **跨用户 RLS 实测通过（`scripts/check-rls.mjs`）**：使用双测试账号 + 匿名客户端实测通过 `{ aSeesPriv: 1, bSeesPriv: 0, anonSeesPriv: 0, anonSeesPub: 1, bUpdateA: 0 } RLS OK`。

---

## 自动化测试验证（`93/93` 全部通过）

运行 `pnpm test` 即可验证全部 **8 个测试套件（93 项自动化测试全部通过）**：
- `raytracer.test.ts`（25 项）：厚透镜公式解析精度、抛物面镜零球差零色差、柯西阿贝数恒等式、Coddington 最佳弯曲 LM-DLS 自动发现、夫琅禾费消色差、已收敛基准防空转、物理 MTF、6 个实验关卡、屏后虚线裁剪、曲面矢高点选与 `MNEG`/`MNCA` 防碰撞审计。
- `exploreBuilder.test.ts`（19 项）：探索模式多片叠加（凸/凹透镜/反光镜/卡塞格林副镜）、边缘厚度安全保护、元件删除与反射空间处理。
- `io.test.ts`（15 项）：`/?mode=explore#s=...` 探索直达链接生成与解析、多片叠加光路无损编解码、中英文 PNG 导出底部参数图签格式化。
- `galleryFilter.test.ts`（14 项）：社区方案库关键词/玻璃牌号联合搜索、分类筛选、最新/复刻排序及中英文匿名作者映射。
- `history.test.ts`（7 项）：50 步有界撤销/重做栈与滑块连续拖拽合并策略。
- `k12.test.ts`（7 项）、`walkthrough.test.ts`（4 项）、`i18n.test.ts`（2 项）：近视/远视老花眼矫正模型、防盗门猫眼、投影仪聚光镜、8 步引导状态机与中英文词条全覆盖校验。

---

## 本地快速运行与部署

需要 **Node.js 22.12+** 与 **pnpm 10+**（或 `npm`）：

```bash
git clone https://github.com/lezi1267/opticbench.git
cd opticbench

pnpm install --frozen-lockfile   # 安装依赖
pnpm test                        # 运行全部 93 项自动化测试
pnpm run typecheck               # TypeScript 严格类型检查
pnpm run build                   # 生产环境打包（输出至 dist/）
pnpm run dev                     # 启动本地开发服务（免配置直接可用本地沙盒模式）
```

如需部署到自己的 AWS 账号（Amplify Gen 3 Basic 免费套餐）：
```bash
aws login
aws amplifygen3 create --name opticbench
aws amplifygen3 deploy --app opticbench --logs                # 部署 preview 并自动应用 Postgres RLS 迁移
aws amplifygen3 deploy --app opticbench --env production      # 验证通过后发布生产环境
```

---

## 参与贡献与开源协议

欢迎提交 Issue 或 Pull Request！无论是补充更多光学玻璃库数据、新增经典镜头预设、完善光学分析图表，还是改进多语言与教学关卡，都欢迎查看 [`CONTRIBUTING.md`](CONTRIBUTING.md)。

本项目基于 [MIT 协议](LICENSE) 开源。
