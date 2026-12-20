# Contributing to OpticBench

Thank you for your interest in contributing to **OpticBench**! Whether you're an optical engineer, physics teacher, student, or web developer, contributions of all kinds are welcome.

## Ways to Contribute

- **Optical Catalog & Presets:** Add real Schott/Ohara/CDGM glasses (`src/optics/glasses.ts`) or textbook/educational lens prescriptions (`src/optics/presets.ts`).
- **Physics & Diagnostics:** Improve aberration analysis, MTF calculations, ray-tracing features, or optimizer constraints (`src/optics/`).
- **Labs & Learning Content:** Design new physics-graded challenges (`src/optics/challenges.ts`) or expand bilingual concept cards (`src/optics/glossary.ts`).
- **UI, Accessibility & Localization:** Enhance usability, keyboard navigation, responsive layout, or translations (`src/i18n.ts`).
- **Bug Reports & Feature Requests:** Open an issue with a clear description (and an exported JSON prescription or `#design=...` share link if it's an optical bug!).

## Local Setup

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/lezi1267/opticbench.git
   cd opticbench
   ```
2. Install dependencies (Node.js 22+):
   ```bash
   npm install
   ```
3. Start the local dev server (works offline with zero AWS setup via Local Sandbox mode):
   ```bash
   npm run dev
   ```

## Optical Physics & Engineering Conventions

Please keep these invariants intact when modifying `src/optics/`:

1. **Zemax Sign Convention:** Light travels left-to-right (`+z`). Positive radius of curvature `R > 0` means the center of curvature lies to the right of the surface vertex.
2. **Physical Manufacturability (`MNEG` / `MNCA`):** Every built-in preset and optimizer output must maintain positive glass edge thickness (`>= 0.7 mm`) and non-overlapping air clearances (`>= 0.5 mm`).
3. **Bilingual Completeness (`EN` / `中文`):** New presets, surface labels, materials, and glossary entries should provide both English and Chinese strings (verified automatically by `src/optics/__tests__/i18n.test.ts`).
4. **Zero-Config Local Mode:** Cloud backend features (`src/lib/backend.ts`) must always degrade gracefully to Local Sandbox mode when `amplify_outputs.json` is absent.

## Before Opening a Pull Request

Run all verification checks locally and make sure they pass cleanly:

```bash
npm test            # Vitest physics, MTF, K-12, walkthrough & i18n tests
npm run typecheck   # Strict TypeScript check (`tsc -b --noEmit`)
npm run build       # Production Vite bundle (`tsc -b && vite build`)
```

Keep PRs focused, include tests for physics or engine changes, and explain the optical or UX motivation in your PR description.

## License

By contributing to OpticBench, you agree that your contributions will be licensed under the [MIT License](LICENSE).
