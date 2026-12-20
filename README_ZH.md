# OpticBench — 浏览器端交互式 3D 光学光线追迹实验室

<p align="center">
  <a href="./README.md">English</a> | <strong>简体中文</strong>
</p>

<p align="center">
  <a href="https://amplify-gen2.d1x27r6y9lxo3y.amplifyapp.com">
    <img src="https://img.shields.io/badge/在线体验-打开%20OpticBench-C84B31?style=for-the-badge" alt="在线体验" />
  </a>
  <a href="https://amplify-gen2.d1x27r6y9lxo3y.amplifyapp.com/?mode=explore">
    <img src="https://img.shields.io/badge/中小学生探索模式-一键进入-15293E?style=for-the-badge" alt="探索模式" />
  </a>
  <a href="https://github.com/lezi1267/opticbench/releases/tag/v1.0.1">
    <img src="https://img.shields.io/badge/演示视频-观看%203分钟%201080p-1E6B4B?style=for-the-badge" alt="观看 3 分钟 1080p 演示视频" />
  </a>
  <a href="https://github.com/lezi1267/opticbench/actions/workflows/ci.yml">
    <img src="https://github.com/lezi1267/opticbench/actions/workflows/ci.yml/badge.svg" alt="CI 状态" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/协议-MIT-2E7D32.svg" alt="MIT 协议" />
  </a>
</p>

> **在线体验地址：** https://amplify-gen2.d1x27r6y9lxo3y.amplifyapp.com · **K-12 探索模式直达：** https://amplify-gen2.d1x27r6y9lxo3y.amplifyapp.com/?mode=explore
> **技术栈：** Vite 8 + React 19 + TypeScript + Tailwind CSS v4 · **AWS Amplify**（Cognito 认证 + AppSync GraphQL + DynamoDB + 全球托管 CDN）
> **开源协议：** MIT · **运行成本：** `$0.00 / 月`（AWS 免费套餐额度内运行）

**OpticBench** 是一款开源、免安装、开箱即用的浏览器交互式光学实验室。它把原本需要高昂授权费且受限于 Windows 桌面的真实物理光学设计（如 Zemax 风格的光学追迹、点列图、物理 MTF 与阻尼最小二乘自动优化），带入任何现代浏览器，服务于 **K-12 科学课堂、高校光学实验与光学工程自学者**。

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

### 2. 光学制图工作台与 4 大物理分析图板
- **默认空白光学台 + 预设库**：打开即进入干净的档案纸质感光学绘图台（支持浅色/深色主题），一键插入 `+ 单透镜`、`+ 双胶合透镜`、`+ 反射镜`、`+ 单个表面`，遵循 ISO 10110 玻璃斜剖面线规范，内置 **8 套经典光学模型**（5 套工程预设 + 3 套 K-12 生活物理模型）。
- **多视场按色区分 & 焦点放大镜**：自由配置 `-45°..+45°` 视场角，多视场光线自动分色显示，一键缩放至焦点焦散区。
- **底部 4 联实时分析图板（`AnalysisDock`）**：
  1. **点列图（Spot Diagram）**：带艾里斑（Airy Disk）参考圈与 `全部 / F / d / C` 单波长独立筛选。
  2. **物理 MTF 调制传递函数曲线**：包含圆孔径精确衍射极限参考曲线，以及多色子午/弧矢（T/S）MTF 曲线（`50 / 100 / 200 lp/mm`）。
  3. **横向光线像差扇（Transverse Ray Fan）**：直观展示球差、慧差与色差形态。
  4. **交互式阿贝玻璃图（Abbe Glass Map）**：在 $n_d - V_d$ 玻璃图上直接点击即可为当前镜面更换玻璃材料。
- **工业标准互通导出**：支持导出标准 **Zemax `.zmx`** 处方文件、**CSV**、**JSON**、**PNG** 图片，以及无损 URL Hash 链接分享。

### 3. 双模式教学与全站中英双语（`EN` / `中文`）
- **工程师工作台（Workbench）**：Zemax 风格镜头数据表（LDE）+ 游标微调滑块、仅在匹配预设下按需出现的 **8 步引导望远镜项目**，以及 **6 个基于真实光线追迹判分的光学实验关卡**。
- **探索模式（`/?mode=explore`）**：位于左侧导航栏的独立 K-12 实验室，拥有独立画布状态、大白话指标（焦距、清晰度、彩虹边）、**实时物理解说卡片**、**6 个生活光学实验**（含可戴上/摘下凹透镜眼镜并调节度数的 **物理精确近视眼与视网膜聚焦模拟器**），以及 **5 个小小光学探索任务**。
- **全站中文深度本地化 & 19 张一键概念卡片**：涵盖 `EFFL`、`BFL`、`F/#`、`RMS`、`艾里斑`、`LCA`、`LSA`、`非球面系数 k`、`阿贝数 Vd`、`MTF` 等 19 个核心术语，点击即可弹出生活类比、原理解释、公式与动手建议，语言偏好自动持久化。

---

## 系统架构与安全隔离

当前在线环境部署于 **AWS Amplify Gen 2**（`amplify/` + `amplify.yml`），未登录或本地无云配置时自动无缝降级为 **本地沙盒模式（Local Sandbox）**；同时仓库内完整保留了 **AWS Amplify Gen 3 PostgreSQL 行级安全（RLS）迁移脚本**（`migrations/20261211132000_init_opticbench.sql`）与跨用户安全校验脚本（`scripts/check-rls.mjs`）。

- **私有数据严格隔离（`amplify/data/resource.ts`）**：`OpticalDesign`、`DesignSnapshot`、`ChallengeProgress` 三张表仅允许拥有者通过 Cognito `userPool` 读写（`allow.owner()`），访客或其他用户无法访问他人私有工程。
- **社区广场独立分表**：仅当用户主动勾选公开发布时才写入 `PublicDesign` 表，支持访客与登录用户浏览并一键 **Fork & Remix**。

---

## 自动化测试验证（`27/27` 全部通过）

运行 `npm test` 即可验证全部 4 个测试套件（**27 项测试全部通过**）：
- `src/optics/__tests__/raytracer.test.ts`（17 项）：厚透镜公式解析精度、抛物面镜零球差零色差、柯西阿贝数恒等式、Coddington 最佳弯曲 LM-DLS 自动发现、夫琅禾费消色差、物理衍射极限与多色 MTF 校验、6 个实验关卡全自动求解、Zemax `.zmx` 导出与 URL 编解码、全部 8 套预设及优化后库克三片式镜头的 `MNEG`/`MNCA` 正边缘厚度防碰撞审计。
- `src/optics/__tests__/k12.test.ts`（4 项）：近视眼戴凹透镜前后视网膜焦点迁移、彩虹水晶色散等 K-12 物理模型验证。
- `src/optics/__tests__/walkthrough.test.ts`（4 项）：8 步引导教学严格顺序状态机与引导条资格匹配校验。
- `src/optics/__tests__/i18n.test.ts`（2 项）：所有预设、表面标签、材料名、波长名与后端错误提示的中文完整度覆盖检查。

---

## 本地快速运行

需要 **Node.js 22+** 与 **npm**（或 **pnpm**）：

```bash
git clone https://github.com/lezi1267/opticbench.git
cd opticbench

npm install          # 安装依赖（也支持 pnpm install）
npm test             # 运行全部 27 项光学物理与本地化测试
npm run typecheck    # TypeScript 严格类型检查
npm run build        # 生产环境打包（输出至 dist/）
npm run dev          # 启动本地开发服务（免配置直接可用本地沙盒模式）
```

如需连接自己的 AWS 账号启用云端登录与社区广场，可在配置好 AWS 凭据后运行 `npx ampx sandbox`，或在 AWS Amplify Console 直接绑定本仓库分支（自动读取 [`amplify.yml`](amplify.yml) 完成前后端一体部署）。

---

## 参与贡献与开源协议

欢迎提交 Issue 或 Pull Request！无论是补充更多光学玻璃库数据、新增经典镜头预设、完善光学分析图表、还是改进多语言与教学关卡，都欢迎查看 [`CONTRIBUTING.md`](CONTRIBUTING.md)。

本项目基于 [MIT 协议](LICENSE) 开源。
