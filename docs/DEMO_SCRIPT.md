# OpticBench — 3-Minute English Demo Video Script

- **Target Duration:** `2:50 – 3:00` (~420 spoken words at a calm, confident pace)
- **Track:** `#social-good` — AWS "Amplify Your Ideas" Hackathon
- **Recording Setup:** `1440×900`, 100% browser zoom, Light Archival Vellum default theme (`#F5F2EB`), English UI (`EN`), live deployed AWS Amplify Gen 3 URL visible in the browser address bar.

---

## Pre-Recording Checklist (30 seconds before hitting Record)
1. Open the live Amplify Gen 3 URL (`https://...amplify.app/`) in a clean browser window with bookmarks bar hidden.
2. Confirm it lands cleanly in **Engineer Mode** (`Fraunhofer Achromatic Doublet`, Guide OFF, full uncluttered drafting canvas).
3. Sign out before starting so the first 2 minutes demonstrate zero-barrier classroom playability (keep a test email/password ready for Scene 5 cloud sign-in!).
4. Have `amplify.jsonc` and `migrations/20261211132000_init_opticbench.sql` open in a second window for the 15-second architecture close in Scene 6.

---

## Scene-by-Scene Script

### Scene 1 — The Hook & Social-Good Mission (`0:00 – 0:25`)
- **On Screen:** Live OpticBench Engineer workbench (`Fraunhofer Achromatic Doublet`, `EFFL 100.00 mm`, `RMS 7.8 µm`, `LCA 0.000 mm`). Scrub Surface #1 **Radius R** gently left and right so F (blue), d (amber), and C (crimson) rays refract live at 60 fps.
- **Voiceover:**
  > "Learning real optical engineering shouldn't require a five-thousand-dollar Windows-only license. This is **OpticBench** — a free, zero-install, physically exact 3D ray-tracing laboratory in the browser, built from scratch with **AWS Agent Toolkit** and **AWS Amplify Gen 3** for the `#social-good` track. Every line is exact 3D conic Snell refraction across real Schott glass catalogs — live at sixty frames per second."

---

### Scene 2 — K-12 Explorer Mode: Nearsighted Eye & Concave Glasses (`0:25 – 0:58`)
- **On Screen:**
  1. (`0:25`) Click **`Explore`** right next to `OpticBench` in the top bar — UI shifts cleanly into plain-language K-12 mode (`Focal Length`, `Clarity`, `Rainbow Edge`, Live Physics Storyteller, 6 Everyday Optics cards).
  2. (`0:33`) Click **`Nearsighted Eye`** — canvas marks the sensor **`RETINA`**, rays visibly cross **10 mm IN FRONT OF THE RETINA** (`Blurry · 1596 µm`), and the Storyteller explains why nearsighted eyes blur distant objects.
  3. (`0:44`) Click **`Put On Concave Glasses (Fix Focus)`** — the flat eyeglass bends into a real concave `N-BK7` lens, gently diverging the beam so the eye lens brings sharp focus **right onto the RETINA** (`223 µm`)! Briefly click the **`Rainbow Edge`** metric label to show the one-click **Everyday Analogy** concept card, then close it.
- **Voiceover:**
  > "OpticBench serves both K-12 classrooms and university labs with one click. Switching to **Explore Mode** removes all intimidating spreadsheets — students can open a real **Nearsighted Eye** model and immediately see why distant light crosses in front of the retina. Click **Put On Concave Glasses**, and exact refraction bends the rays outward just enough to land sharply right on the retina — with plain-language analogies one click away."

---

### Scene 3 — Engineer Mode: 8-Step Guided Telescope & 11 ms LM-DLS Optimization (`0:58 – 1:48`)
- **On Screen:**
  1. (`0:58`) Click **`Engineer`** in the top bar, then click **`Guide`** in the top bar to reveal the strictly sequenced 8-step Telescope Project.
  2. (`1:05`) Click **Step 01 (`New Blank Bench`)** → **Step 02 (`Insert N-BK7 Singlet`)** → **Step 03 (`Zoom Into Focus`)** so blue (F) and red (C) rays visibly split by `1.5 mm`.
  3. (`1:22`) Click **Step 04 (`Build Starter Doublet`)** → **Step 05 (`Run DLS Optimize`)** — our browser **Levenberg–Marquardt Damped Least-Squares** solver (with real Zemax-style `MNEG`/`MNCA` edge-thickness constraints!) converges in **~11 milliseconds**: `EFFL = 100.00 mm`, `LCA → 0.000 mm`, `RMS → 7.8 µm`, while faint dashed **ghost rays** reveal the before-and-after collapse!
  4. (`1:38`) Click **Step 06 (`Add 0° / 5° Fields`)** and briefly click **Spot Diagram** / **Abbe Glass Map** in the bottom dock, plus flash the **EN / 中文** toggle on the left rail.
- **Voiceover:**
  > "Back in **Engineer Mode**, clicking **Guide** opens an eight-step project from a blank rail to a real 100-millimeter telescope objective. Drop in a single glass lens, zoom into focus, and blue and red separate by 1.5 millimeters. Pair Crown and Flint glass, hit **DLS Auto-Optimize**, and in eleven milliseconds — enforcing real edge-thickness manufacturability constraints — our browser solver locks the focal length, erases chromatic blur, and leaves dashed ghost rays behind so students see the physics unfold. Add off-axis fields to inspect Spot Diagrams and our clickable Abbe Glass Map, in English or Chinese."

---

### Scene 4 — 6 Physics-Graded Optical Labs (`1:48 – 2:03`)
- **On Screen:** Click **Guided Labs** on the left Prussian Navy rail to show the 6 deterministically verified challenges (Focus Calibration, Coddington Bending, Fraunhofer Doublet, Fast F/1.5 Aspheric, Parabolic Mirror, Fluorite Apochromat).
- **Voiceover:**
  > "Six physics-graded Optical Labs challenge students from Coddington lens bending to parabolic telescope mirrors — all verified against real 3D ray tracing."

---

### Scene 5 — AWS Amplify Gen 3 Full-Stack Cloud Workflow (`2:03 – 2:40`)
- **On Screen:**
  1. (`2:03`) Return to Workbench, open Cloud Auth on the left rail, and sign in with email & password (Amplify Gen 3 Managed Auth).
  2. (`2:13`) Open **Saved Benches** (Step 07), save `"100mm Hackathon Achromat"` with **Publish to Community Gallery** checked.
  3. (`2:22`) Open **Community Gallery** to show the live mini ray preview and **Fork & Remix** button.
  4. (`2:30`) Open **Share / Export** (Step 08) and click **Export `.zmx`** (downloads standard Zemax OpticStudio prescription; project finishes `8/8`!).
- **Voiceover:**
  > "Now let's connect the cloud backend powered by **AWS Amplify Gen 3**. Signing in takes one form backed by Amplify Managed Auth. Saving writes to Managed PostgreSQL protected by strict Row Level Security, publishing makes any bench forkable in the Community Gallery, and exporting standard Zemax `.zmx` files bridges straight into real lab tools."

---

### Scene 6 — Architecture, AWS Agent Toolkit & `$0.00/mo` Close (`2:40 – 3:00`)
- **On Screen:** Flash `amplify.jsonc` + `migrations/20261211132000_init_opticbench.sql` (6 seconds) and close on the live OpticBench workbench.
- **Voiceover:**
  > "Everything is declared cleanly in `amplify.jsonc` and a single PostgreSQL RLS migration — built and verified using the **AWS Agent Toolkit** `aws-amplify` skill, backed by 22 automated physics and manufacturability tests plus automated cross-user RLS checks. Because all ray tracing runs client-side and Amplify Gen 3's Basic plan covers CDN hosting, Postgres, and Auth, OpticBench runs at **zero dollars per month**. Try it live at the link below!"
