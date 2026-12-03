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
- 2026-12-04: Particle morph start shape (A) is a GPU snapshot of current positions, not the previous target. A morph can interrupt another morph with no popping, and pointer-displaced particles start from where they are.
- 2026-12-04: Shape generators avoid three.js (own triangle/edge samplers, own Morton sort) so the targets worker bundle stays ~3 KB.
- 2026-12-04: Text targets are rasterized on the main thread (web fonts are only available there) and only the pixel list goes to the worker.
- 2026-12-04: Pool allocator (`allocator.ts`, plan 5.2) deferred to Phase 3, when there is more than one particle group. Phase 2 uses the whole pool as one group.
- 2026-12-04: Swarm diagnostics (`data-particles`, `data-sim`, `data-frames` on <html>) are written in production too. They power the Playwright smoke test and help debug on real devices; cost is one attribute write per 60 frames.
- 2026-12-04: Added `@playwright/test` (listed in plan 4.1). The e2e suite builds and serves the production bundle on port 4174.
