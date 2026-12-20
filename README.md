# OpticBench — Interactive Browser Optical Ray-Tracing Laboratory

<p align="center">
  <strong>English</strong> | <a href="./README_ZH.md">简体中文</a>
</p>

<p align="center">
  <a href="https://amplify-gen2.d1x27r6y9lxo3y.amplifyapp.com">
    <img src="https://img.shields.io/badge/Live%20Demo-Launch%20OpticBench-C84B31?style=for-the-badge" alt="Live Demo" />
  </a>
  <a href="https://amplify-gen2.d1x27r6y9lxo3y.amplifyapp.com/?mode=explore">
    <img src="https://img.shields.io/badge/K--12%20Explore-Try%20Interactive%20Lab-15293E?style=for-the-badge" alt="K-12 Explore Mode" />
  </a>
  <a href="https://github.com/lezi1267/opticbench/releases/tag/v1.0.1">
    <img src="https://img.shields.io/badge/Demo%20Video-Watch%203--Min%201080p-1E6B4B?style=for-the-badge" alt="Watch 3-Minute 1080p Demo Video" />
  </a>
  <a href="https://github.com/lezi1267/opticbench/actions/workflows/ci.yml">
    <img src="https://github.com/lezi1267/opticbench/actions/workflows/ci.yml/badge.svg" alt="CI Status" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-2E7D32.svg" alt="MIT License" />
  </a>
</p>

> **Live App:** https://amplify-gen2.d1x27r6y9lxo3y.amplifyapp.com · **K-12 Explore Mode:** https://amplify-gen2.d1x27r6y9lxo3y.amplifyapp.com/?mode=explore
> **Stack:** Vite 8 + React 19 + TypeScript + Tailwind CSS v4 · **AWS Amplify** (Cognito Auth + AppSync GraphQL + DynamoDB + Hosting CDN)
> **Hackathon Track:** `#social-good` (AWS "Amplify Your Ideas" Hackathon) · **Running Cost:** `$0.00 / month` (AWS Free Tier)

**OpticBench** brings real, physically exact optical engineering out of expensive Windows-only desktop CAD licenses and into a free, instant, zero-install browser laboratory for **K-12 students, science classrooms, university optics courses, and engineers worldwide**.

<p align="center">
  <img src="./docs/screenshots/workbench-mtf.png" alt="OpticBench Engineer Workbench — Multi-Field Fraunhofer Doublet & Physical MTF Curve" width="100%" />
</p>

## Visual Tour

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/screenshots/workbench-cooke.png" alt="Cooke Triplet Multi-Field Ray Coloring & Spot Diagram" />
      <br /><sub><strong>Multi-Field Cooke Triplet (±12°) &amp; Spot Diagram</strong> — ISO 10110 glass hatching, Airy disk &amp; wavelength filter</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/screenshots/explore-myopia.png" alt="K-12 Explore Mode — Nearsighted Eye & Concave Glasses Simulator" />
      <br /><sub><strong>K-12 Explore Mode: Nearsighted Eye Lab</strong> — Concave eyeglasses snap focus directly onto the retina</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/screenshots/guided-labs.png" alt="6 Deterministically Physics-Graded Optical Design Labs" />
      <br /><sub><strong>6 Physics-Graded Optical Labs</strong> — Deterministic Snell ray-tracing verification from focus calibration to apochromats</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/screenshots/workbench-zh.png" alt="Complete Chinese Localization with Physical MTF Curve" />
      <br /><sub><strong>Complete Bilingual UI (EN / 中文)</strong> — Localized canvas, LDE, MTF curves &amp; 19 concept cards</sub>
    </td>
  </tr>
</table>

---

## Why OpticBench (`#social-good`)

Learning real lens design is traditionally caught between two extremes:
- **Oversimplified thin-lens applets** that hide glass dispersion, spherical aberration, edge thickness, and compound design trade-offs; and
- **Desktop optical CAD suites** (like Zemax OpticStudio) that cost thousands of dollars per seat, require Windows, and overwhelm beginners with unguided spreadsheets.

OpticBench closes that gap with **60 fps exact 3D physics**, a disciplined scientific **Optical Monograph & Drafting Plate** interface, full **English / 中文** localization, and cloud persistence & remixing on AWS Amplify:

### 1. Exact 3D Optical Physics Engine (`src/optics/`)
- **Exact Conic Ray–Surface Intersection:** Solves $z(r) = \frac{c r^2}{1 + \sqrt{1 - (1+k)c^2 r^2}}$ with Spencer–Murty vertex selection and Citardauq root stability, exact 3D vector Snell refraction & mirror reflection, Total Internal Reflection (TIR), and aperture vignetting checks.
- **Real Fraunhofer Chromatic Dispersion:** Traces **F (486.1 nm)**, **d (587.6 nm)**, and **C (656.3 nm)** wavelengths across **21 materials** (`AIR`, `MIRROR`, plus 19 Schott/special optical glasses, crystals & polymers including `N-BK7`, `N-SF5`, `N-SK16`, `N-F2`, `N-FK51A`, `CaF2`, `Fused Silica`, `N-KZFS4`, `N-SF6`, `N-LASF9`, `PMMA`, `Polycarbonate`, plus continuous custom $n_d / V_d$ Cauchy glass).
- **Synchronous Browser LM-DLS Optimizer:** True **Levenberg–Marquardt Damped Least-Squares (DLS)** optimizer with uniform 2D circular pupil residual vectors, EFFL/LCA operands, finite-difference Jacobians, partial-pivoting Gaussian elimination, and Zemax-style **`MNEG` / `MNCA` physical edge-thickness & air-gap constraints** — converging to textbook Coddington best-form bending in **~11 ms** with **Before/After Ghost Ray Overlay**.

### 2. Optical Drafting Workbench & 4 Diagnostic Plates
- **Blank Optical Bench & Preset Library:** Opens onto an uncluttered archival vellum drafting bench (`#F5F2EB`, plus dark mode) with 1-click element insertion (`+ Singlet`, `+ Doublet`, `+ Mirror`, `+ Surface`), ISO 10110 diagonal glass hatching, and **8 built-in prescriptions** (5 engineering presets + 3 K-12 models).
- **Multi-Field Ray Coloring & Caustic Zoom:** Configure custom field angles (`-45°..+45°`), distinguish off-axis bundles by field color, and zoom directly into the focal caustic.
- **4 Synchronized Diagnostic Plates (`AnalysisDock`):**
  1. **Spot Diagram** — Airy diffraction disk overlay + interactive **`All / F / d / C`** wavelength filter.
  2. **Physical MTF Curve** — Exact circular-aperture diffraction-limit reference + polychromatic tangential/sagittal MTF (`50 / 100 / 200 lp/mm`).
  3. **Transverse Ray Fan** — Pupil-coordinate ray aberration plot.
  4. **Interactive Abbe Glass Map** — Click any glass on the $n_d$ vs. $V_d$ diagram to assign it directly to the active lens surface.
- **Open Interoperability:** Export industry-standard **Zemax `.zmx`**, **CSV**, **JSON**, **PNG**, or share prescriptions losslessly via URL hash.

### 3. Dual-Audience Learning Experience (`EN` / `中文`)
- **Engineer Workbench:** Zemax-style Lens Data Editor (LDE) with Vernier fine-tuner, a strictly sequenced **8-Step Guided Telescope Project** (shown contextually on matching presets), and **6 Deterministically Physics-Graded Optical Labs** (Focus Finder, Coddington Bending, Fraunhofer Doublet, Fast F/1.5 Aspheric, Parabolic Mirror, Fluorite Apochromat).
- **Explore Mode (`/?mode=explore`):** Dedicated left-rail K-12 laboratory with isolated bench state, plain-language metrics (`Focal Length`, `Clarity`, `Rainbow Edge`), a **Live Physics Storyteller**, **6 everyday optical models** — including a **physically exact Nearsighted Eye + Concave Eyeglasses Simulator** (`RETINA` plane focus shift) — and **5 Junior Optics Explorer Missions**.
- **19 Bilingual (`EN` / `中文`) Concept Cards:** Click any optical term (`EFFL`, `BFL`, `F/#`, `RMS`, `Airy`, `LCA`, `LSA`, `Conic k`, `Abbe Vd`, `MTF`, etc.) for an everyday analogy, formal explanation, equation, and hands-on tip, with persisted language preference across the entire app.

---

## Architecture

OpticBench runs its full-stack live deployment on **AWS Amplify Gen 2** (`amplify/` + `amplify.yml`) with zero-config **Local Sandbox** fallback when signed out or running locally. The repository also includes the **AWS Amplify Gen 3 Managed PostgreSQL RLS schema & cross-user verification script** (`migrations/20261211132000_init_opticbench.sql`, `scripts/check-rls.mjs`).

```mermaid
flowchart LR
  subgraph Client["Browser Client (Vite 8 + React 19 + TypeScript + Tailwind v4)"]
    Bench["High-DPI 2D Optical Drafting Plate\n(ISO 10110 Hatching · Field Coloring · Zoom)"]
    Engine["Pure TS Exact 3D Ray-Tracing Engine\n(Conic Snell · Physical MTF · LM-DLS Solver)"]
    Learn["Dual Mode (Workbench + Explore)\n6 Labs · 8-Step Project · 19 Bilingual Cards"]
    SDK["aws-amplify v6 Client\n(Graceful Local Sandbox Fallback)"]
  end

  subgraph AWS["AWS Amplify Gen 2 (us-east-2 · Free Tier)"]
    Host["Amplify Hosting CDN\n(amplify.yml · dist/ SPA)"]
    Auth["Amazon Cognito\n(User Pool + Guest Identity Pool)"]
    API["AWS AppSync GraphQL API\n(amplify/data/resource.ts)"]
    DB[("Amazon DynamoDB\nOwner-Private: OpticalDesign · DesignSnapshot · ChallengeProgress\nPublic Read: PublicDesign Gallery")]
    Auth --> API --> DB
  end

  Host --> Client
  SDK --> Auth
  SDK --> API
```

### Security Model
- **Strict Private/Public Separation (`amplify/data/resource.ts`):** `OpticalDesign`, `DesignSnapshot`, and `ChallengeProgress` enforce `allow.owner()` via Cognito `userPool` — anonymous visitors and other signed-in users can never read or mutate private benches.
- **Dedicated Community Gallery Table:** Only explicitly published designs are written to `PublicDesign` (`allow.owner()`, `allow.authenticated().to(['read'])`, `allow.guest().to(['read'])`).
- **Gen 3 PostgreSQL RLS Blueprint:** `migrations/20261211132000_init_opticbench.sql` implements equivalent per-operation PostgreSQL Row Level Security policies (`(select auth.uid())`, explicit `GRANT`s, `WITH CHECK`, and `SECURITY DEFINER set search_path = ''`), verified via `scripts/check-rls.mjs`.

---

## Verified Optical Physics Benchmarks (`npm test`)

All optical physics, geometry manufacturability, MTF accuracy, walkthrough state transitions, K-12 models, and Chinese localization completeness are verified by **27/27 passing Vitest tests** (`src/optics/__tests__/`):

| Test Suite / Benchmark | Verification Target | OpticBench Result | Status |
|---|---|---|:---:|
| Thick N-BK7 Lensmaker `EFFL` & `BFL` | Exact analytical formula | Error `< 1e-6 mm` | PASS |
| Parabolic Mirror (`k = -1`) On-Axis | `EFFL = 120 mm`, `LCA = 0`, `RMS = 0` | `RMS < 0.01 µm`, `LCA = 0`, `100%` throughput | PASS |
| Custom Cauchy Abbe Identity | $(n_d - 1)/(n_F - n_C) = V_d$ | Exact to `< 1e-8` | PASS |
| Coddington Best-Form Singlet (`LM-DLS`) | Thin-lens optimum $q \approx 0.74$ | Converges to $q \approx 0.72$, `RMS < 36 µm` | PASS |
| Fraunhofer Achromatic Doublet (`N-BK7` + `N-SF5`) | `EFFL ≈ 100 mm`, `|LCA| < 0.25 mm` | `LCA ≈ 0.000 mm`, `RMS < 35 µm` | PASS |
| Physical Diffraction & Polychromatic MTF | Exact circular aperture MTF at `50 lp/mm` | Matches analytical diffraction MTF & lens ordering | PASS |
| MNEG / MNCA Geometry & Collision Audit | All 8 presets + optimized Cooke Triplet | Glass edge `>= 0.7 mm`, air gap `>= 0.45 mm`, zero crossover | PASS |
| 6 Physics-Graded Labs + 8-Step Project + K-12 + i18n | Deterministic physics pass & full `EN`/`中文` coverage | **4 test files · 27/27 tests passing** | PASS |

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 22+** (tested on Node 22 and Node 24)
- **npm** or **pnpm**

### Install, Test, Build & Run
```bash
git clone https://github.com/lezi1267/opticbench.git
cd opticbench

# Install dependencies (works with either npm or pnpm)
npm install

# Run all 27 Vitest physics, MTF, K-12, walkthrough & i18n tests
npm test

# Type-check & build production bundle (dist/)
npm run typecheck
npm run build

# Start local dev server (works immediately in zero-config Local Sandbox mode)
npm run dev
```

> No cloud credentials or `.env` file are required to run OpticBench locally — when `amplify_outputs.json` is absent, the app automatically runs in **Local Sandbox** mode with full ray tracing, optimization, labs, `.zmx` export, and browser `localStorage` persistence.

---

## Deploying Your Own AWS Amplify Full-Stack Instance

### Option A: AWS Amplify Gen 2 (Current Live Deployment)
1. **Local Cloud Sandbox (optional):**
   ```bash
   npx ampx sandbox
   ```
   This provisions temporary Cognito + AppSync + DynamoDB resources in your AWS account and writes a gitignored `amplify_outputs.json` automatically read by `src/lib/amplifyConfig.ts`.
2. **Production CI/CD Hosting:**
   - Fork this repository and connect your branch (`main`) in the **AWS Amplify Console**.
   - Amplify automatically detects [`amplify.yml`](amplify.yml), deploys [`amplify/backend.ts`](amplify/backend.ts) via `npx ampx pipeline-deploy`, builds `dist/`, and serves the SPA globally over HTTPS.

### Option B: AWS Amplify Gen 3 PostgreSQL Blueprint
When deploying to an AWS account with Amplify Gen 3 quotas enabled, apply the PostgreSQL + RLS schema in [`migrations/20261211132000_init_opticbench.sql`](migrations/20261211132000_init_opticbench.sql) and verify cross-user isolation with [`scripts/check-rls.mjs`](scripts/check-rls.mjs).

---

## Repository Structure

```text
├── amplify/                  # AWS Amplify Gen 2 backend (Cognito Auth + AppSync/DynamoDB Data)
├── docs/                     # Design system (DESIGN.md), demo script & Builder Center article
├── migrations/               # PostgreSQL Row Level Security SQL blueprint (Amplify Gen 3)
├── scripts/                  # Automated cross-user RLS verification script (check-rls.mjs)
├── src/
│   ├── optics/               # Pure TypeScript optical engine (raytracer, LM-DLS optimizer, glasses,
│   │                         # presets, challenges, walkthrough, glossary, .zmx I/O, Vitest tests)
│   ├── components/           # Drafting Canvas, Lens Data Editor, AnalysisDock (Spot/MTF/Fan/Abbe),
│   │                         # Explore Sidebar, Guided Labs, Community Gallery, Auth & Export modals
│   ├── lib/                  # Amplify configuration & cloud/local-sandbox persistence layer
│   └── i18n.ts               # Full English & Chinese localization dictionary
├── amplify.yml               # AWS Amplify Hosting full-stack CI/CD build spec
├── CONTRIBUTING.md           # Contribution & physics testing guidelines
└── LICENSE                   # MIT License
```

---

## Documentation & Community

- [`README_ZH.md`](README_ZH.md) — 简体中文项目说明与快速上手指南
- [`PRODUCT.md`](PRODUCT.md) — Product vision, target audiences, and design principles
- [`docs/DESIGN.md`](docs/DESIGN.md) — Optical Monograph & Drafting Plate visual language
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — How to report issues, add lenses/glasses, and submit PRs
- [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md) & [`docs/BUILDER_CENTER_ARTICLE.md`](docs/BUILDER_CENTER_ARTICLE.md) — Hackathon walkthrough & architecture write-up

---

## Contributing & License

Contributions are welcome — whether it's new Schott/Ohara glass data, classic optical prescriptions, additional guided labs, MTF/aberration visualizations, or localization improvements! See [`CONTRIBUTING.md`](CONTRIBUTING.md) to get started.

Released under the [MIT License](LICENSE).
