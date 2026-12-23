# OpticBench — Interactive Browser Optical Ray-Tracing Laboratory

<p align="center">
  <strong>English</strong> | <a href="./README_ZH.md">简体中文</a>
</p>

<p align="center">
  <a href="https://opticbench.amplify.app">
    <img src="https://img.shields.io/badge/Live%20Demo-Launch%20OpticBench-C84B31?style=for-the-badge" alt="Live Demo" />
  </a>
  <a href="https://opticbench.amplify.app/?mode=explore">
    <img src="https://img.shields.io/badge/K--12%20Explore-Try%20Interactive%20Lab-15293E?style=for-the-badge" alt="K-12 Explore Mode" />
  </a>
  <a href="https://github.com/lezi1267/opticbench/releases/tag/v2.0.0">
    <img src="https://img.shields.io/badge/Demo%20Video-Watch%202%3A40%201080p-1E6B4B?style=for-the-badge" alt="Watch 2:40 1080p Demo Video" />
  </a>
  <a href="https://github.com/lezi1267/opticbench/actions/workflows/ci.yml">
    <img src="https://github.com/lezi1267/opticbench/actions/workflows/ci.yml/badge.svg" alt="CI Status" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-2E7D32.svg" alt="MIT License" />
  </a>
</p>

> **Live App (Amplify Gen 3):** https://opticbench.amplify.app · **K-12 Explore Mode:** https://opticbench.amplify.app/?mode=explore
> **Stack:** Vite 8 + React 19 + TypeScript + Tailwind CSS v4 · **AWS Amplify Gen 3** (Managed Hosting CDN + Managed PostgreSQL 17 with RLS + Better Auth + PostgREST Data API)
> **Hackathon Track:** `#social-good` (AWS "Amplify Your Ideas" Hackathon) · **Running Cost:** `$0.00 / month` (Amplify Gen 3 Basic Plan)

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
- **Desktop optical CAD suites** (like Zemax OpticStudio) costing `$5,000+` per seat or `$500–$2,000` physical optics benches that under-resourced classrooms cannot afford.

| Dimension | Traditional School Optics Bench | Desktop Optical CAD | **OpticBench (Amplify Gen 3)** |
|---|---|---|---|
| Cost per classroom | `$500–$2,000` hardware + fragile lenses | `$3,000–$5,000+` / seat (Windows-only) | **`$0.00 / month`** (MIT open-source) |
| Hardware & Network | Physical lab room required | High-end Windows PC | **Any browser / Chromebook; 100% client-side 60 fps + offline sandbox fallback** |
| Physics Accuracy | Real glass, hard to quantify aberrations | Exact 3D Snell + MTF + DLS | **Exact 3D conic Snell + 21 glasses + physical MTF + 11 ms LM-DLS** |
| Classroom Reach | Fixed physical kits | Steep specialist jargon | **Dual Mode (`Explore` K-12 + `Engineer`), bilingual `EN`/`中文`, `/?mode=explore#s=...` share links** |

### 1. Exact 3D Optical Physics Engine (`src/optics/`)
- **Exact Conic Ray–Surface Intersection:** Solves $z(r) = \frac{c r^2}{1 + \sqrt{1 - (1+k)c^2 r^2}}$ with Spencer–Murty vertex selection and Citardauq root stability, exact 3D vector Snell refraction & mirror reflection, Total Internal Reflection (TIR), and aperture vignetting checks.
- **Real Fraunhofer Chromatic Dispersion:** Traces **F (486.1 nm)**, **d (587.6 nm)**, and **C (656.3 nm)** wavelengths across **21 materials** (`AIR`, `MIRROR`, plus 19 Schott/special optical glasses, crystals & polymers including `N-BK7`, `N-SF5`, `N-SK16`, `N-F2`, `N-FK51A`, `CaF2`, `Fused Silica`, `N-KZFS4`, `N-SF6`, `N-LASF9`, `PMMA`, `Polycarbonate`, plus continuous custom $n_d / V_d$ Cauchy glass).
- **Synchronous Browser LM-DLS Optimizer:** True **Levenberg–Marquardt Damped Least-Squares (DLS)** optimizer with uniform 2D circular pupil residual vectors, EFFL/LCA operands, finite-difference Jacobians, partial-pivoting Gaussian elimination, and Zemax-style **`MNEG` / `MNCA` physical edge-thickness & air-gap constraints** — converging to textbook Coddington best-form bending in **~11 ms** with **Before/After Ghost Ray Overlay**.

### 2. Interactive Optical Drafting Workbench & 4 Diagnostic Plates
- **Direct Manipulation Canvas:** Drag the **Image Plane / Screen** directly left and right with **emerald magnetic detent** onto the real minimum-RMS **Best Focus** caret (`bestFocusZ`), toggle **Post-Screen dashed rays** (`localStorage` persisted), click curved surfaces with sag-aware hit-testing, and undo/redo up to **50 steps** (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`).
- **Optical Monograph Drafting Plate:** Warm archival vellum default theme (`#F5F2EB`, plus dark observatory theme), ISO 10110 diagonal glass hatching, multi-field ray coloring (`-45°..+45°`), caustic focus zoom, and **11 built-in engineering & K-12 prescriptions**.
- **4 Synchronized Diagnostic Plates (`AnalysisDock`):**
  1. **Spot Diagram** — Airy diffraction disk overlay + interactive **`All / F / d / C`** wavelength filter.
  2. **Physical MTF Curve** — Exact circular-aperture diffraction-limit reference + polychromatic tangential/sagittal MTF (`50 / 100 / 200 lp/mm`).
  3. **Transverse Ray Fan** — Pupil-coordinate ray aberration plot.
  4. **Interactive Abbe Glass Map** — Click any glass on the $n_d$ vs. $V_d$ diagram with a live **Glass Specification Card** to assign materials directly to the active surface.
- **Classroom & Engineering Interoperability:** Export industry-standard **Zemax `.zmx`**, **CSV**, **JSON**, **annotated PNG lab plates** (with live optical telemetry title-block footer), or lossless share URLs (`/#s=...` and `/?mode=explore#s=...`).

### 3. Dual-Audience Learning Experience (`EN` / `中文`)
- **Explore Mode (`/?mode=explore`):** Isolated K-12 laboratory featuring plain-language metrics (`Focal Length`, `Clarity`, `Rainbow Edge`), a **Live Physics Storyteller**, **8 everyday optical models** (including physically exact **Nearsighted Eye + Concave Glasses**, **Farsighted / Reading Glasses**, **Door Peephole**, and **Projector Condenser** models), **multi-element bench stacking** (stack up to 6 convex/concave lenses and mirrors with whole-element highlight), **5 Junior Optics Explorer Missions**, and direct classroom sharing links (`/?mode=explore#s=...`).
- **Engineer Workbench:** Zemax-style Lens Data Editor (LDE) with Vernier fine-tuner, a strictly sequenced **8-Step Guided Telescope Project**, and **6 Deterministically Physics-Graded Optical Labs**.
- **19 Bilingual (`EN` / `中文`) Concept Cards:** Click any optical term for an everyday analogy, formal explanation, equation, and hands-on tip, protected with `notranslate` so browsers never mangle physics nomenclature.

---

## Architecture (AWS Amplify Gen 3)

OpticBench runs end-to-end on **AWS Amplify Gen 3** (`amplify.jsonc` + `migrations/20261211132000_init_opticbench.sql`) on the `$0.00/mo` **Basic Plan** (`us-east-2`), built with the **AWS Agent Toolkit (`aws-amplify` skill)**. When running offline or locally without cloud credentials, it degrades gracefully into a zero-config **Local Sandbox** mode.

```mermaid
flowchart LR
  subgraph Client["Browser Client (Vite 8 + React 19 + TypeScript + Tailwind v4)"]
    Bench["High-DPI 2D Optical Drafting Plate\n(ISO 10110 Hatching · Drag-Screen Snap · Post-Screen Rays)"]
    Engine["Pure TS Exact 3D Ray-Tracing Engine\n(Conic Snell · Physical MTF · 11 ms LM-DLS Solver)"]
    Learn["Dual Mode (Workbench + K-12 Explore)\nMulti-Element Stacking · 6 Labs · 19 Bilingual Cards"]
    SDK["@aws-amplifygen3/backend-client-js\n(Graceful Local Sandbox Fallback)"]
  end

  subgraph AWS["AWS Amplify Gen 3 (us-east-2 · Basic Free Plan)"]
    Host["Managed CDN Hosting + Default WAF\n(amplify.jsonc · dist/ · spa_fallback: /index.html)"]
    Auth["Managed Auth (/auth · Better Auth)\nEmail & Password Sign-Up / Sign-In"]
    Data["PostgREST Data API (/rest)"]
    DB[("Managed PostgreSQL 17 + Strict RLS\noptical_designs · design_snapshots\nchallenge_progress · increment_fork_count()")]
    Auth --> Data --> DB
  end

  Host --> Client
  SDK --> Auth
  SDK --> Data
```

### Security Model (PostgreSQL Row Level Security)
- **Strict Per-Operation RLS (`migrations/20261211132000_init_opticbench.sql`):** All user tables (`optical_designs`, `design_snapshots`, `challenge_progress`) store `owner_id text not null default auth.uid() references auth."user"(id) on delete cascade`, enable RLS explicitly, wrap `(select auth.uid())` in every policy (both `USING` and `WITH CHECK` on `UPDATE`), and grant minimum privileges (`anon` receives zero write grants).
- **Safe Community Fork Counter:** `public.increment_fork_count(uuid)` is scoped with `SECURITY DEFINER set search_path = ''`, granted only to `authenticated`, checks `(select auth.uid()) is not null`, and updates only rows where `is_public = true`.
- **Verified Cross-User Isolation (`scripts/check-rls.mjs`):** Authenticated end-to-end against our Amplify Gen 3 `preview` backend with two separate users + anonymous client:
  `{ aSeesPriv: 1, bSeesPriv: 0, anonSeesPriv: 0, anonSeesPub: 1, bUpdateA: 0 } RLS OK`.

---

## Verified Optical Physics & UX Benchmarks (`pnpm test`)

All optical physics, geometry manufacturability, MTF accuracy, Explore stacking, Gallery search/anonymous publishing, direct sharing/PNG footer formatting, undo/redo history, walkthrough state transitions, K-12 models, and bilingual localization are verified by **93/93 passing Vitest tests** across **8 test suites** (`src/optics/__tests__/`):

| Test Suite / Benchmark | Verification Target | OpticBench Result | Status |
|---|---|---|:---:|
| Thick N-BK7 Lensmaker `EFFL` & `BFL` | Exact analytical formula | Error `< 1e-6 mm` | PASS |
| Parabolic Mirror (`k = -1`) On-Axis | `EFFL = 120 mm`, `LCA = 0`, `RMS = 0` | `RMS < 0.01 µm`, `LCA = 0`, `100%` throughput | PASS |
| Custom Cauchy Abbe Identity | $(n_d - 1)/(n_F - n_C) = V_d$ | Exact to `< 1e-8` | PASS |
| Coddington Best-Form Singlet (`LM-DLS`) | Thin-lens optimum $q \approx 0.74$ | Converges to $q \approx 0.72$, `RMS < 36 µm` | PASS |
| Fraunhofer Achromatic Doublet (`N-BK7` + `N-SF5`) | `EFFL ≈ 100 mm`, `|LCA| < 0.25 mm` | `LCA ≈ 0.000 mm`, `RMS < 35 µm` | PASS |
| Physical Diffraction & Polychromatic MTF | Exact circular aperture MTF at `50 lp/mm` | Matches analytical diffraction MTF & lens ordering | PASS |
| MNEG / MNCA Geometry, Post-Screen & Hit-Testing | All 11 built-in presets + optimized Cooke Triplet | Positive edge thickness, zero crossover, exact sag hit-test | PASS |
| Explore Stacking (`exploreBuilder.test.ts` · 19 tests) | Up to 6 stacked lenses/mirrors + Cassegrain + removal | Positive edge guards & reflective-space handling | PASS |
| Share URL, Gallery Filter, PNG Footer & Undo/Redo (`io` · 15, `galleryFilter` · 14, `history` · 7) | `/?mode=explore#s=...` round-trip, glass/author search, anonymous display, 50-step stack | **8 test files · 93/93 tests passing** | PASS |

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 22.12+** (tested on Node 22 and Node 24)
- **pnpm 10+** (or `npm`)
- **AWS CLI v2** (optional, only for deploying your own Amplify Gen 3 instance)

### Install, Test, Build & Run
```bash
git clone https://github.com/lezi1267/opticbench.git
cd opticbench

# Install dependencies cleanly via pnpm
pnpm install --frozen-lockfile

# Run all 93 optical physics, Explore, Gallery, share/export, history, walkthrough & i18n tests
pnpm test

# Type-check & build production bundle (dist/)
pnpm run typecheck
pnpm run build

# Start local dev server (works immediately in zero-config Local Sandbox mode)
pnpm run dev
```

> No cloud credentials or `.env` file are required to run OpticBench locally — when `AMPLIFY_BACKEND_URL` / `AMPLIFY_BACKEND_PUBLISHABLE_KEY` are unset, the app runs seamlessly in **Local Sandbox** mode with full ray tracing, optimization, labs, `.zmx`/PNG export, and browser `localStorage` persistence.

---

## Deploying Your Own AWS Amplify Gen 3 Instance

1. **Install the AWS Agent Toolkit Amplify Skill (optional for AI-assisted ops):**
   ```bash
   aws agent-toolkit add-skill --skill-name aws-amplify
   ```
2. **Authenticate & Create the App (reads [`amplify.jsonc`](amplify.jsonc) & [`migrations/`](migrations/)):**
   ```bash
   aws login
   aws amplifygen3 create --name opticbench
   ```
3. **Deploy to `preview` first (provisions Managed Postgres, applies SQL migrations, builds `dist/`):**
   ```bash
   aws amplifygen3 deploy --app opticbench --logs
   ```
4. **Verify Cross-User RLS on `preview` (never run against production):**
   Export `AMPLIFY_BACKEND_URL`, `AMPLIFY_BACKEND_PUBLISHABLE_KEY` (from `aws amplifygen3 deployment get`), and a throwaway `CHECK_LOGIN_PASSWORD`, run `node scripts/check-rls.mjs`, then delete the printed test users with `aws amplifygen3 backend user delete --app opticbench --env preview --email <email> --yes`.
5. **Deploy to `production`:**
   ```bash
   aws amplifygen3 deploy --app opticbench --env production --logs
   ```

---

## Repository Structure

```text
├── amplify.jsonc             # AWS Amplify Gen 3 declarative config (build, SPA fallback, Auth)
├── migrations/               # Managed PostgreSQL 17 schema & strict Row Level Security SQL
├── scripts/                  # Automated cross-user RLS verification script (check-rls.mjs)
├── docs/                     # Design system (DESIGN.md), demo script & Builder Center article
├── src/
│   ├── optics/               # Pure TypeScript optical engine (raytracer, LM-DLS optimizer, glasses,
│   │                         # presets, exploreBuilder, history, challenges, walkthrough, io, 93 tests)
│   ├── components/           # Drafting Canvas, Lens Data Editor, AnalysisDock (Spot/MTF/Fan/Abbe),
│   │                         # Explore Sidebar, Guided Labs, Community Gallery, Auth & Export modals
│   ├── lib/                  # @aws-amplifygen3/backend-client-js adapter + Local Sandbox fallback
│   └── i18n.ts               # Complete English & Chinese localization dictionary
├── pnpm-workspace.yaml       # Supply-chain overrides & esbuild build-script allowlist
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
