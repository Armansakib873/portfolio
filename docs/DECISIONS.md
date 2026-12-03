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
- 2026-12-04: Particle groups share one pool (core 12%, hero 58%, ambient 30%) via a static group-index texture and per-group uniform arrays (morph, assemble, spin, center, bounds). Keeps one draw call and one simulation pass.
- 2026-12-04: Core pulse is a tiny event bus (`world/events.ts`): core glow, particle shockwave and floor ripple subscribe; Phase 7 sound will too.
- 2026-12-04: Boot benchmark only steps tiers DOWN (vsync caps frame time at ~16.7 ms, so "fast" can't be measured). Throttled measurements (hidden tab, any frame > 250 ms) are ignored. Result cached per GPU string.
- 2026-12-04: Boot backdrop fades once the benchmark settles, so the swarm compressing into the core is visible behind the log.
- 2026-12-04: Point sprites capped at 28 px so fake-DOF bokeh of near-camera dust can't fill the screen.
- 2026-12-04: Real DOF only on the high tier (plan 8.2). Medium gets bloom + CA + grain + vignette, low bloom at half resolution.
- 2026-12-04: Dropped screen-space DepthOfField on the high tier (plan 6.6 item 2). Particles use additive blending without depth writes, so a depth-based blur reads the floor's depth behind them and smears the name text. Particle fake DOF (render.vert.glsl) covers the look on every tier. High and medium now share the same post stack; high differs by particle count (147k) and DPR 2.
- 2026-12-04: Hosting is GitHub Pages (project site at /portfolio/), deployed by `.github/workflows/deploy.yml` (lint, typecheck, unit tests, build with BASE_PATH=/portfolio/). Internal routes never include the base; `withBase`/`stripBase` in `src/app/routes.ts` convert at the URL boundary. Pages has no rewrites, so prerender also writes `404.html` (the app shell) for unknown paths. `vercel.json` is kept in case of a later move to Vercel.
- 2026-12-04: Camera flights follow a 3-point Catmull-Rom arc whose midpoint is pushed ≥ 28 units from the core and lifted 7 units (`lib/flightPath.ts`), so flights swing around the core instead of through it. Duration 1.6–2.4 s by distance.
- 2026-12-04: Swarm "streams" between stations by morphing the hero group to the destination's shape when the flight starts (morph ≈ flight time). Particles take a straight line rather than following the floor path; good enough visually, revisit only if it reads badly.
- 2026-12-04: Flight state (`world/flight.ts`) is a plain mutable object read in useFrame by warp streaks and the chromatic-aberration spike: per-frame values must not trigger React renders.
- 2026-12-04: ←/→ step through stations for now; Phase 5 gives them to project items at the Assembly Line.
- 2026-12-04: Station labels mount only after ENTER. On the canvas's first commit, the first drei <Html> instance never attached its element (its group ref was still empty), so one label silently went missing.
- 2026-12-04: Station labels are distance-faded (> 40 units hidden) instead of drei `occlude`: occlusion raycasts would hit the 65k-vertex particle Points every frame.
- 2026-12-04: `#world` is no longer aria-hidden (the HUD lives inside it); only the canvas is.
