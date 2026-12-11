# OpticBench — 3-Minute English Demo Video Script

- **Target Duration:** `2:50 – 3:00` (~410 spoken words at a calm, confident pace)
- **Track:** `#social-good` — AWS "Amplify Your Ideas" Hackathon
- **Recording Setup:** `1440×900` (16:10 or 1920×1080 cropped cleanly), 100% browser zoom, Light Archival Vellum default theme (`#F5F2EB`), English UI (`EN`), live deployed Amplify Gen 3 URL visible in the browser address bar.

---

## Pre-Recording Checklist (30 seconds before hitting Record)
1. Open the live Amplify Gen 3 URL (`https://...amplify.app/`) in a clean browser window with bookmarks bar hidden.
2. Confirm English (`EN`) and Light Vellum theme are active, and Guided Project strip is visible at `0/8`.
3. Sign out before starting so the first 60 seconds show zero-barrier playability (and keep a test email/password ready for Scene 5 cloud sign-in!).
4. Have `amplify.jsonc` and `migrations/20261211132000_init_opticbench.sql` open in a second tab or editor window for the 15-second architecture flash in Scene 6.

---

## Scene-by-Scene Script

### Scene 1 — The Hook & Social-Good Mission (`0:00 – 0:25`)
- **On Screen:** Live OpticBench workbench loaded with the Fraunhofer Achromatic Doublet (`EFFL 100.00 mm`, `RMS 7.8 µm`, `LCA 0.000 mm`). Gently drag the **Radius R** Vernier slider slightly left and right so F (blue), d (amber), and C (crimson) rays bend live at 60 fps.
- **Voiceover:**
  > "Learning real optical engineering shouldn't require a five-thousand-dollar Windows-only license. This is **OpticBench** — a free, zero-install, physically exact 3D ray-tracing laboratory in the browser, built from scratch with **AWS Agent Toolkit** and **AWS Amplify Gen 3** for the `#social-good` track. Every line you see is exact 3D vector Snell refraction across real Schott glass catalogs — running live at sixty frames per second."

---

### Scene 2 — The 8-Step Guided Project & "Aha!" Moment (`0:25 – 1:25`)
- **On Screen:**
  1. (`0:25`) Click **Step 01 · New Blank Bench** — canvas clears to a clean collimated 24 mm beam (`1/8`).
  2. (`0:33`) Click **Step 02 · Insert N-BK7 Singlet** — rays bend into focus (`2/8`).
  3. (`0:42`) Click **Step 03 · Zoom Into Focus** — camera zooms right into the focus caustic where blue F rays and red C rays split apart by **1.5 mm** (`3/8`). Click the **`LCA (F–C)`** metric label for 2 seconds to show the one-click plain-language **Concept Popover**, then close it.
  4. (`0:56`) Click **Step 04 · Build Starter Doublet** — inserts a raw Crown (`N-BK7`) + Flint (`N-SF5`) doublet (`4/8`).
  5. (`1:05`) Click **Step 05 · Run DLS Optimize** — our browser **Levenberg–Marquardt Damped Least-Squares optimizer** converges in **~11 milliseconds**! Blue and red rays snap together (`LCA → 0.000 mm`, `RMS → 7.8 µm`), while faint dashed **ghost rays** remain behind to show the before-and-after transformation (`5/8`).
- **Voiceover:**
  > "For beginners, OpticBench includes a strictly sequenced eight-step Guided Project that takes anyone from a blank optical rail to a finished 100-millimeter telescope objective.
  > Let's place a single N-BK7 glass lens — and zoom straight into the focus. Immediately, you see why a single lens blurs stars: blue and red light miss each other by one-and-a-half millimeters. And if a student doesn't know what `LCA` means, one click opens a plain-language concept card right on the bench.
  > Now let's pair high-Abbe crown glass with low-Abbe flint glass, and hit **DLS Auto-Optimize**. In eleven milliseconds — entirely in the browser — our Levenberg–Marquardt solver locks the focal length at 100 millimeters, collapses blue and red color error to zero, and overlays dashed ghost rays so students literally see the before-and-after physics."

---

### Scene 3 — Multi-Field Diagnostics & Interactive Glass Map (`1:25 – 1:50`)
- **On Screen:**
  1. (`1:25`) Click **Step 06 · Add 0° / 5° Fields** — oblique off-axis rays appear immediately on the drafting plate (`6/8`).
  2. (`1:33`) In the bottom diagnostic dock, click the `5°` field selector in **Spot Diagram** (showing the Airy diffraction disk vs coma), briefly click **Ray Aberration Fan**, then click **Abbe Glass Map** to show the 21 real optical glasses plotted by $n_d$ vs $V_d$.
  3. (`1:45`) Briefly click the **EN / 中文** button on the left rail for 2 seconds to show instant bilingual accessibility, then toggle back to `EN`.
- **Voiceover:**
  > "Next, let's test off-axis field angles. Adding a five-degree field updates the Spot Diagram against the Airy diffraction disk, the Transverse Ray Fan, and our interactive Abbe Glass Map — and everything switches seamlessly between English and Chinese for global classrooms."

---

### Scene 4 — Guided Optical Labs (`1:50 – 2:05`)
- **On Screen:** Click the **Guided Labs** icon on the Prussian Navy left rail to show the 6 physics-graded challenges (Focus Calibration, Coddington Lens Bending, Fraunhofer Doublet, Fast F/1.5 Aspheric, Parabolic Mirror, Fluorite Apochromat).
- **Voiceover:**
  > "Beyond the starter project, six deterministically graded Optical Labs challenge students to solve classic milestones — from Coddington best-form bending to parabolic telescope mirrors — verified directly against exact ray physics."

---

### Scene 5 — AWS Amplify Gen 3 Full-Stack Cloud Workflow (`2:05 – 2:40`)
- **On Screen:**
  1. (`2:05`) Return to Workbench, click the Cloud Auth icon on the left rail, sign in with email & password (powered by Amplify Gen 3 Managed Auth).
  2. (`2:15`) Open **Saved Benches** (Step 07), save `"100mm Hackathon Achromat"` with **"Publish to Community Gallery"** checked (`7/8`).
  3. (`2:24`) Click **Community Gallery** on the left rail to show the newly published lens with live mini ray preview and **Fork & Remix** button.
  4. (`2:32`) Open **Share / Export** (Step 08) and click **Export `.zmx`** (downloads an industry-standard Zemax OpticStudio file; project completes `8/8`!).
- **Voiceover:**
  > "Now let's connect the cloud layer powered by **AWS Amplify Gen 3**. Signing in takes one form backed by Amplify Managed Auth. Saving my 100-millimeter objective writes directly to Managed PostgreSQL protected by strict Row Level Security — and publishing it makes it instantly forkable in the Community Gallery. Finally, exporting a standard Zemax `.zmx` prescription finishes our project so students can carry their designs straight into real labs."

---

### Scene 6 — Architecture, AWS Agent Toolkit & `$0.00/mo` Close (`2:40 – 3:00`)
- **On Screen:** Flash `amplify.jsonc` + `migrations/20261211132000_init_opticbench.sql` (5 seconds) and end on the OpticBench drafting bench (`8/8` Project Complete!).
- **Voiceover:**
  > "Everything is defined declaratively in `amplify.jsonc` and a single PostgreSQL RLS migration — built and verified with the **AWS Agent Toolkit** `aws-amplify` skill, including automated cross-user RLS testing. Because all ray tracing runs in the browser and Amplify Gen 3's Basic plan covers CDN hosting, Postgres, and Auth, OpticBench runs at **zero dollars per month**. Try it live at the link below — thank you!"
