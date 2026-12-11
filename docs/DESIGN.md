# OpticBench — Interactive Browser Optical Ray-Tracing Laboratory

> **Built from scratch for the AWS "Amplify Your Ideas" Hackathon**  
> **Stack:** Vite + React 19 + TypeScript + Tailwind CSS v4 + **AWS Amplify Gen 3** (Managed Hosting + Managed PostgreSQL + Auth + Row Level Security)  
> **Target Region:** `us-east-2` (Selected Region) · **Target Hosting Plan:** Amplify Gen 3 Basic Plan (**\$0.00/mo**)

---

## 1. Product Vision & Hackathon Positioning

### Problem Statement
Professional optical engineering tools like Ansys Zemax OpticStudio cost thousands of dollars per license and require Windows desktops. Physics students, university optics courses, hobbyists, and engineers reviewing quick concepts lack an instant, zero-install, physically accurate optical workbench in the browser.

### Solution — **OpticBench**
**OpticBench** is an interactive, physically exact browser-based optical design studio backed by **AWS Amplify Gen 3**:

1. **Instant 3-Second Visual Impact (No Login Wall):** Opening the public URL immediately loads a live 60 fps multi-wavelength (**Fraunhofer F / d / C**) Snell's Law ray-tracing bench with classic textbook lenses (Singlet, Achromatic Doublet, Cooke Triplet, Double Gauss, Parabolic Mirror).
2. **Real Physics, Not Thin-Lens Cartoons:** Exact 3D vector ray–conic surface intersection, real optical glass dispersion ($n_d, V_d$ Cauchy/Sellmeier catalog across ~25 public glasses), aperture vignetting & TIR detection, spot diagrams with Airy disk reference, ray aberration fans, interactive Abbe ($n_d - V_d$) glass map, and a live 1-click **Auto-Optimize** solver.
3. **Guided Optical Lab Challenges (Gamified Education):** 6 deterministic, physics-graded labs (e.g., *Bending Out Spherical Aberration*, *Crafting an Achromatic Doublet*, *Aspheric F/1.5 Perfection*, *Cooke Triplet Wide-Field*) that automatically verify focal length, F/#, RMS spot radius, and chromatic focal shift.
4. **Full-Stack AWS Amplify Gen 3 Integration:**
   - **Amplify Gen 3 Auth** (`@aws-amplifygen3/backend-client-js`): Email/password accounts.
   - **Managed PostgreSQL + Strict RLS (`migrations/*.sql`)**: Private & public optical prescriptions, version snapshots for before/after ray comparison, community gallery with 1-click **Fork / Remix**, and cloud-synced lab completion progress.
   - **Graceful Degradation:** Even without signing in (or if a free-plan backend pauses after 7 idle days), the full optical engine, presets, challenges, local draft storage, and URL-encoded prescription sharing work seamlessly at 60 fps.

---

## 2. System Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser Client (Vite + React 19 + TS + Tailwind v4)"]
    UI["Precision Optical Workbench UI\n(EN / 中文 Toggle)"]
    Engine["Exact 3D Ray-Tracing Engine\n(Snell + Conic + F/d/C Dispersion)"]
    Opt["Browser Optimizer\n(Damped Least-Squares / Nelder-Mead)"]
    Grader["Deterministic Lab Grader\n(6 Physics Challenges)"]
    SDK["@aws-amplifygen3/backend-client-js\ncreateClient(URL, PublishableKey)"]
    UI --> Engine
    UI --> Opt
    UI --> Grader
    UI --> SDK
  end

  subgraph Amplify["AWS Amplify Gen 3 (us-east-2 · Basic Free Plan)"]
    CDN["Managed Hosting & CDN\n(dist/ + spa_fallback: /index.html)\nAuto HTTPS + Managed WAF"]
    Auth["Managed Auth (/auth)\nEmail & Password · JWT"]
    API["PostgREST Data API (/rest)\nEnforces Grants + RLS"]
    PG[("Managed PostgreSQL\npublic.optical_designs\npublic.design_snapshots\npublic.challenge_progress")]
    Auth --> API
    API --> PG
  end

  CDN -->|Static Bundle + Inlined Backend Config| Browser
  SDK -->|HTTPS + apikey + Bearer JWT| Auth
  SDK -->|HTTPS + apikey + Bearer JWT| API
```

### Why Vite + React 19 + TypeScript (Over Next.js SSR) for This Project
| Dimension | Vite + React 19 SPA + Amplify Gen 3 Backend | Next.js 16 SSR + Adapter |
|---|---|---|
| **Windows Non-ASCII Workspace Path** | Zero path encoding friction | Turbopack has known issues with Chinese/space paths on Windows |
| **Runtime & Cold Start** | Pure CDN static delivery + direct Data API; **0 ms cold start** | Requires `@aws-amplifygen3/adapter-nextjs` + compute cold starts |
| **Amplify Gen 3 Config** | Clean `output_directory: "dist"` + `"spa_fallback": "/index.html"` | Adapter wrapper required |
| **60 fps Optical Canvas** | Ideal — all physics, rendering & optimization run purely client-side | Identical client-side rendering anyway |
| **AWS Cost** | **\$0.00/mo** on Amplify Gen 3 Basic Plan | Basic Plan, slightly heavier builds |

---

## 3. Exact Optical Physics Engine Specification

All calculations live in pure, unit-tested TypeScript modules under `src/optics/` (zero React/DOM dependencies, verifiable with Vitest):

### 3.1 Optical Surface Model
Each surface $i \in \{1, \dots, N\}$ is defined by:
- `id`: string
- `label`: optional name (e.g., `"Front Crown"`, `"Cemented Interface"`, `"Stop"`)
- `radius`: Radius of curvature $R$ in mm (`Infinity` = planar)
- `thickness`: Axial distance $d$ to next surface in mm
- `semiDiameter`: Clear aperture half-height $a$ in mm
- `conic`: Conic constant $k$ ($k=0$ sphere, $k=-1$ paraboloid, $k < -1$ hyperboloid, $-1 < k < 0$ prolate ellipsoid)
- `material`: Glass ID from catalog (`AIR`, `MIRROR`, `N-BK7`, `N-SF5`, `N-SF11`, `N-F2`, `N-LAK9`, `N-SK16`, `N-FK51A`, `FUSED_SILICA`, `CAF2`, `N-LASF9`, `PMMA`, `CUSTOM`) + optional custom $(n_d, V_d)$
- `isStop`: boolean (aperture stop flag)
- `varRadius` / `varThickness` / `varConic`: boolean flags for the browser auto-optimizer

### 3.2 Exact Ray–Conic Surface Intersection
For a ray $\mathbf{P}(t) = \mathbf{P}_0 + t\mathbf{D}$ intersecting a vertex-centered conic surface $F(x, y, z) = c(x^2 + y^2) + c(1+k)z^2 - 2z = 0$ (where $c = 1/R$):
- Solve exact quadratic $A t^2 + B t + C = 0$ in local surface coordinates with numerically stable Citardauq root selection (handles $c \to 0$ flat limit without division by zero).
- Exact surface normal $\mathbf{N} = \nabla F / \|\nabla F\|$ oriented opposing incoming ray.
- Aperture check: $\sqrt{x^2 + y^2} \le \text{semiDiameter}$ (otherwise mark ray as clipped/vignetted).

### 3.3 Exact Vector Snell's Law & Reflection
- **Refraction** ($\mu = n_1(\lambda) / n_2(\lambda)$):
  - $\cos\theta_i = -\mathbf{D} \cdot \mathbf{N}$
  - $\sin^2\theta_t = \mu^2 (1 - \cos^2\theta_i)$
  - If $\sin^2\theta_t > 1 \Rightarrow$ mark ray as **Total Internal Reflection (TIR)**.
  - Else $\mathbf{D}' = \mu \mathbf{D} + (\mu \cos\theta_i - \sqrt{1 - \sin^2\theta_t}) \mathbf{N}$.
- **Reflection (`MIRROR`)**:
  - $\mathbf{D}' = \mathbf{D} - 2(\mathbf{D} \cdot \mathbf{N})\mathbf{N}$.

### 3.4 Dispersion & Fraunhofer Wavelengths
- Three canonical spectral lines traced simultaneously:
  - **F-line (Blue):** $\lambda_F = 486.13\text{ nm}$ (`#38BDF8`)
  - **d-line (Primary Reference / Sodium-Yellow):** $\lambda_d = 587.56\text{ nm}$ (`#FACC15`)
  - **C-line (Red):** $\lambda_C = 656.27\text{ nm}$ (`#FB7185`)
- Catalog glasses store verified Schott/public Sellmeier/Cauchy coefficients; custom glass sliders derive $n(\lambda)$ from $(n_d, V_d)$ via two-term Cauchy dispersion calibrated to $V_d = (n_d - 1)/(n_F - n_C)$.

### 3.5 Optical Telemetry & Analysis Views
1. **Paraxial ABCD Matrix Solver**: Exact `EFFL`, `BFL`, `F/#`, entrance/exit pupil location, magnification.
2. **Real Marginal & Chromatic Focus Metrics**:
   - **LSA (Longitudinal Spherical Aberration)**: $z_{\text{marginal}}(d) - z_{\text{paraxial}}(d)$
   - **LCA (Longitudinal Chromatic Aberration)**: $z_{\text{paraxial}}(C) - z_{\text{paraxial}}(F)$
   - **RMS Spot Radius (µm)**: 2D hexapolar/grid pupil sampling across all active wavelengths and field angles, compared against diffraction-limited **Airy Disk Radius** ($r_{\text{Airy}} = 1.22 \lambda_d F/\#$).
3. **Interactive Diagnostic Charts**:
   - **Spot Diagram**: Multi-wavelength scatter at image plane + Airy disk circle.
   - **Transverse Ray Aberration Fan**: $\Delta y'(p_y)$ for F/d/C lines.
   - **Abbe Glass Diagram ($n_d$ vs reversed $V_d$)**: Highlights active lens glasses; clicking a glass node swaps the selected surface's material live.
4. **Live Auto-Optimizer**: Bounded Nelder-Mead / Levenberg-Marquardt damped least-squares solver minimizing merit function $M = w_1 \text{RMS}^2 + w_2 (\text{EFFL} - \text{EFFL}_{\text{target}})^2 + w_3 \text{LCA}^2$ over user-checked variable surfaces, showing before/after ghost rays and merit improvement.

---

## 4. Built-In Textbook Presets & 6 Guided Challenges

### Classic Public Presets (Immediate Exploration)
1. **N-BK7 Biconvex Singlet** (`EFFL ≈ 100 mm`, `F/4`) — clearly exposes both spherical and chromatic aberration.
2. **Fraunhofer Achromatic Doublet** (`N-BK7 + N-SF5`, `EFFL = 100 mm`, `F/4`) — dramatic color correction showcase.
3. **Cooke Triplet** (`N-SK16 / N-F2 / N-SK16`, `EFFL = 50 mm`, `±15°` field) — classic wide-field 3-element photographic lens.
4. **Double Gauss 50mm** — symmetric fast photographic objective showcase.
5. **Parabolic Reflective Telescope** (`MIRROR`, $k = -1$) — zero chromatic aberration & zero on-axis spherical aberration.

### 6 Deterministic Physics Challenges (`#social-good` Education Mode)
| # | Lab Title | Target Criteria (Auto-Graded by Physics Engine) | Optical Concept Taught |
|---|---|---|---|
| 1 | **Focus Calibration** | `EFFL` within `100 ± 2 mm`, ≥90% rays unclipped | Lensmaker's equation & focal length |
| 2 | **Tame Spherical Aberration** | `EFFL = 100 ± 2 mm`, `RMS Spot < 65 µm` (single N-BK7 lens) | Coddington shape / bending factor |
| 3 | **Achromatic Doublet** | `EFFL = 100 ± 3 mm`, `\|LCA\| < 0.15 mm`, `RMS < 35 µm` | Crown + Flint Abbe number pairing |
| 4 | **Aspheric Fast Lens (F/1.5)** | `EFFL = 60 ± 2 mm`, `F/# ≤ 1.6`, `RMS < 5 µm` | Conic constant $k$ & zero spherical aberration |
| 5 | **Wide-Field Cooke Triplet** | `EFFL = 50 ± 2 mm`, `0°` & `12°` field `RMS < 40 µm` | Stop positioning & off-axis coma/astigmatism |
| 6 | **Apochromat Mastery** | `EFFL = 100 ± 3 mm`, `\|LCA\| < 0.05 mm`, `RMS < 15 µm` | Secondary spectrum & fluorite/ED glass (`CaF2`/`N-FK51A`) |

---

## 5. AWS Amplify Gen 3 Backend & Database Design

### 5.1 `amplify.jsonc` Plan
```jsonc
{
  "name": "opticbench",
  "deploy": {
    "install": "pnpm install --frozen-lockfile",
    "build": "pnpm run build",
    "output_directory": "dist"
  },
  "spa_fallback": "/index.html",
  "backend": {
    "auth": {
      "appName": "OpticBench",
      "emailAndPassword": {
        "enabled": true,
        "minPasswordLength": 8
      }
      // Local dev origin added only during Option A preview-backend dev;
      // env.production.backend.auth omits localhost origins.
    }
  },
  "env": {
    "preview": {},
    "production": {
      "backend": {
        "auth": {
          "appName": "OpticBench",
          "emailAndPassword": {
            "enabled": true,
            "minPasswordLength": 8
          }
        }
      }
    }
  }
}
```

### 5.2 PostgreSQL Schema & Row Level Security (`migrations/<timestamp>_init_opticbench.sql`)
Strict adherence to Amplify Gen 3 security rules:
- All tables live in `public`; `owner_id` is `text not null default auth.uid() references auth."user"(id) on delete cascade`.
- Every table has `alter table ... enable row level security`, explicit `GRANT` statements, per-operation policies using `(select auth.uid())`, and `UPDATE` policies with both `USING` and `WITH CHECK`.
- Never disable RLS, never use `USING (true)` on private tables.

| Table | Purpose | Access Pattern (RLS + Grants) |
|---|---|---|
| `public.optical_designs` | Saved personal & published community lens designs (with `slug`, `prescription jsonb`, `metrics jsonb`, `is_public`, `forked_from_id`) | `SELECT` (`anon`, `authenticated`): `is_public = true OR owner_id = (select auth.uid())`<br>`INSERT / UPDATE / DELETE` (`authenticated`): owner-only |
| `public.design_snapshots` | Version history snapshots for before/after ray overlay comparison | `SELECT / INSERT / DELETE` (`authenticated`): owner-only |
| `public.challenge_progress` | Best RMS/LCA scores & completion status per guided lab | `SELECT / INSERT / UPDATE / DELETE` (`authenticated`): owner-only |
| `public.increment_fork_count(target_id uuid)` | Safe `security definer` (`set search_path = ''`) RPC to increment `fork_count` when remixing a public design | `GRANT EXECUTE` to `authenticated` only; updates only when `is_public = true` |

### 5.3 Frontend SDK Wiring (`src/lib/backend.ts`)
- `vite.config.ts` inlines `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` via `define`.
- Lazy singleton `getBackendClient()` checks whether both env vars are configured; if absent (offline/local preview without backend), cleanly runs in **Local Sandbox Mode** with transparent status indicator and zero uncaught errors.
- Auth flows strictly use Amplify Gen 3 SDK (`backend.auth.signUp.email`, `signIn.email`, `getSession`, `signOut`), never Supabase-only methods.

---

## 6. Visual Design System (Precision Optical Bench)

- **Design Mode:** `Operate` (scientific instrument precision, instant scannability, zero decorative SaaS fluff).
- **Color Palette (Dark-Room Optical Bench + Optional Lab Paper Light Theme):**
  - Bench Void Canvas: `#090D12` with subtle millimeter grid (`#141C26` minor, `#1E293B` major)
  - Instrument Surface: `#11161E` panels, `#161D27` elevated controls, `#222C3A` crisp 1px hairlines
  - Spectral Ray Colors (physically grounded Fraunhofer lines):
    - **F-line (486 nm):** `#38BDF8` (Cyan-Blue)
    - **d-line (588 nm):** `#FACC15` (Sodium Amber-Gold)
    - **C-line (656 nm):** `#FB7185` (H-Alpha Crimson)
  - Lens Glass Fill: subtle translucent refractive gradient scaled by $n_d$ (`rgba(148, 210, 255, 0.14)` for Crown, `rgba(251, 191, 36, 0.14)` for high-index Flint) with crisp specular edge strokes.
- **Typography:**
  - UI Labels: `Inter` / system sans-serif
  - Optical Numbers & LDE Table: `JetBrains Mono` with `font-variant-numeric: tabular-nums` so values never jump while scrubbing sliders.
- **Workspace Layout:**
  - **Top Command Bar (48px):** Logo + Active Design Title + View Switcher (`Workbench` / `Lab Challenges` / `Community Gallery`) + `Auto-Optimize` + `Share / Export (.zmx / SVG / JSON)` + `EN/中文` + Auth Pill.
  - **Left/Center Optical Canvas (~65% width):** Full-bleed interactive 2D ray bench (zoom/pan, hover ray readout, ghost snapshot overlay, wavelength toggles) + floating **First-Order Telemetry Strip** (`EFFL`, `BFL`, `F/#`, `RMS Spot`, `LSA`, `LCA`) + resizable bottom **Analysis Dock** (`Spot Diagram` | `Ray Fan` | `Abbe Glass Map`).
  - **Right Inspector (~360px):** Compact **Lens Data Editor (LDE)** with direct sliders, glass badges, conic $k$, optimizer `Var` toggles, and **Source Panel** (EPD, Field Angle, Ray Density, Wavelengths).

---

## 7. Implementation Roadmap & Hackathon Submission Checklist

### Phased Build Plan
1. **Phase 1 — Project Scaffold & Optical Physics Core (`src/optics/`)**: Vite + React 19 + TS + Tailwind v4 setup (using `pnpm` + `D:\.pnpm-store`), exact 3D conic ray tracer, glass dispersion catalog, paraxial ABCD metrics, spot/ray-fan evaluators, browser optimizer, `.zmx` exporter, and Vitest unit tests verifying analytical focal lengths & Snell invariants.
2. **Phase 2 — Precision Optical Workbench UI (`src/components/`)**: High-DPI Canvas 2D bench renderer, Lens Data Editor with instant scrubbers, Spot Diagram, Ray Fan, Interactive Abbe Map, Ghost Snapshot overlay, Light/Dark themes, and full `EN / 中文` i18n.
3. **Phase 3 — 6 Guided Optical Lab Challenges & Interactive Grader**: Live pass/fail criteria HUD, step hints, celebration feedback, and local/cloud progress sync.
4. **Phase 4 — AWS Amplify Gen 3 Full-Stack Wiring**: `amplify.jsonc`, `migrations/<timestamp>_init_opticbench.sql`, `@aws-amplifygen3/backend-client-js` Auth modal, My Designs cloud drawer, Snapshot history, Community Gallery + Public Share Link (`/share/:slug`) + 1-click Fork, and automated RLS policy verification script (`scripts/check-rls.mjs`).
5. **Phase 5 — Cloud Deployment & Verification (`us-east-2`)**: Add minimal Amplify Gen 3 IAM permission to `cli-dev-90d`, deploy to `preview`, run automated RLS + headless browser verification, and on explicit user approval promote/deploy to `production`.
6. **Phase 6 — Hackathon Submission Kit**: Polished `README.md` with architecture diagram & live URL, 3-minute demo video script, and 500+ word English AWS Builder Center article covering all 6 required prompts (including Agent Toolkit + Amplify Skill proof & \$0 cost breakdown).
