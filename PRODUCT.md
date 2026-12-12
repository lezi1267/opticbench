# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** Elementary, middle, and high school students (K-12) discovering everyday optics (magnifying glass, nearsighted eye + concave glasses, rainbows, mirrors) alongside university students and self-learners learning real lens design without \$5,000 Windows-only Zemax OpticStudio licenses.
- **Secondary:** AWS "Amplify Your Ideas" hackathon judges (software/cloud engineers unfamiliar with optical jargon) and optical engineers prototyping prescriptions or exporting `.zmx` files.

## Product Purpose

OpticBench is a zero-install, physically exact interactive optical ray-tracing laboratory in the browser, submitted to the AWS "Amplify Your Ideas" Hackathon under `#social-good`. Success means a newcomer opens the URL, immediately manipulates real refracted light rays, understands core optical concepts with one click, completes guided physics labs, and saves/shares optical benches through AWS Amplify Gen 3.

## Positioning

Unlike cartoonish thin-lens classroom applets or \$5,000 Windows-only desktop optical CAD suites, OpticBench runs exact 3D conic Snell ray tracing, real Schott/special glass F/d/C dispersion, spot diagrams, transverse ray fans, an Abbe glass map, and a synchronous browser Damped Least-Squares (DLS) optimizer inside a free full-stack AWS Amplify Gen 3 web app.

## Operating Context

- Desktop-first interactive workbench (1280–1440px+ primary, responsive down to mobile 390px) used in study rooms, university labs, classrooms, and developer demos.
- Bilingual **English (default) / 中文** toggle for global hackathon evaluation and Chinese students.
- Core daily loop: adjust surface curvature/thickness/glass/conic → observe live 60 fps F/d/C rays, focal shift, spot diagram, and ray fan → click unfamiliar optical terms for plain-language explanations → follow guided lab challenges → save, snapshot before/after ghost comparisons, publish to Community Gallery, or export Zemax `.zmx`.

## Capabilities and Constraints

- Vite + React 19 + TypeScript + Tailwind CSS v4 frontend paired with AWS Amplify Gen 3 (`amplify.jsonc`, `@aws-amplifygen3/backend-client-js`, Managed PostgreSQL + Auth + strict RLS) on the Basic free tier (`$0.00/mo`) in `us-east-2`.
- Pure client-side optical engine (`src/optics/`) verified by 20 Vitest unit tests (optical physics, K-12 myopia/rainbow models, LM-DLS optimizer, challenges & walkthrough state machine); must stay live and fully functional even when signed out (Local Sandbox mode).
- Must feel authentically crafted like real optical / scientific / editorial-technical software — explicitly avoiding generic "AI dark slate + neon cyan + rounded card grid" SaaS aesthetics.

## Brand Commitments

- Name: **OpticBench** (Amplify app name `opticbench`).
- Authentic Fraunhofer spectral physics colors for optical rays (F blue 486.1 nm, d yellow/amber 587.6 nm, C crimson-red 656.3 nm).

## Evidence on Hand

- Working exact 3D conic ray-tracing engine, 21 real glass catalog entries, 5 textbook lens presets, Blank Bench builder, 8-step guided project, 6 deterministically graded labs, 18 bilingual optical glossary entries, and verified Vitest suite (`src/optics/`).
- No external marketing testimonials or third-party benchmarks; all optical metrics are computed live from real Snell physics.

## Product Principles

1. **Light first, chrome second:** The optical bench ray trace is the unmistakable focal point; UI chrome should feel crisp, disciplined, and quiet.
2. **Teach by touching:** Every number and parameter invites direct manipulation and one-click conceptual clarity for beginners.
3. **Real physics without desktop friction:** Respect optical engineering conventions (Zemax sign convention, Abbe diagram orientation, Airy disk, `.zmx` export) while removing jargon barriers.
4. **Zero-barrier demo, full-stack depth:** Playable in 3 seconds without login; Amplify Gen 3 Auth + Postgres RLS seamlessly adds cloud persistence, snapshots, and community remixing.
