# Building OpticBench: A Zero-Cost, Physically Exact Optical Ray-Tracing Lab in the Browser with AWS Amplify Gen 3

> **Category:** `#social-good` · **AWS "Amplify Your Ideas" Hackathon**
> **Live Application (Amplify Gen 3):** https://opticbench.amplify.app
> **K-12 Explore Mode Direct Link:** https://opticbench.amplify.app/?mode=explore
> **GitHub Repository:** https://github.com/lezi1267/opticbench
> **3-Minute Demo Video (1080p, 02:40):** https://github.com/lezi1267/opticbench/releases/tag/v2.0.0 (Direct MP4: https://github.com/lezi1267/opticbench/releases/download/v2.0.0/OpticBench_Demo_1080p.mp4)
> **Monthly Operating Cost:** **$0.00 / month** (AWS Amplify Gen 3 Basic Plan, `us-east-2`)

---

## 1. Project Overview

**OpticBench** is an open-source, zero-install interactive optical ray-tracing laboratory running at 60 fps in any modern browser or school Chromebook. Instead of cartoonish thin-lens classroom diagrams, OpticBench executes exact 3D conic ray–surface intersection, exact 3D vector Snell refraction and reflection, Fraunhofer **F (486.1 nm) / d (587.6 nm) / C (656.3 nm)** chromatic dispersion across 21 real optical materials, live Spot Diagrams (with Airy diffraction disk), Physical Diffraction & Polychromatic MTF curves, Transverse Ray Fans, an interactive Abbe Glass Map with live glass specs, and a synchronous browser **Levenberg–Marquardt Damped Least-Squares (LM-DLS)** auto-optimizer.

On the full-stack side, OpticBench is built and deployed end-to-end on **AWS Amplify Gen 3** (`amplify.jsonc`) with the **AWS Agent Toolkit** (`aws-amplify` skill): global managed CDN hosting with default AWS WAF and SPA fallback, Managed Auth (`emailAndPassword`), Managed PostgreSQL 17 with strict Row Level Security (RLS), personal saved optical benches, before/after ghost ray snapshots, a public Community Gallery with one-click **Fork & Remix**, cloud-synced progress across 6 physics-graded labs, lossless classroom share URLs (`/?mode=explore#s=...`), and **Zemax `.zmx` / CSV / JSON / annotated lab-plate PNG** export.

---

## 2. The Problem We Solved (`#social-good`)

Students learning geometric optics and lens design face both a **financial wall** and a **pedagogical cliff**:
1. **Introductory web applets** rely on ideal thin-lens approximations (`1/f = 1/s + 1/s'`) that hide spherical aberration, chromatic focal shift, glass dispersion, and multi-element design trade-offs.
2. **Real optical equipment & CAD suites** are out of reach for under-resourced schools: physical optics benches cost `$500–$2,000` per kit and break easily, while industry optical CAD licenses (such as Zemax OpticStudio) cost `$3,000–$5,000+` per seat, are locked to Windows, and overwhelm newcomers with unguided spreadsheets and cryptic jargon (`EFFL`, `BFL`, `LCA`, `LSA`, `Conic k`, `Abbe Vd`).

### Social Impact Ledger

| Dimension | Physical Optics Bench | Commercial Optical CAD | **OpticBench (`#social-good`)** |
|---|---|---|---|
| Cost per Classroom / Student | `$500–$2,000` hardware per lab station | `$3,000–$5,000+` / seat (Windows) | **`$0.00 / month`** (MIT open-source, Amplify Basic Plan) |
| Device & Network Resilience | Requires physical lab room | High-spec Windows workstation | **Runs at 60 fps on any browser/Chromebook; offline Local Sandbox fallback** |
| Classroom Distribution | Manual setup per bench | License keys & installs | **One-click `/?mode=explore#s=...` lossless links + annotated PNG lab plates** |
| Audience & Language Access | Limited printed worksheets | Specialist English jargon | **Dual Mode (`Explore` K-12 + `Engineer`), full `EN`/`中文` + 19 analogy cards** |

OpticBench bridges K-12 classrooms and university optics labs inside one app:
- **K-12 Explore Mode (`/?mode=explore`):** Plain-language metrics (`Focal Length`, `Clarity`, `Rainbow Edge`), a **Live Physics Storyteller**, **8 everyday optical models** (including physically exact **Nearsighted Eye + Concave Glasses**, **Farsighted / Reading Glasses**, **Door Peephole**, and **Projector Condenser** models), **multi-element stacking** (combine up to 6 convex/concave lenses & mirrors with whole-element highlighting), direct **canvas screen-dragging with emerald magnetic snap** onto the real minimum-RMS **Best Focus** caret, and **5 Junior Optics Explorer Missions**.
- **University / Engineer Workbench:** Full Zemax-style Lens Data Editor with 50-step Undo/Redo, sag-aware curved-surface hit-testing, a strictly sequenced **8-Step Guided Telescope Project**, **6 Deterministically Physics-Graded Optical Labs**, and **19 Bilingual (`EN` / `中文`) One-Click Concept Popovers** with everyday analogies.

![OpticBench K-12 Explore Mode — Nearsighted Eye & Concave Glasses Simulator](https://raw.githubusercontent.com/lezi1267/opticbench/main/docs/screenshots/explore-myopia.png)
*K-12 Explore Mode (`/?mode=explore`): exact 3D Snell refraction snaps blurry nearsighted rays sharply back onto the retina with 8 interactive everyday models, post-screen dashed rays, and multi-lens stacking.*

---

## 3. The "Aha!" Moment

Our biggest "aha!" moment happened when we benchmarked OpticBench's optimizer against 19th-century analytical lens theory—and caught two subtle algorithmic traps in our first prototype.

Initially, we implemented a derivative-free Nelder–Mead simplex optimizer. On a classic symmetric `N-BK7` F/4 singlet (`R1 = +100 mm`, `R2 = -100 mm`), Nelder–Mead stalled on the curved constant-focal-length valley at shape factor `q = 0.0075`, leaving the lens nearly symmetric.

We replaced it with a true **Levenberg–Marquardt Damped Least-Squares (LM-DLS)** solver operating over a uniform 2D circular pupil residual vector, with finite-difference Jacobians and partial-pivoting Gaussian elimination. On the very next test run—in **11.2 milliseconds** and **20 iterations** right inside the browser—OpticBench independently rediscovered **Henry Coddington's 1829 best-form singlet shape**:
- Radii converged from `+100 / -100 mm` to **`+59.88 / -365.45 mm`** (`q = 0.7184`, closely tracking thin-lens theory `q = 0.7397` while accounting for real 6 mm center thickness);
- On-axis **RMS spot radius collapsed from `144.31 µm` to `32.86 µm`**;
- On a Fraunhofer `N-BK7 + N-SF5` doublet, LM-DLS locked `EFFL = 100.00 mm`, collapsed longitudinal chromatic aberration to **`LCA = 0.000 mm`**, and dropped `RMS` to **`7.82 µm`**, leaving dashed **ghost rays** behind so students literally watch chromatic blur disappear.

![Synchronous Browser LM-DLS Auto-Optimization with Before/After Ghost Ray Overlay](https://raw.githubusercontent.com/lezi1267/opticbench/main/docs/screenshots/workbench-dls-ghost.png)
*Synchronous in-browser LM-DLS optimization on a starter Crown + Flint doublet: RMS spot collapses from `92.5 µm` to `4.5 µm` (`LCA = 0.004 mm`) in milliseconds while dashed before/after ghost rays show the physics unfold.*

A second "aha!" came during live K-12 usability testing: students noticed the paraxial focus marker sat several millimeters behind the visual ray waist on steep lenses due to spherical aberration. Aligning the **Best Focus** caret (`▲`) to exact minimum-RMS `bestFocusZ`—matching both Auto-Focus and the canvas screen-drag magnetic detent—instantly resolved the confusion and made spherical aberration visually teachable by simply stopping down the aperture slider.

All **93 automated Vitest checks across 8 suites** (`raytracer.test.ts`, `exploreBuilder.test.ts`, `io.test.ts`, `galleryFilter.test.ts`, `history.test.ts`, `k12.test.ts`, `walkthrough.test.ts`, and `i18n.test.ts`) verify analytical textbook accuracy down to `< 1e-6 mm` on thick-lens Lensmaker formulas, exact zero spherical/chromatic aberration on a `k = -1` parabolic mirror, physical MTF accuracy, retina-plane myopia & hyperopia correction (`RMS 1596 → 223 µm`), positive edge-thickness manufacturability across all 11 built-in presets and optimized multi-element lenses, multi-element Explore stacking, gallery search & privacy-preserving anonymous publishing, and lossless classroom URL round-trips.

---

## 4. Architecture & AWS Agent Toolkit (`aws-amplify` Skill) Proof

![OpticBench Full-Stack Architecture on AWS Amplify Gen 3](https://raw.githubusercontent.com/lezi1267/opticbench/main/docs/screenshots/architecture-gen3.png)
*End-to-end AWS Amplify Gen 3 architecture: client-side 60 fps exact 3D optical engine paired with Managed Global CDN Hosting + Default WAF, Managed Auth (Better Auth), PostgREST Data API, and Managed PostgreSQL 17 with strict Row Level Security at `$0.00 / month`.*

### How the AWS Agent Toolkit (`aws-amplify` Skill) Accelerated & Hardened Development

We installed and actively used the official **AWS Agent Toolkit** (`aws agent-toolkit add-skill --skill-name aws-amplify`, also loaded via the AWS MCP `retrieve_skill` tool across `references/core-app.md`, `references/backend-deploy.md`, `references/backend-sdk-client.md`, `references/backend-sdk-auth.md`, `references/backend-auth-config.md`, `references/backend-page-with-login.md`, `references/getting-started.md`, and `references/deployment-deploy.md`). Following the skill directly prevented six classic production mistakes:

1. **Declarative `amplify.jsonc` & SPA Deep-Link Routing:** Used `"spa_fallback": "/index.html"` alongside `output_directory: "dist"` so `/explore`, `/labs`, `/gallery`, and `/share/:slug` serve HTTP `200` without hijacking missing JS/CSS chunks.
2. **Vite Build-Time Backend Inlining (Verified in Live Bundle):** Because `createClientFromEnv()` is Node/SSR-only, the skill guided us to inline `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` via Vite `define` (`vite.config.ts`) and instantiate a single module-scope `createClient(url, key)` in `src/lib/backend.ts`—verified live on `https://opticbench.amplify.app` where `/assets/index-*.js` carries `https://opticbench.backend.amplify.app` and degrades cleanly to Local Sandbox when running offline.
3. **Exact Amplify Gen 3 Auth SDK & Token Mode Persistence:** Used `@aws-amplifygen3/backend-client-js` (`backend.auth.signUp.email`, `signIn.email`, `getSession`, `signOut`) directly with automatic cross-origin token-mode session persistence across reloads, verified live with HTTP `200`/`201`/`204` and zero CORS errors.
4. **Strict PostgreSQL 17 Row Level Security from Day One (`migrations/20261211132000_init_opticbench.sql`):**
   - All three tables (`optical_designs`, `design_snapshots`, `challenge_progress`) store `owner_id text not null default auth.uid() references auth."user"(id) on delete cascade`.
   - Every table enables RLS explicitly, defines per-operation policies wrapping `(select auth.uid())`, includes both `USING` and `WITH CHECK` on `UPDATE`, and grants zero write privileges to `anon`.
   - Cross-user community remix counting uses `public.increment_fork_count(uuid)` declared `security definer set search_path = ''`, restricted to `authenticated`, verifying `(select auth.uid()) is not null`, and touching only `is_public = true` rows.
5. **Preview-First Gating & Automated Cross-User RLS Verification (`scripts/check-rls.mjs`):** Following the skill's production safety guardrail, we deployed `preview` first, verified live cross-user isolation using two separate signed-in SDK clients plus an anonymous client:
   ```text
   { aSeesPriv: 1, bSeesPriv: 0, anonSeesPriv: 0, anonSeesPub: 1, bUpdateA: 0 } RLS OK
   ```
   automatically deleted all test rows and purged test accounts via `aws amplifygen3 backend user delete --app opticbench --env preview --yes`, and only then promoted to `production` (`https://opticbench.amplify.app`, `194ms` Vite build, `28s` total deploy).
6. **Zero-Bypass Supply-Chain Resolution (`pnpm-workspace.yaml`):** When Amplify Gen 3's pnpm v12 cloud builder enforced its 24-hour `minimumReleaseAge` supply-chain policy against freshly published transitive `@aws-sdk/*@3.1195.0` packages and `esbuild` build scripts, we configured `pnpm-workspace.yaml` (`allowBuilds: { esbuild: true }` + `overrides` pinning to the 4-day-old `3.1194.0` release) so `pnpm install --frozen-lockfile` passed all supply-chain policies cleanly in `947 ms`.

![Live AWS Amplify Gen 3 Community & Reference Optics Library](https://raw.githubusercontent.com/lezi1267/opticbench/main/docs/screenshots/community-gallery-gen3.png)
*Live Community & Reference Optics Library synced with AWS Amplify Gen 3 Managed PostgreSQL 17 — featuring Cassegrain Two-Mirror Telescope, Fluorite ED Apochromat, and K-12 Nearsighted Eye plates ready to inspect or fork in one click.*

---

## 5. Engineering Lessons Learned & Tips for Builders

1. **Test Your Optimizer Against Analytical Physics AND Real-World Manufacturability:** Unconstrained optimization on a 3-element Cooke Triplet bent the rear `N-SK16` lens into a physically impossible "bowtie" (negative edge thickness). Adding Zemax-equivalent **`MNEG` (minimum glass edge thickness ≥ 0.75 mm)** and **`MNCA` (minimum air edge clearance ≥ 0.50 mm)** operands plus live canvas collision warnings guaranteed every optimized lens is manufacturable.
2. **Treat UI Aesthetics Like Scientific Instrumentation:** Redesigning away from generic dark-slate SaaS into an **Optical Monograph & Drafting Plate** aesthetic (warm archival vellum `#F5F2EB`, Prussian Navy `54px` vertical rail `#15293E`, ISO 10110 diagonal glass hatching, restrained `1.9px` orchid element outlines, and `notranslate` protection against browser machine-translation mangling physics terms) dramatically improved readability in both English and Chinese.
3. **Audit Share Links End-to-End Across Modes:** A subtle bug we caught before launch was that hash-sharing from K-12 Explore Mode dropped recipients into the Engineering Workbench. Encoding `/?mode=explore#s=...` and routing `#s=` cleanly by target mode closed the classroom teacher-to-student sharing loop in 15 lines of code.
4. **Know Your Amplify Gen 3 Operational Guardrails:**
   - **Check `amplifygen3` Service Quotas Early on New AWS Accounts:** Brand-new AWS accounts may start with `0` initial standing quotas (`L-437F4782`, `L-738850BC`, `L-20CC3CA3`, `L-57ECCF23`, `L-7E47F9D1`). Requesting increases via `aws service-quotas` early unlocked our full Basic limits (`25` apps, `5` backends, `20` branches) well ahead of deadline.
   - **Never Edit an Applied SQL Migration:** Always append a new timestamped migration file in `migrations/` to avoid checksum mismatches.
   - **Basic Plan Idle Auto-Pause Resilience:** Keeping OpticBench's 60 fps ray tracer 100% client-side with automatic Local Sandbox degradation ensures classrooms never lose lab time even on flaky school Wi-Fi or while an idle Postgres backend wakes up.

---

## 6. Cost Breakdown (`$0.00 / month`)

Because **all compute-heavy ray tracing, Spot Diagram sampling, Physical MTF evaluation, and 11 ms LM-DLS optimization run client-side in the user's browser**, cloud resource usage stays minimal and permanently inside the **AWS Amplify Gen 3 Basic (Free) Plan**:

| Resource | Amplify Gen 3 Basic Allowance (`$0.00/mo`) | OpticBench Usage Footprint | Monthly Cost |
|---|---:|---:|---:|
| Global CDN Hosting & Build Compute | 5 vCPU-hrs / 400 GB-hrs / 1M CDN reqs / 100 GB transfer | ~194 ms static Vite bundle (`dist/` ~190 KB gzipped) | **$0.00** |
| Managed PostgreSQL 17 Backend Compute | 100 BCU-hours / backend (auto-pauses when idle) | Lightweight JSONB lens prescriptions & lab progress (`0.0` BCU-hrs at idle) | **$0.00** |
| Managed PostgreSQL Storage | 2 GB-months account / 1 GB-month branch | Kilobytes per saved optical prescription | **$0.00** |
| Managed Auth & Default AWS WAF | Included in Basic plan (overages blocked by default) | Email/password sign-up/sign-in + managed DDoS/WAF | **$0.00** |
| **Total Monthly Spend** | — | **Hard-capped (no surprise bills)** | **$0.00 / month** |

---

## Try OpticBench Yourself

Open **https://opticbench.amplify.app** (or jump straight into the classroom view at **https://opticbench.amplify.app/?mode=explore**), drag the screen onto the emerald magnetic **Best Focus**, stack lenses in Explore Mode, or launch **DLS Auto-Optimize** in Engineer Mode to watch chromatic dispersion collapse in 11 milliseconds. Full source code, 93 Vitest physics & UX tests, and AWS Amplify Gen 3 infrastructure are open-sourced under MIT at **https://github.com/lezi1267/opticbench**.
