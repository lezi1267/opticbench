# Building OpticBench: A Zero-Cost, Physically Exact Optical Ray-Tracing Lab in the Browser with AWS Amplify Gen 3

> **Category:** `#social-good` · **AWS "Amplify Your Ideas" Hackathon**
> **Live Application:** `[INSERT LIVE AMPLIFY GEN 3 URL HERE]`
> **GitHub Repository:** `https://github.com/lezi1267/opticbench`
> **3-Minute Demo Video:** `[INSERT DEMO VIDEO URL HERE]`
> **Monthly Operating Cost:** **\$0.00 / month** (AWS Amplify Gen 3 Basic Plan, `us-east-2`)

---

## 1. Project Overview

**OpticBench** is an open-source, zero-install interactive optical ray-tracing laboratory running in any modern browser. Instead of cartoonish thin-lens classroom diagrams, OpticBench executes exact 3D conic ray–surface intersection, exact 3D vector Snell refraction and reflection, Fraunhofer **F (486.1 nm) / d (587.6 nm) / C (656.3 nm)** chromatic dispersion across 21 real optical glass materials, live Spot Diagrams (with Airy diffraction disk), Transverse Ray Fans, an interactive Abbe Glass Map, and a synchronous browser **Levenberg–Marquardt Damped Least-Squares (DLS)** auto-optimizer.

On the full-stack side, OpticBench is built end-to-end with **AWS Amplify Gen 3** (`amplify.jsonc`) and the **AWS Agent Toolkit** (`aws-amplify` skill): global managed CDN hosting with SPA fallback, managed email/password authentication, Managed PostgreSQL with strict Row Level Security (RLS), personal saved optical benches, before/after ghost ray snapshots, a public Community Gallery with one-click **Fork & Remix**, cloud-synced progress across 6 physics-graded labs, and industry-standard **Zemax `.zmx` / CSV / JSON / PNG** export.

---

## 2. The Problem We Solved (`#social-good`)

Students learning geometric optics and lens design face a frustrating cliff:
1. **Introductory web applets** rely on ideal thin-lens approximations ($1/f = 1/s + 1/s'$) that hide spherical aberration, chromatic focal shift, glass dispersion, and compound doublet trade-offs.
2. **Real optical CAD tools** (such as Zemax OpticStudio) cost thousands of dollars per seat, are locked to Windows, and overwhelm newcomers with unguided spreadsheets and cryptic jargon (`EFFL`, `BFL`, `LCA`, `LSA`, `Conic k`, `Abbe Vd`).

OpticBench eliminates both the **financial barrier** and the **learning cliff** across **K-12 classrooms and university labs**:
- **Dual Audience Modes (`Explore` for K-12 vs `Engineer` for University/Pro):** Teachers can share `/?mode=explore` straight to elementary and middle school classrooms—switching to plain-language metrics (`Focal Length`, `Clarity`, `Rainbow Edge`), a dynamic **Live Physics Storyteller**, a **5-Mission Junior Optics Explorer** adventure, and 6 everyday optical models including a **physically exact Nearsighted Eye + Concave Glasses simulator** (watching focus jump from 10 mm in front of the retina right onto the retina as you adjust prescription strength!). One click upgrades curious learners to full Engineer Mode.
- **Zero-barrier entry:** Anyone can open the URL—without even creating an account—and drag lens curvatures, thicknesses, field angles, and Schott glasses at 60 fps.
- **Strict 8-Step Guided Project (Engineer Mode):** Walks a complete beginner from a Blank Optical Rail to building, diagnosing, DLS-optimizing, field-testing, saving, and exporting a diffraction-grade 100 mm Achromatic Telescope Objective.
- **18 Bilingual (`EN` / `中文`) One-Click Concept Popovers:** Clicking any metric or parameter opens an **Everyday Analogy** alongside the formal explanation, equation, and hands-on tip.
- **6 Deterministically Graded Optical Labs:** Real ray-tracing verification for Focus Calibration, Coddington Best-Form Bending, Fraunhofer Doublets, Fast F/1.5 Aspherics, Parabolic Mirrors, and Fluorite Apochromats.

---

## 3. The "Aha!" Moment

Our biggest "aha!" moment happened when we benchmarked OpticBench's optimizer against 19th-century analytical lens theory—and caught a subtle algorithmic trap in our first prototype.

Initially, we implemented a derivative-free Nelder–Mead simplex optimizer. When tested on a classic symmetric `N-BK7` F/4 singlet (`R1 = +100 mm`, `R2 = -100 mm`), Nelder–Mead stalled on the curved constant-focal-length valley at shape factor $q = 0.0075$, leaving the lens nearly symmetric.

We replaced it with a true **Levenberg–Marquardt Damped Least-Squares (LM-DLS)** solver operating over a uniform 2D circular pupil residual vector, with finite-difference Jacobians and partial-pivoting Gaussian elimination. On the very next test run—in **11.2 milliseconds** and **20 iterations** right inside the browser—OpticBench independently rediscovered **Henry Coddington's 1829 best-form singlet shape**:
- Radii converged from `+100 / -100 mm` to **`+59.88 / -365.45 mm`** ($q = 0.7184$, closely tracking thin-lens theory $q = 0.7397$ while accounting for real 6 mm center thickness);
- On-axis **RMS spot radius collapsed from `144.31 µm` to `32.86 µm`**;
- On a Fraunhofer `N-BK7 + N-SF5` doublet, LM-DLS locked `EFFL = 100.00 mm`, collapsed longitudinal chromatic aberration to **`LCA = 0.000 mm`**, and dropped `RMS` to **`7.82 µm`**, while leaving dashed **ghost rays** behind so students literally watch chromatic blur disappear.

All 22 automated Vitest checks (`src/optics/__tests__/raytracer.test.ts`, `walkthrough.test.ts`, and `k12.test.ts`) verify analytical textbook accuracy down to `< 1e-13 mm` on thick-lens Lensmaker formulas, exact zero spherical/chromatic aberration on a `k = -1` parabolic mirror, exact retina-plane myopia correction (`RMS 1596 → 223 µm`), and Zemax-grade positive edge thickness / zero collision across all 8 presets and optimized multi-element lenses.

---

## 4. Architecture & How AWS Agent Toolkit (`aws-amplify` Skill) Accelerated Development

```mermaid
flowchart LR
  subgraph Client["Browser Client (Vite + React 19 + TS + Tailwind v4)"]
    Bench["Optical Monograph Drafting Canvas\n(ISO 10110 Hatching + Multi-Field)"]
    Engine["Pure TS Exact 3D Conic Ray-Tracer\n+ Levenberg-Marquardt DLS Solver"]
    Learn["8-Step Guided Project + 6 Labs\n+ 18 Bilingual Concept Cards"]
    SDK["@aws-amplifygen3/backend-client-js"]
  end

  subgraph AWS["AWS Amplify Gen 3 (us-east-2 · Basic Free Plan)"]
    Host["Managed CDN Hosting\n(dist/ + spa_fallback: /index.html)"]
    Auth["Managed Auth (/auth)"]
    Data["PostgREST Data API (/rest)"]
    DB[("Managed PostgreSQL + Strict RLS\noptical_designs · design_snapshots\nchallenge_progress")]
    Auth --> Data --> DB
  end

  Host --> Client
  SDK --> Auth
  SDK --> Data
```

Using the official **AWS Agent Toolkit** (`aws-amplify` Gen 3 skill) directly prevented five classic full-stack deployment mistakes before we ever wrote production code:

1. **Declarative `amplify.jsonc` & SPA Deep-Link Routing:** Instead of adding a catch-all `"/*"` route (which accidentally serves `index.html` for missing JS/CSS assets), the `aws-amplify` skill guided us to set `"spa_fallback": "/index.html"` alongside `output_directory: "dist"` for Vite—so `/labs`, `/gallery`, and `/share/:slug` reload cleanly with HTTP `200`.
2. **Vite Build-Time Backend Inlining:** Because `createClientFromEnv()` only works in Node/SSR, the skill reminded us to inline `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` via Vite's `define` config (`vite.config.ts`) and instantiate `createClient(url, key)` in `src/lib/backend.ts`, with automatic Local Sandbox fallback when those variables are unset during local development.
3. **Exact Amplify Gen 3 Auth SDK Methods:** Avoided guessing legacy or third-party auth APIs by using `@aws-amplifygen3/backend-client-js` directly (`backend.auth.signUp.email`, `signIn.email`, `getSession`, `signOut`).
4. **Strict PostgreSQL Row Level Security from Day One (`migrations/20261211132000_init_opticbench.sql`):**
   - All user tables (`optical_designs`, `design_snapshots`, `challenge_progress`) store `owner_id text not null default auth.uid() references auth."user"(id) on delete cascade`.
   - Every table explicitly enables RLS, defines per-operation policies wrapping `(select auth.uid())`, includes both `USING` and `WITH CHECK` on `UPDATE`, and grants only the exact privileges each role needs (`anon` gets zero write permissions).
   - Cross-user community remix counting uses a tightly scoped `public.increment_fork_count(uuid)` function declared `security definer set search_path = ''`, restricted to `authenticated`, verifying `(select auth.uid()) is not null`, and touching only rows where `is_public = true`.
5. **Automated End-to-End RLS Verification (`scripts/check-rls.mjs`):** Rather than testing RLS as an admin SQL role (which bypasses RLS), we wrote an SDK-driven verification script that authenticates two separate users through `/auth` and `/rest` to prove User B can read public gallery lenses, cannot see User A's private benches, cannot overwrite or delete User A's rows, and can increment public fork counts safely.

---

## 5. Engineering Lessons Learned & Tips for Builders

1. **Test Your Optimizer Against Analytical Physics AND Real-World Manufacturability:** Watching rays "look tighter" hid two classic optical CAD traps until we benchmarked mathematically: first, Nelder–Mead stalled on the constant-EFFL valley until we replaced it with Levenberg–Marquardt DLS; second, unconstrained optimization on a 3-element Cooke Triplet bent the rear `N-SK16` lens into a physically impossible "bowtie" (negative edge thickness). Adding Zemax-equivalent **`MNEG` (minimum glass edge thickness $\ge 0.75\text{ mm}$)** and **`MNCA` (minimum air edge clearance $\ge 0.50\text{ mm}$)** operands plus a live canvas collision warning ensured every optimized lens is genuinely manufacturable.
2. **Treat UI Aesthetics Like Scientific Instrumentation:** Our first draft fell into the generic dark-slate + neon-cyan SaaS trap. Redesigning around an **Optical Monograph & Drafting Plate** aesthetic (warm archival rag paper `#F5F2EB`, Prussian Navy vertical rail `#15293E`, ISO 10110 diagonal glass hatching, and a Zemax-style Lens Data Editor spreadsheet) made ray paths dramatically more legible and genuinely enjoyable for optics learners.
3. **Guided Tutorials Need a Strict Sequential State Machine:** Our first walkthrough used loose boolean flags and an `activeIdx`-dependent auto-advance `useEffect`—letting users skip steps via presets and yanking them forward whenever they clicked "Previous" to review earlier instructions. Refactoring into a pure sequential cursor (`src/optics/walkthrough.ts`) with edge-triggered advance eliminated both bugs permanently.
4. **Know Your Amplify Gen 3 Operational Guardrails:**
   - **Never edit an applied SQL migration:** Always append a new timestamped file in `migrations/` to avoid checksum mismatches.
   - **Basic Plan 7-Day Backend Auto-Pause:** On the free Basic plan, idle Postgres backends pause automatically after 7 days without data loss (`aws amplifygen3 backend resume` wakes them). Keeping OpticBench's ray-tracing engine 100% client-side with graceful Local Sandbox degradation ensures the interactive lab never goes down even if the backend sleeps.
   - **Check `amplifygen3` Service Quotas Early on New AWS Projects:** Brand-new AWS projects may start with reduced or `0` initial standing quotas for `amplifygen3` (`L-437F4782`, `L-738850BC`, `L-20CC3CA3`, `L-57ECCF23`, `L-7E47F9D1`). Checking `aws service-quotas list-service-quotas --service-code amplifygen3` right away lets you request default Basic limits before hackathon crunch time!

---

## 6. Cost Breakdown (`$0.00 / month`)

OpticBench is architected so **all compute-heavy ray tracing, Spot Diagram sampling, and LM-DLS optimization run client-side in the user's browser**, keeping cloud usage tiny and permanently inside the **AWS Amplify Gen 3 Basic (Free) Plan**:

| Resource | Amplify Gen 3 Basic Allowance (`$0.00/mo`) | OpticBench Usage Footprint | Monthly Cost |
|---|---:|---:|---:|
| Global CDN Hosting & Build Compute | 5 vCPU-hrs / 400 GB-hrs / 1M CDN reqs / 100 GB transfer | ~550 ms static Vite bundle (`dist/` ~185 KB gzipped) | **\$0.00** |
| Managed PostgreSQL Backend Compute | 100 BCU-hours / backend (auto-pauses when idle) | Lightweight JSONB lens prescriptions & lab progress | **\$0.00** |
| Managed PostgreSQL Storage | 2 GB-months account / 1 GB-month branch | Kilobytes per saved optical prescription | **\$0.00** |
| Managed Email/Password Auth & WAF | Included in Basic plan (overages off by default) | Sign-up/sign-in + managed DDoS/WAF | **\$0.00** |
| **Total Monthly Spend** | — | **Hard-capped (overages off by default)** | **\$0.00 / month** |

---

## Try OpticBench Yourself

Open **`[INSERT LIVE AMPLIFY GEN 3 URL HERE]`**, click **New Blank Bench**, drop in an `N-BK7` lens, zoom into the focus caustic, and watch **DLS Auto-Optimize** collapse chromatic dispersion in 11 milliseconds. Full source code, Vitest physics benchmarks, and Amplify Gen 3 infrastructure are open-sourced under MIT at **`https://github.com/lezi1267/opticbench`**.
