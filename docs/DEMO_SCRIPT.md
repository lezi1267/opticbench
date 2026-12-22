# OpticBench — 3-Minute English Demo Video Script

- **Target Duration:** `2:50 – 3:00` (~430 spoken words at a calm, confident pace)
- **Track:** `#social-good` — AWS "Amplify Your Ideas" Hackathon
- **Recording Setup:** `1440×900`, 100% browser zoom, Light Archival Vellum default theme (`#F5F2EB`), English UI (`EN`), live deployed **AWS Amplify Gen 3** URL (`https://opticbench.amplify.app`) clearly visible in the address bar.

---

## Pre-Recording Checklist (30 seconds before hitting Record)
1. Open **`https://opticbench.amplify.app/?mode=explore`** in a clean browser window (bookmarks bar hidden, signed out to show zero-barrier classroom access).
2. Confirm **`AMPLIFY CLOUD`** badge is visible top-right (proving live Amplify Gen 3 backend connectivity) and **Magnifying Glass** is loaded cleanly.
3. Have a real test email/password ready for Scene 4 cloud sign-in, and pre-publish 3–4 curated lenses to the live Community Gallery so the gallery feels vibrant.
4. Keep `amplify.jsonc` and `migrations/20261211132000_init_opticbench.sql` open in a second window for the quick 12-second architecture close in Scene 5.

---

## Scene-by-Scene Script

### Scene 1 — `#social-good` Hook & K-12 Explore Mode (`0:00 – 0:55`)
- **On Screen:**
  1. (`0:00`) Start right on **`https://opticbench.amplify.app/?mode=explore`** (`Magnifying Glass`). Grab the **`◂ SCREEN ▸`** line directly on the canvas and drag it smoothly left toward the red **`Best Focus`** caret — watch the screen **magnetically snap in emerald green** right onto the sharp focus waist while dashed post-screen rays cross cleanly behind it!
  2. (`0:18`) Click **`+ Concave`** under `Bench Elements` to stack a second lens live on the optical bench (`Stackable 2/6`) and briefly flash **Share / Export** showing the `/?mode=explore#s=...` classroom direct link.
  3. (`0:30`) Click **`Nearsighted Eye`** — canvas marks **`RETINA`**, rays cross **10 mm in front of the retina** (`Blurry · 1.60 mm`). Click **`Put On Concave Glasses (Fix Focus)`** — the eyeglass bends into a real concave `N-BK7` lens and snaps focus sharply onto **`RETINA`** (`223 µm`)! Briefly click **`Rainbow Edge`** to open the one-click **Everyday Analogy** concept card, then close it.
- **Voiceover:**
  > "Learning real optical physics shouldn't require a two-thousand-dollar lab kit or a five-thousand-dollar Windows-only CAD license. This is **OpticBench** — a free, zero-install, exact 3D ray-tracing laboratory in the browser, built for `#social-good` with **AWS Agent Toolkit** and **AWS Amplify Gen 3**. Starting in **K-12 Explore Mode**, students can drag the screen directly on the canvas to magnetically snap onto the true **Best Focus**, stack multiple lenses freely, and share exact experiments via one classroom link. Open **Nearsighted Eye**, click **Put On Concave Glasses**, and exact 3D Snell refraction snaps blurry rays right back onto the retina — with plain-language analogies one click away."

---

### Scene 2 — Engineer Workbench & 11 ms LM-DLS Optimization (`0:55 – 1:45`)
- **On Screen:**
  1. (`0:55`) Click **Workbench** (top icon on the Prussian Navy rail), click **`Guide`** in the top bar, and step swiftly through **Step 01 (`New Blank Bench`) → Step 02 (`Insert N-BK7 Singlet`) → Step 03 (`Zoom Into Focus`)** so blue (F) and red (C) rays visibly split by `1.5 mm`.
  2. (`1:12`) Click **Step 04 (`Build Starter Doublet`) → Step 05 (`Run DLS Optimize`)** — the browser **Levenberg–Marquardt DLS** solver (with Zemax-style `MNEG`/`MNCA` edge-thickness constraints) converges in **~11 milliseconds**: `EFFL = 100.00 mm`, `LCA → 0.000 mm`, `RMS → 7.8 µm`, while dashed **ghost rays** reveal the before-and-after collapse!
  3. (`1:30`) Click **Step 06 (`Add 0° / 5° Fields`)**, click **`MTF Curve`** and **`Abbe Glass Map`** (hovering a glass to show the Live Glass Spec Card with $n_d$/$V_d$ subscripts), and flash the **`EN / 中文`** toggle on the left rail (back to `EN`).
- **Voiceover:**
  > "One click upgrades curious students to full **Engineer Mode**. Our eight-step guided project builds a 100-millimeter telescope objective from a blank rail. Zooming into focus reveals 1.5 millimeters of rainbow chromatic blur. Pair Crown and Flint glass, hit **DLS Auto-Optimize**, and in eleven milliseconds — enforcing real edge-thickness manufacturability constraints — our browser solver locks focal length, erases color fringing, and leaves dashed ghost rays behind so learners see the physics unfold. Inspect real physical **MTF curves** and our clickable **Abbe Glass Map** — fully bilingual in English and Chinese."

---

### Scene 3 — 6 Physics-Graded Optical Labs (`1:45 – 2:00`)
- **On Screen:** Click **Guided Labs** (`/labs`) on the left rail to showcase the 6 deterministically ray-traced challenges (Focus Calibration, Coddington Bending, Fraunhofer Doublet, Fast F/1.5 Aspheric, Parabolic Mirror, Fluorite Apochromat).
- **Voiceover:**
  > "Six physics-graded Optical Labs challenge students from Coddington lens bending to parabolic mirrors — automatically verified against exact 3D Snell ray tracing."

---

### Scene 4 — AWS Amplify Gen 3 Full-Stack Cloud Workflow (`2:00 – 2:38`)
- **On Screen:**
  1. (`2:00`) Return to Workbench, click **Sign In** on the left rail, and sign in with email & password (Amplify Gen 3 Managed Auth — instant sign-in, badge updates to user name).
  2. (`2:10`) Open **Saved Benches**, save `"100mm Hackathon Achromat"` with **Publish to Community Gallery** checked (writes directly to Managed PostgreSQL 17 with RLS).
  3. (`2:20`) Open **Community Gallery** (`/gallery`) showing `Synced with AWS Amplify Cloud`, curated public optical plates with live mini ray previews, and click **`Fork & Edit`**.
  4. (`2:29`) Open **Share / Export** and click **Export `.zmx`** (Zemax OpticStudio) and **Export `.png`** (annotated lab plate with telemetry footer!).
- **Voiceover:**
  > "Now let's connect the full-stack cloud powered by **AWS Amplify Gen 3**. Signing in takes one form backed by Amplify Managed Auth. Saving writes directly to **Managed PostgreSQL 17** protected by strict Row Level Security, publishing makes any bench forkable in the **Community Gallery**, and exporting standard Zemax `.zmx` files or annotated PNG lab plates bridges straight into classrooms and real optical labs."

---

### Scene 5 — Architecture, AWS Agent Toolkit & `$0.00/mo` Close (`2:38 – 2:58`)
- **On Screen:** Flash `amplify.jsonc` + `migrations/20261211132000_init_opticbench.sql` (8 seconds) and close on the live **`https://opticbench.amplify.app`** workbench.
- **Voiceover:**
  > "Everything is declared cleanly in `amplify.jsonc` and a single PostgreSQL RLS migration — built and verified with the **AWS Agent Toolkit** `aws-amplify` skill, backed by **74 automated physics and UX tests** plus cross-user RLS verification. Because all ray tracing runs client-side and Amplify Gen 3's Basic plan covers CDN hosting, Postgres, and Auth, OpticBench runs at **zero dollars per month**. Try it live right now at `opticbench.amplify.app`!"
