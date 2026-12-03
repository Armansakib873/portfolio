# Decision log

One dated line per non-obvious decision: what, why, alternatives rejected.

- 2026-12-04: Versions pinned at scaffold: React 19.3, three 0.187, R3F 9.8, drei 10.7, @react-three/postprocessing 3.2, Vite 8.4, Tailwind 4.3, Zustand 5.1, GSAP 3.15, ESLint 10, Vitest 5.1.
- 2026-12-04: TypeScript pinned to ~6.0 (not 7.x): typescript-eslint 8.74 supports TS < 6.1 only.
- 2026-12-04: Dropped `r3f-perf`: its latest (7.2.3) depends on drei 9 / R3F 8 / React 18. Dev stats use drei's `StatsGl` instead (no new dependency). Stats and leva load via a DEV-only dynamic import, verified absent from the prod bundle.
- 2026-12-04: Custom ~60-line History API router instead of react-router (plan 3.3). FSM in `src/state/fsm.ts` is the source of truth; the URL mirrors it.
- 2026-12-04: Prerender is a small custom script (`scripts/prerender.mjs`) using Vite's SSR build + `renderToString`. No SSG dependency.
- 2026-12-04: World mounts in its own React root (`#world`), separate from the hydrated content root (`#root`), so hydration of prerendered HTML can never mismatch with client-only 3D.
- 2026-12-04: Without a mounted world (simple mode), the store auto-dispatches ARRIVE so transits resolve instantly.
- 2026-12-04: Content sourced from the owner's CV and github.com/Armansakib873. Case-study text is DEMO copy (marked in `projects.ts`). Private CV details are deliberately excluded.
- 2026-12-04: Skill groups adapted to the owner's profile (Laboratory Medicine, Lab Instruments, Software, Tools) instead of the plan's generic Frontend/3D/Backend/Tools.
- 2026-12-04: Budget note: initial JS is 77.6 KB gzip vs the 60 KB target. React 19 + react-dom alone is ~60 KB gzip. Revisit in Phase 9 (options: raise budget to 80 KB, or trim fonts/CSS).
