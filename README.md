# OpticBench — Interactive Browser Optical Ray-Tracing Laboratory

> **Hackathon Track:** `#social-good` (AWS "Amplify Your Ideas" Hackathon)
> **Stack:** Vite + React 19 + TypeScript + Tailwind CSS v4 · **AWS Amplify Gen 3** (Managed Hosting + Managed PostgreSQL + Auth + Row Level Security)
> **Live Demo:** _Updating upon AWS Amplify Gen 3 `us-east-2` deploy (`preview` → `production`)_ · **Running Cost:** **\$0.00 / month** (Amplify Gen 3 Basic Plan)

**OpticBench** brings real, physically exact optical engineering out of \$5,000+ Windows-only desktop CAD licenses and into a free, instant, zero-install browser laboratory for **K-12 students, science classrooms, university optics courses, and engineers worldwide**.

---

## Why OpticBench Matters (`#social-good`)

Learning real lens design is caught between two extremes:
- **Oversimplified thin-lens applets** that hide glass dispersion, spherical aberration, and real compound design; and
- **\$5,000+ Windows-only optical CAD suites** (like Zemax OpticStudio) that price out students, classrooms, and self-learners.

OpticBench closes that gap with real physics, disciplined scientific UI, and full-stack cloud sharing on AWS Amplify Gen 3:

- **Zero-Barrier 60 fps Physics Engine (`src/optics/`):** Exact 3D vector ray–conic surface intersection ($z(r) = \frac{c r^2}{1 + \sqrt{1 - (1+k)c^2 r^2}}$) using Spencer–Murty vertex selection and Citardauq root stability, exact 3D Snell refraction & mirror reflection, Total Internal Reflection (TIR) & aperture vignetting checks, and real Fraunhofer **F (486.1 nm) / d (587.6 nm) / C (656.3 nm)** dispersion across **21 real optical materials** (`N-BK7`, `N-SF5`, `N-SK16`, `N-F2`, `N-FK51A`, `CaF2`, `N-KZFS4`, optical polymers, plus continuous custom $n_d / V_d$ Cauchy glass).
- **Synchronous Browser DLS Auto-Optimizer:** True **Levenberg–Marquardt Damped Least-Squares (DLS)** optimizer with uniform 2D circular pupil residual vectors, EFFL/LCA operands, finite-difference Jacobian, and partial-pivoting Gaussian elimination — converging to textbook Coddington best-form bending in **~11 ms**.
- **Optical Monograph & Drafting Plate UI:** Warm archival vellum drafting bench (`#F5F2EB`) + Prussian Navy vertical rail (`#15293E`), ISO 10110 diagonal glass cross-hatching, multi-field angle editor (`0°`, `0°/7°/14°`, `±10°`, custom `-45°..+45°`), Blank Optical Bench + quick-insert optical elements (`+ Singlet`, `+ Doublet`, `+ Mirror`, `+ Surface`), Zemax-style Lens Data Editor (LDE) with Vernier fine-tuner, **Spot Diagram** (with Airy disk), **Transverse Ray Fan**, clickable **Abbe Glass Map**, and **Before/After Ghost Ray Overlay**.
- **Built for K-12 Classrooms & University Labs Alike (Dual Mode):**
  - **Explorer Mode (`?mode=explore` for K-12 & Curious Beginners):** Plain-language metrics (`Focal Length`, `Clarity`, `Rainbow Edge`), a dynamic **Live Physics Storyteller**, 6 everyday optical models—including a **physically exact Nearsighted Eye + Concave Eyeglasses Simulator** (`Retina` plane focus shift!), **Magnifying Glass**, **Rainbow Crystal (`N-SF6`)**, **Solar Cooker Mirror**, **Star Telescope**, and **Camera Wide-Angle Lens**—plus a **5-Mission Junior Optics Explorer** adventure.
  - **Engineer Mode (University & Optical CAD):** Strict 8-Step Guided Telescope Project, Zemax-style Lens Data Editor, and **6 Deterministically Physics-Graded Optical Labs**.
  - **18 Bilingual (`EN` / `中文`) One-Click Concept Cards with Everyday Analogies:** Every metric opens a plain-language everyday metaphor, formal explanation, equation, and hands-on tip.
- **Full-Stack AWS Amplify Gen 3 Backend:** Email/password auth (`@aws-amplifygen3/backend-client-js`), Managed PostgreSQL with strict Row Level Security (`migrations/20261211132000_init_opticbench.sql`), personal Saved Benches, Before/After Snapshots, public Community Gallery with 1-click **Fork & Remix**, cloud-synced lab progress, graceful Local Sandbox fallback when signed out, and industry-standard **Zemax `.zmx` / CSV / JSON / PNG** export.

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["Browser Client (Vite + React 19 + TS + Tailwind v4)"]
    Bench["High-DPI 2D Optical Drafting Plate\n(ISO 10110 Hatching + Multi-Field + Zoom Focus)"]
    Engine["Pure TS Exact 3D Ray-Tracing Engine\n(Conic Snell + Paraxial ABCD + LM-DLS Optimizer)"]
    Learn["8-Step Guided Project + 6 Optical Labs\n+ 18 Bilingual Concept Cards"]
    SDK["@aws-amplifygen3/backend-client-js"]
  end

  subgraph AWS["AWS Amplify Gen 3 (us-east-2 · Basic Free Plan)"]
    Host["Managed CDN Hosting\n(dist/ + spa_fallback: /index.html)\nAuto HTTPS + Managed WAF"]
    Auth["Managed Auth (/auth)"]
    Data["PostgREST Data API (/rest)"]
    DB[("Managed PostgreSQL + RLS\noptical_designs · design_snapshots\nchallenge_progress")]
    Auth --> Data --> DB
  end

  Host --> Client
  SDK --> Auth
  SDK --> Data
```

---

## Verified Optical Physics Benchmarks (`pnpm test`)

Every claim is backed by automated Vitest benchmarks (`src/optics/__tests__/raytracer.test.ts`, `walkthrough.test.ts`, and `k12.test.ts`, **20/20 passing**):

| Benchmark | Theoretical Value | OpticBench Engine | Error / Result |
|---|---:|---:|---:|
| Thick N-BK7 Lensmaker `EFFL` & `BFL` | `100.000000 mm` | `100.000000 mm` | `< 1e-13 mm` |
| Parabolic Mirror (`k = -1`) On-Axis `RMS` & `LCA` | `0.000 µm` / `0 mm` | `< 0.001 µm` / `0.000 mm` | Exact conic focus |
| Custom Cauchy Abbe Identity $(n_d - 1)/(n_F - n_C)$ | Exact $V_d$ | Exact $V_d$ | `< 1e-8` |
| Coddington Best-Form Singlet (`LM-DLS` from symmetric start) | $q \approx 0.7397$ (thin-lens) | $q = 0.7184$, RMS `144.3 → 32.9 µm` | Converged in `11.2 ms` (20 iter) |
| Fraunhofer Achromatic Doublet (`N-BK7` + `N-SF5`) | `EFFL = 100 mm`, `LCA ≈ 0` | `100.00 mm`, `LCA = 0.000 mm`, `RMS = 7.82 µm` | Diffraction-grade |
| 6 Guided Optical Labs + K-12 Models + 8-Step Walkthrough | Deterministic physics pass + Myopia Retina fix + anti-skip | All 6 labs (< 20 ms), Myopia `1596 → 223 µm` on Retina | **20/20 Vitest PASS** |

---

## Local Development & Verification

### Prerequisites
- **Node.js 22.12+** (tested on Node 24)
- **pnpm** (or npm)
- **AWS CLI v2** with `aws amplifygen3` (for cloud deployment)

### Install, Test & Run Locally
```bash
pnpm install
pnpm test        # Runs all 20 Vitest optical physics, K-12 myopia/dispersion, DLS & walkthrough tests
pnpm run build   # TypeScript strict check + Vite production bundle (dist/)
pnpm run dev     # Starts local dev server (works immediately in Local Sandbox mode)
```

---

## Deploying to AWS Amplify Gen 3 (`$0.00` Basic Plan)

Configured declaratively via [`amplify.jsonc`](amplify.jsonc) and [`migrations/20261211132000_init_opticbench.sql`](migrations/20261211132000_init_opticbench.sql):

```bash
# 1. Verify AWS CLI credentials and selected Region
aws amplifygen3 app list --region us-east-2

# 2. Create the Amplify Gen 3 app (first time only)
aws amplifygen3 create --name opticbench --region us-east-2

# 3. Deploy to preview (provisions Managed Postgres + Auth + applies RLS migrations)
aws amplifygen3 deploy --region us-east-2

# 4. Run automated cross-user RLS verification against preview
AMPLIFY_BACKEND_URL="<preview-url>" \
AMPLIFY_BACKEND_PUBLISHABLE_KEY="<preview-key>" \
CHECK_LOGIN_PASSWORD="<throwaway-password>" \
node scripts/check-rls.mjs

# 5. Promote to production after preview verification
aws amplifygen3 deploy -e production --region us-east-2
```

> **Free-Plan Operational Note:** On the Amplify Gen 3 Basic (Free) plan, an idle backend pauses automatically after 7 unused days while preserving all data. Run `aws amplifygen3 backend resume` to wake it; meanwhile, the static frontend and full client-side ray-tracing engine remain 100% live at zero cost.

---

## Documentation & Hackathon Submission Kit

- [`PRODUCT.md`](PRODUCT.md) — Product vision, audience, and core principles
- [`docs/DESIGN.md`](docs/DESIGN.md) — Optical Monograph & Drafting Plate visual system
- [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md) — 3-minute English demo walkthrough script
- [`docs/BUILDER_CENTER_ARTICLE.md`](docs/BUILDER_CENTER_ARTICLE.md) — AWS Builder Center hackathon submission article
- [`scripts/check-rls.mjs`](scripts/check-rls.mjs) — Automated end-to-end PostgreSQL RLS verification script

## Built with AWS Agent Toolkit

Every AWS layer—from `amplify.jsonc` SPA routing and Vite build-time `AMPLIFY_BACKEND_URL` / `AMPLIFY_BACKEND_PUBLISHABLE_KEY` inlining to PostgreSQL Row Level Security policies (`(select auth.uid())`, explicit `GRANT`s, `WITH CHECK`, and `SECURITY DEFINER set search_path = ''`)—was designed and verified using the official **AWS Agent Toolkit** (`aws-amplify` Gen 3 skill).

## License

[MIT](LICENSE)
