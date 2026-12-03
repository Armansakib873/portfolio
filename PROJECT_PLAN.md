# PROJECT PLAN v2: "THE FORGE": Futuristic 3D Workshop Portfolio

> Spec for Claude Code. Keep this file as `PROJECT_PLAN.md` (the spec) and create a short `CLAUDE.md` in Phase 1 that holds only the working rules (Section 0) and points here.
> Read the whole file before writing any code. Work phase by phase. Do not skip ahead.

---

## What changed from v1 (and why)

| # | Change | Why |
|---|---|---|
| 1 | **One persistent particle swarm** for the whole world, not a particle system per station | One draw call, no allocation churn, and particles can physically fly from station to station during transit. This is the signature of the site. |
| 2 | **Real URL paths + build-time prerender** (`/assembly`, `/projects/<slug>`) instead of hash routes | Hash routes cannot be indexed. Prerendered HTML gives SEO, the no-WebGL fallback and the screen-reader layer from **one** content component. |
| 3 | **Boot screen is plain HTML/CSS**, painted before any three.js code loads | Makes the "< 2 s to boot screen" budget achievable. The 3D chunk loads behind the boot log, and the boot log shows real load progress. |
| 4 | **Boot doubles as a GPU benchmark** | Picking the quality tier from measured frame time is more reliable than guessing from a GPU name. |
| 5 | **Build effect is done in the particle shader** (lock order by height, unbuilt particles parked at arm tips) | No separate mesh clip plane to keep in sync; the arms really feed the object. |
| 6 | **Fake depth of field for particles** (point size/alpha by distance to focus plane) | Real DOF is the most expensive pass. Particles get it almost free; real DOF only on high tier. |
| 7 | **All audio synthesized with WebAudio**; `howler` dropped unless audio files are added | Zero bytes downloaded, zero license questions, sound can follow scene state (reactor pitch, servo speed). |
| 8 | **Stack updated** to React 19 / R3F v9 / drei v10 / Tailwind v4 / ESLint 9 flat config | Current stable line; R3F v9 requires React 19. |
| 9 | **WebGL2 stays the renderer**; engine sits behind an interface so a WebGPU/TSL compute backend can be added later | pmndrs `postprocessing` does not run on `WebGPURenderer`; WebGL2 is the safe baseline. |
| 10 | **Deploy previews from Phase 1**, automated smoke tests from Phase 2 | Real-device testing every phase instead of discovering problems in Phase 9. |
| 11 | **Vertical slice milestone** (boot → hub → assembly with one project) before building the rest | Validates the feel and the performance budget early; cuts scope risk. |
| 12 | Removed `frameloop="demand"` | Contradicts an always-alive particle world. Replaced by reduced sim rate when idle and full pause when the tab is hidden. |

---

## 0. How Claude Code works on this project

1. **Read this file fully first**, then summarize your understanding in about 10 lines and list questions/assumptions before coding.
2. **Work in phases** (Section 9). Finish one phase, run it, verify its acceptance criteria, commit, then stop and report. Wait for "continue" before the next phase.
3. **Procedural first.** Geometry, shaders, particles and sound come from code. The site must run with zero downloaded models or audio files.
4. **Performance is a feature.** Respect Section 8. If a feature breaks a budget, lower its quality tier instead of removing it.
5. **Typed and modular.** TypeScript strict, small files (aim < 200 lines), no giant scene components, no `any`.
6. **Never fake verification.** After each phase run dev server, `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`; report real results, including failures and anything you could not check (e.g. real devices).
7. **Ask before adding dependencies** not listed in Section 4.1.
8. **Keep a decision log** in `docs/DECISIONS.md`: one dated line per non-obvious decision (what, why, alternatives rejected). Future sessions read it before working.
9. **Explain non-obvious math/shaders in comments** (the owner is comfortable with React/TS, newer to shaders).
10. **Originality rule.** The theme is *inspired by* a high-tech inventor's workshop. No Marvel/Disney names, logos, characters, trademarked designs or copied assets. All designs (core, arms, HUD, naming) must be original; e.g. the core is a gyroscopic/hexagonal design, not a round chest-piece with a triangle.

---

## 1. Vision

A portfolio that feels like **walking into a futuristic inventor's lab**, not scrolling a web page.

The visitor **flies between stations** in one continuous 3D world. Every object is **assembled from one shared swarm of nano-particles** that streams from place to place, locks into shape and reacts to the cursor. **Robotic arms** build each project in front of the visitor. A glowing **energy core** at the center is the heart of the world and stays visible from every station as the navigation anchor.

**The feeling:** precise, powerful, alive. Cool-blue light, glowing edges, floating data, mechanical motion, particles that disassemble and reassemble.

**One-line pitch:** *"My work is built live, particle by particle, in front of you."*

**Experience rule of thumb:** a visitor must reach a project's case study in **≤ 3 interactions** and **≤ 10 seconds** from boot (or instantly via a deep link). Spectacle never blocks content.

### Reference lessons (learn, don't copy)
- Place-to-place navigation, not scroll.
- Heavy atmosphere: fog, glow, depth, ambient sound.
- A thin HTML HUD over the canvas (monospace labels, coordinates, prompts).
- Particle-built objects with cursor-reactive hover.
- Brand choice: **dark lab with cyan energy light**.

---

## 2. World design

### 2.1 Visual identity

| Item | Decision |
|---|---|
| Mood | Dark high-tech lab, haze, floor reflections |
| Primary light | Core cyan `#4DEBFF` (glow, rim light, UI accents) |
| Secondary accent | Warm gold `#FFB347` (arms, warnings, active states) |
| Alert accent | Signal red `#FF3B3B` (sparingly: errors, "building" state) |
| Base | Near-black navy `#05080F`, graphite `#1A2230` |
| HUD text | Cyan on navy for labels; body text `#D6E4F0` (meets WCAG AA on `#05080F`) |
| Display font | `Orbitron` (headings, numbers) |
| UI/mono font | `JetBrains Mono` (labels, HUD) |
| Body font | `Inter` (case-study text only) |
| Tone mapping | `AgXToneMapping` (handles bright emissives better than ACES for this palette) |
| Effects | Bloom (HDR, mipmap blur), vignette, film grain, subtle chromatic aberration, scanlines on HUD, DOF on high tier |

Fonts are self-hosted (`@fontsource/*`), subset to Latin, `font-display: swap`, display + mono preloaded.

### 2.2 World layout

Stations sit on a ring around the core so the core is always in view and acts as a compass.

```
                 SCHEMATICS (N)
                       |
   ARCHIVE (W) ---- CORE HALL ---- ASSEMBLY LINE (E)
                       |
                   COMMS (S)
```

- Core at origin, stations on a ~30-unit-radius ring, each on its own raised platform.
- Glowing floor paths connect the hub to each station; the active path brightens during transit.
- World coordinates live in `src/world/layout.ts` (single source of truth for camera waypoints, pointer planes and particle target offsets).

### 2.3 Stations

| # | Station | Route | Purpose | What the visitor sees |
|---|---|---|---|---|
| 0 | **BOOT** | (overlay) | Loader + intro | HTML boot log types real progress ("LOADING SHADERS… CALIBRATING… CORE ONLINE"); when 3D is ready the swarm spirals in and compresses into the core. Click/Enter to enter. |
| 1 | **CORE HALL** | `/` | Identity | The core floats in the center with counter-rotating segment rings. Name and role are formed from particles. Four paths glow toward the stations. |
| 2 | **ASSEMBLY LINE** | `/assembly`, `/projects/<slug>` | Projects | Circular platform with 3 robotic arms. Each project is built by the arms from particles, then hovers rotating with a HUD card. Arrows/click switch projects. |
| 3 | **SCHEMATICS** | `/skills` | Skills | Holographic table. Skill groups appear as particle shapes that morph into each other (atom → cube → brackets). Hover explodes a shape. |
| 4 | **ARCHIVE** | `/about` | About / timeline | Helix timeline hologram; each node is a role/education/milestone. Scroll or arrows move along the helix. |
| 5 | **COMMS** | `/contact` | Contact | Pedestal with particle-built icons (Email, GitHub, LinkedIn…), selector arrows, "TRANSMIT" opens the contact form or mailto. |

### 2.4 Signature interactions

1. **Nano-build intro:** the swarm flies in from random positions and locks into the core.
2. **Cursor force field:** pointer pushes particles away; click sends a shockwave ring.
3. **Disassemble / reassemble:** hovering a project object disperses it toward the cursor; leaving snaps it back.
4. **Robotic arm construction:** arms reach to the build point with IK; beams stream particles from the tips; the object locks in bottom to top.
5. **Core pulse:** clicking the core sends light + particle ripple + sound outward through the whole scene.
6. **Station transit:** the swarm leaves the old station and streams along the path to the new one; particles stretch into velocity streaks; HUD shows `TRANSIT → ASSEMBLY LINE`.
7. **Idle behavior:** after 20 s without input the camera orbits slowly; arms idle-move; particles drift. Any input cancels instantly.

Every hover interaction has a tap/focus equivalent (Section 11).

### 2.5 HUD (DOM overlay)

- Top-left: wordmark. Top-right: station name, world coordinates, clock.
- Bottom-left: `SOUND: OFF/ON`, quality selector, "Simple mode" link. Bottom-center: station nav (labelled dots, always visible = mini-map).
- 3D-anchored labels (`PROJ_03`, `BUILD COMPLETE`, tech tags) via drei `<Html>` with `occlude` only on high tier (occlusion is costly).
- Bracket focus corners around the active object; `‹ ›` arrows to switch items.
- Scanline/noise overlay in CSS (not a post pass).
- All HUD text is real DOM text: selectable, crawlable, accessible.

---

## 3. Navigation model

### 3.1 State machine

One Zustand store with an **explicit typed transition table**; components never set state directly, they dispatch events.

```
states:  boot | idle(station) | transit(from, to) | detail(slug)
events:  ENTER, GO(station), ARRIVE, OPEN(slug), CLOSE, BACK
```

- Input during `transit` is not dropped: the **last** requested destination is queued and runs on arrival (feels responsive, never stacks flights).
- `detail` is reachable only from `idle(assembly)`; `BACK`/`Esc` returns to it.

### 3.2 Inputs
Click on paths/objects, `←/→` (items within a station), `1–5` (stations), `Esc` (back), mouse wheel (one notch = next item/station, debounced 600 ms), touch swipe, and Tab/Enter on the DOM nav.

### 3.3 URLs
- Real paths with the History API: `/`, `/assembly`, `/projects/<slug>`, `/skills`, `/about`, `/contact`.
- Tiny custom router (`src/app/router.ts`, ~60 lines: `pushState`, `popstate`, route ↔ FSM sync). No router dependency.
- Deep links boot straight into that station (boot sequence shortened to ~1 s).
- Browser back/forward map to FSM `GO`/`CLOSE` events.
- Host rewrites: every unknown path serves the prerendered file if it exists, else `index.html`.

### 3.4 Project detail
Camera pushes in on the object; an HTML side panel slides in (problem, role, stack, results, links, gallery). The same content is the prerendered `/projects/<slug>` page.

---

## 4. Tech stack

Use the latest stable versions at scaffold time and record the exact versions in `docs/DECISIONS.md`. If a peer-dependency conflict appears (e.g. a package not yet on React 19), stop and report rather than forcing it.

### 4.1 Required stack

| Layer | Choice | Notes |
|---|---|---|
| Build | **Vite** + **React 19** + **TypeScript (strict)** | `noUncheckedIndexedAccess` on |
| 3D | **three** + **@react-three/fiber v9** + **@react-three/drei v10** | Import drei pieces individually for tree-shaking |
| Post-processing | **@react-three/postprocessing** + `postprocessing` | |
| Animation | **GSAP** | Camera flights, timelines |
| State | **Zustand** | World FSM, quality, audio |
| Styling (HUD) | **Tailwind CSS v4** (`@tailwindcss/vite`) + small custom CSS | |
| Fonts | `@fontsource/orbitron`, `@fontsource/jetbrains-mono`, `@fontsource-variable/inter` | Self-hosted |
| Shaders | Custom **GLSL** via `vite-plugin-glsl` | `#include` chunks for noise |
| Audio | Raw **WebAudio** (no library) | `howler` only if real audio files are added later |
| Debug | **leva** + **r3f-perf** | Loaded via dynamic `import()` behind `import.meta.env.DEV`; must not appear in the prod bundle |
| Tests | **Vitest** (unit), **Playwright** (smoke + screenshots) | |
| Lint/format | ESLint 9 flat config + `typescript-eslint` + Prettier | |
| Package manager | **pnpm** | |
| Hosting | **Vercel** (default) or Netlify | Preview deploy per push |

### 4.2 Optional (ask first)
- `three-stdlib` / three `examples/jsm` addons: `MeshSurfaceSampler` (three's own addons are already available via `three/examples/jsm`, so prefer those; no new dep)
- `detect-gpu` (only if the boot benchmark proves unreliable)
- `rollup-plugin-visualizer` (bundle analysis in Phase 9)
- `@react-three/rapier` (only if physical sparks are wanted)
- `i18next` (only if multilingual)

### 4.3 Environment
- Node.js 20+ (22 LTS preferred), pnpm 9+, Git
- Windows 11 dev machine: scripts must be cross-platform (no bash-only npm scripts; use node scripts)
- Chrome (primary), Firefox, Safari (via a real Mac/iPhone or BrowserStack) for cross-checks
- Optional: Blender 4.x only if replacing procedural models later

---

## 5. Architecture

### 5.1 Layers

```
index.html (prerendered per route)
 ├─ <BootScreen>      pure HTML/CSS, inline critical CSS, visible at first paint
 ├─ <SiteContent>     semantic HTML of the current route (SEO + fallback + screen readers)
 └─ <World>           lazy chunk: canvas + HUD, mounted only if WebGL2 OK and not "simple mode"
```

- When `<World>` is active, `<SiteContent>` becomes the **accessible outline** (visually hidden but focusable; the HUD links into it). The canvas is `aria-hidden`.
- When WebGL2 is missing, the context is lost twice, the tier falls to fallback, or the user picks "Simple mode", `<SiteContent>` is styled as the full 2D site. **There is no separate fallback codebase.**

### 5.2 Folder structure

```
/src
  /app
    App.tsx                  # layout: boot, content, lazy world
    router.ts                # History API <-> FSM sync
    entry-client.tsx         # hydrate content, then lazy-load world
    entry-server.tsx         # renderToString(<SiteContent route>) for prerender
  /state
    useWorld.ts              # FSM + transition table
    useQuality.ts            # tier, benchmark result, user override
    useAudio.ts              # mute, volume, unlocked
  /world
    World.tsx                # lazy root: <Canvas> + HUD
    WorldCanvas.tsx          # renderer settings, context-loss handling
    layout.ts                # station coordinates, waypoints
    CameraRig.tsx            # curve flights, parallax, idle orbit
    Lighting.tsx
    Environment.tsx          # fog, floor, haze cones, backdrop
    PostFX.tsx               # tiered effect stack
    /stations                # one lazy chunk each
      CoreHall.tsx  AssemblyLine.tsx  Schematics.tsx  Archive.tsx  Comms.tsx
    /objects
      Core.tsx               # energy core (rings, emissive, pulse)
      RoboticArm.tsx         # procedural arm, consumes lib/ik
      HoloTable.tsx
    /particles
      ParticleEngine.ts      # backend-agnostic API (see 6.1)
      gpgpu/                 # WebGL2 ping-pong implementation
      Swarm.tsx              # R3F component rendering the single swarm
      allocator.ts           # slices of the pool per "group"
      targets/               # shape generators (run in worker)
        worker.ts  text.ts  primitives.ts  procedural.ts  mortonSort.ts
      /shaders
        velocity.frag.glsl  position.frag.glsl
        render.vert.glsl    render.frag.glsl
        /chunks  curlNoise.glsl  hash.glsl
    /fx
      Beam.tsx  HazeCone.tsx
  /ui
    BootScreen.tsx  Hud.tsx  StationNav.tsx  ProjectPanel.tsx
    SoundToggle.tsx  QualityMenu.tsx  SiteContent.tsx
  /audio
    engine.ts                # AudioContext, master bus, unlock on gesture
    voices.ts                # hum, pulse, blip, whoosh, servo (synth recipes)
  /content
    projects.ts  skills.ts  timeline.ts  profile.ts  schema.ts
  /lib
    ik.ts  springs.ts  device.ts  benchmark.ts  math.ts
/scripts
  prerender.mjs              # builds static HTML for every route + sitemap.xml
/tests
  unit/  e2e/
/docs
  DECISIONS.md
/public
  /og  favicon.svg  robots.txt
```

**Rule:** all editable portfolio content lives in `/src/content/*.ts` as typed data. No content hard-coded in components.

### 5.3 Content schema

```ts
export interface Project {
  slug: string;                 // URL: /projects/<slug>
  code: string;                 // "PROJ_01"
  title: string;
  tagline: string;
  year: number;
  role: string;
  stack: string[];
  summary: string;              // 1–2 lines for the HUD card
  caseStudy: { problem: string; solution: string; result: string };
  metrics?: { label: string; value: string }[];   // "Load time", "-62%"
  links: { live?: string; repo?: string };
  media: {
    cover: { src: string; alt: string };
    gallery: { src: string; alt: string }[];
  };
  buildShape:
    | { kind: 'primitive'; shape: 'cube' | 'sphere' | 'torus' | 'icosahedron' }
    | { kind: 'text'; text: string }          // e.g. a short logotype
    | { kind: 'svg'; path: string }           // single-path SVG logo
    | { kind: 'procedural'; name: string };   // registered generator
  accent: string;               // hex, tints the build beam + rim light
  featured?: boolean;
}
```

Content files use `satisfies` so typos fail at compile time. A unit test checks slugs are unique, codes are sequential and every image has `alt` text.

---

## 6. Core systems

### 6.1 Particle engine (the heart)

**Goal:** one persistent swarm of 16k–147k GPU particles that forms any shape, morphs, streams between stations, reacts to the pointer and is fed by the arms.

**Engine API (backend-agnostic):**
```ts
interface ParticleEngine {
  allocate(group: string, count: number): Slice;         // reserve a range of the pool
  setTargets(slice: Slice, targets: Float32Array, opts?: MorphOpts): void;
  setUniforms(u: Partial<SimUniforms>): void;           // pointer, shock, build, emitters
  resize(tier: Tier): void;                              // live particle-count change
  step(dt: number): void;
  dispose(): void;
}
```

**Simulation (WebGL2 GPGPU, ping-pong float textures):**
- Texture size per tier: low **128²** (16,384), medium **256²** (65,536), high **384²** (147,456).
- **Velocity pass** and **position pass** (two textures). `position.w` = per-particle seed; `velocity.w` = group id.
- **Targets texture A + B** and `uMorph` (0→1). Each particle's morph start is staggered by `seed` and target height for an organic sweep.
- Forces in the velocity pass:
  - Spring toward target, scaled by `uAssemble` (0 = free cloud, 1 = locked), critically damped so locked shapes don't jitter.
  - **Curl noise** turbulence scaled by `1 - uAssemble`, plus tiny idle jitter.
  - **Pointer repulsion** from `uPointer` (world point on the station's interaction plane) within `uPointerRadius`.
  - **Shockwave**: expanding ring from `uShockOrigin` at `uShockTime`, thin Gaussian band, pushes radially.
  - **Build gate** (6.4): particles whose normalized target height is above `uBuild` are held at the nearest arm-tip emitter `uEmitters[3]` instead of their target.
  - Velocity clamp and damping for stability on frame spikes (fixed `dt` clamp at 1/30 s).
- **Float support:** require `EXT_color_buffer_float`; else try `HalfFloatType` (works on all modern iOS); else CPU-simulated 4k particles; else fallback site. Log which path was taken.

**Smooth morphs without popping:**
- All shape generators output exactly `count` points (resampled), shuffled deterministically.
- Both source and target sets are **sorted by Morton (Z-order) code** before upload, so particle *i* moves to a spatially near point. This removes the "everything crosses through the middle" look.
- Target generation runs in a **Web Worker**; results are cached per `(shape, count)`.

**Render pass:**
- `THREE.Points` with `gl_PointSize` attenuated by depth, soft round sprite in the fragment shader, additive blending, `depthWrite: false`.
- Color from speed and pointer proximity (cyan → white at high energy), tinted by the active project's `accent`.
- **Fake DOF:** point size and alpha scale with distance from `uFocusDistance`, so particles blur out of focus for free.
- Output emissive values > 1 so HDR bloom picks them up.

**Groups:** the pool is split into slices (`core`, `hero`, `text`, `ambient`). On transit, slices are re-targeted to the destination station and the swarm streams along the floor path (path curve fed as a uniform for the in-flight attraction).

**Acceptance:** 65k particles at 60 fps on the medium tier on a mid-range laptop; morph between two shapes has no popping or center-collapse; tier change resizes the pool live without a reload.

### 6.2 Energy core

- Procedural and original: inner emissive icosphere, three gyroscope rings on different axes, an outer ring of hexagonal segments rotating at different speeds.
- Emissive materials with `toneMapped: false` and intensity > 1; bloom threshold 1.0 so only these glow (true selective bloom without a second pass).
- One point light (no shadows) lights the floor; a haze cone (additive, fresnel-faded cylinder) above it.
- **Pulse:** `uPulse` drives emissive intensity, triggers a particle shockwave from the core, a small camera shake (not in reduced motion) and the pulse sound.
- Orbiting ring of ~2k particles from the `core` slice, plus animated HUD ticks.

### 6.3 Robotic arms

- Procedural: base turntable, 2 main segments, wrist, tool tip with an emissive emitter. Bevelled look via `RoundedBox` (drei). Instanced where several arms share geometry.
- **IK (`lib/ik.ts`):** base yaw (atan2) + **analytic two-bone IK** in the arm plane + wrist pitch to point the tool at the target. Deterministic, cheap, testable. Joint limits enforced.
- **Mechanical feel:** joints follow IK output through **critically damped springs** (`lib/springs.ts`) with a max angular speed, so motion looks servo-driven; brief settle pauses between moves.
- **Behaviors per arm:** `idle → reach → build → retract`, driven by the Assembly Line timeline.
- During `build`: tip emits a beam (stretched additive quad, flickering) plus sparks from the swarm's `ambient` slice; tip world positions feed `uEmitters`.
- 3 arms at 120°; each covers one vertical band of the object.
- A `variant="glb"` prop can later swap in a Blender model without changing behavior code.

**Acceptance:** IK unit tests (reachable targets within 1e-3 error, unreachable targets clamp without NaN).

### 6.4 Project build ("nano-build")

1. Arrival or project switch: current object's slice goes `uAssemble → 0` and drifts as a cloud.
2. New targets are set; `uBuild = 0`, so all hero particles are parked at the arm tips.
3. Arms reach; beams on; `uBuild` animates 0 → 1 over ~2.5 s. Particles above the threshold stream from the tips; below it they lock in. The object prints bottom to top.
4. Finish: flash (pulse on the hero slice), beams off, arms retract, HUD card fades in (code, title, year, tags, "CLICK TO EXPLORE").
5. Hover/focus: disperse toward pointer. Click/Enter: camera pushes in, panel opens, URL becomes `/projects/<slug>`.

Fast-switching mid-build cancels the timeline cleanly (GSAP `kill()`) and starts the next build from the current particle state, never from a reset.

### 6.5 Camera rig

- Waypoints `{ position, lookAt, fov }` per station in `layout.ts`, tunable with leva in dev.
- Flights follow a **CatmullRom curve** that arcs around the core (never through it); GSAP animates a single `progress` value, `power3.inOut`, 1.6–2.4 s scaled by distance.
- During flight: velocity streaks on particles, chromatic aberration spike, HUD labels fade.
- Damped mouse parallax at stations; idle orbit after 20 s.
- Reduced motion: flights become a 300 ms crossfade cut; no parallax, orbit, shake or streaks.

### 6.6 Post-processing (order matters)

1. Bloom (mipmap blur, threshold 1.0, HDR emissives)
2. Depth of field (**high tier only**, focus on active object)
3. Chromatic aberration (very subtle, spikes during transit)
4. Noise / film grain (low)
5. Vignette

Use a single `EffectComposer` with merged effects (pmndrs merges compatible effects into one pass). Scanlines live in CSS, not in the composer.

### 6.7 Audio (synthesized)

- `audio/engine.ts`: one `AudioContext`, master gain, a gentle compressor; created **only after the first user gesture**.
- Voices built from oscillators, filtered noise and envelopes:
  - Lab hum: two detuned low sines + filtered noise, slow LFO
  - Core pulse: pitch-dropping sine + sub thump
  - UI blip: short sine/triangle chirp
  - Transit whoosh: band-passed noise sweep
  - Servo: filtered saw whose pitch follows arm joint speed
- Default **off**; toggle in HUD; choice stored in `localStorage`; respects `prefers-reduced-data` (stays off by default).
- If real audio files are ever added: document licenses in `/public/audio/LICENSES.md` and ask about `howler`.

---

## 7. Content the owner provides

Placeholders are fine to start; swap later.

- [ ] Name, role, one-line positioning, manifesto (≤ 40 words)
- [ ] 3–5 projects: title, year, role, stack, summary, case study (problem/solution/result), 1–3 metrics, cover + 2–4 gallery images **with alt text**, live/repo links, preferred build shape
- [ ] Skills grouped: Frontend, 3D/Creative, Backend, Tools
- [ ] Timeline: 4–8 entries
- [ ] Contact links, email, optional resume PDF
- [ ] Wordmark (or a generated text wordmark)
- [ ] Bio (~80 words), optional headshot
- [ ] Domain (optional at first)
- [ ] Contact form backend: mailto only, or a form service (Formspree/Netlify Forms; ask first)

Images: WebP/AVIF, max 1600 px wide, cover < 150 KB, lazy-loaded in panels only.

---

## 8. Performance budgets & quality tiers

### 8.1 Targets
- 60 fps on a mid-range laptop (integrated GPU) at **medium**
- Boot screen painted **< 1 s** (it's static HTML/CSS); world interactive **< 3.5 s** on broadband
- Initial JS (gzipped) **< 60 KB** before the world chunk; world core chunk **< 350 KB**; each station chunk **< 60 KB**
- Total transfer before first interaction **< 2 MB**
- CLS = 0 on the HUD and content layer
- GPU memory stable after 5 minutes of station switching

### 8.2 Quality tiers

| Tier | Particles | Post FX | DPR cap | Extras |
|---|---|---|---|---|
| **High** | 147k (384²) | Full stack incl. DOF | 2 | Reflective floor (`MeshReflectorMaterial`), `<Html occlude>` |
| **Medium** | 65k (256²) | Bloom + CA + grain + vignette | 1.5 | Rough floor with baked glow decals; fake particle DOF |
| **Low** | 16k (128²) | Bloom only (half-res) | 1 | No haze cones, fewer arm sparks |
| **Fallback** | none | none | n/a | `<SiteContent>` as the full 2D site |

**Tier selection:**
1. Static guess from `device.ts` (WebGL2? float RT support? `hardwareConcurrency`, `deviceMemory`, touch, screen size). Touch/small screens start at **low**.
2. **Boot benchmark (`benchmark.ts`):** while the boot log runs, step the simulation off-screen for ~45 frames at the guessed tier; median frame time picks the final tier. Result cached in `localStorage` for return visits (re-measured if the GPU string changes).
3. Runtime: drei `PerformanceMonitor` steps down if fps < 45 for ~3 s; never steps up more than once per session (avoids oscillation).
4. User override in the HUD quality menu always wins.

**Render loop rules:** always-on loop while visible; when the tab is hidden, stop the loop and suspend audio; when idle at a station > 20 s, halve the simulation rate (render stays 60 fps, physics interpolates).

### 8.3 Optimization rules
- One swarm = one draw call; instancing for repeated meshes; aim < 80 draw calls per frame.
- Reuse geometries/materials; dispose on unmount; no per-frame allocations in `useFrame` (module-level scratch vectors).
- Never read back from the GPU in the frame loop (pointer interaction uses CPU raycast against simple planes).
- Lazy-load each station's chunk; prefetch the neighbor station's chunk when the hub is idle.
- Handle `webglcontextlost`/`restored`: rebuild GPU resources; after a second loss within a session, switch to fallback.

---

## 9. Phased build plan

Each phase ends with: dev run, `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, preview deploy, short report, commit. **Stop and wait for approval after each phase.**

### Phase 1: Foundation & shell
- `git init`, scaffold Vite + React 19 + TS strict + pnpm; ESLint/Prettier; Vitest; `CLAUDE.md` + `docs/DECISIONS.md`
- Content files with placeholder data and the schema
- `<BootScreen>` (static HTML/CSS) + `<SiteContent>` for every route + custom router
- `scripts/prerender.mjs`: static HTML per route + `sitemap.xml` + `robots.txt`
- Lazy `<World>` with `<Canvas>`, placeholder floor/fog/lights, camera rig with 2 waypoints, quality/device store, leva + r3f-perf in dev only
- Vercel project with preview deploys (owner connects the account)
- **Done when:** every route returns meaningful prerendered HTML with JS disabled; scene renders at 60 fps; a button flies between 2 waypoints; prod bundle contains no leva/r3f-perf.

### Phase 2: Particle engine
- GPGPU velocity/position passes, render shader, worker-based target generators (sphere, cube, torus, text), Morton sort, allocator
- Demo: sphere → cube → owner's name; pointer repulsion + click shockwave; live tier resize
- Playwright smoke test (headless Chromium with SwiftShader): page loads, canvas renders non-black pixels, no console errors
- **Done when:** 65k particles at 60 fps (medium); morph has no popping; pointer feels immediate; tier change resizes live; tested on at least one iPhone/Safari via the preview URL.

### Phase 3: Core + Boot + Core Hall
- Procedural core with emissive rings, pulse, haze cone; boot benchmark + boot log with real progress; swarm converges into the core
- Core Hall: name/role particle text, four glowing paths
- `PostFX` with tier toggles
- **Done when:** boot → hub is cinematic and stable; core pulse ripples the whole scene; benchmark picks a sensible tier on 2 different machines.

### Phase 4: Navigation + HUD
- Full FSM with transition table and input queue; curve camera flights; swarm streams between stations; all input methods; History API sync
- HUD: top bar, station dots, coordinates, sound/quality/simple-mode controls, anchored labels, focus brackets
- Placeholder platform + label for each station
- **Done when:** every station reachable by click/keys/URL/swipe; back/forward work; reduced-motion mode works; FSM unit tests pass.

### ★ Milestone: Vertical slice (after Phase 5)
Boot → hub → assembly → one project fully built and opened, with sound off, on the preview URL. Owner reviews the *feel* before Phases 6–7. Adjust timing, colors and camera here, while it's cheap.

### Phase 5: Robotic arms + Assembly Line
- Procedural arm, two-bone IK with springs, per-arm state machine, beam + sparks, emitter uniforms
- Build sequence driven by `projects.ts`; switching, hover disperse, click-to-open panel at `/projects/<slug>`
- **Done when:** switching projects triggers a convincing build with 3 arms; fast switching never breaks state; panel shows case-study content; IK tests pass.

### Phase 6: Remaining stations
- **Schematics:** holo table, skill-group morphs, hover/focus explode
- **Archive:** helix timeline with interactive nodes
- **Comms:** pedestal, particle icons, selector, contact form/mailto
- **Done when:** all stations have real content and distinct interactions, each a separate lazy chunk within budget.

### Phase 7: Audio, polish, juice
- Synth audio engine and voices; UI micro-interactions; idle behavior; camera shake on pulse; CA spikes on transit; loading/empty states
- **Done when:** the experience feels cohesive with sound on and off; no sound before a user gesture.

### Phase 8: Fallback, accessibility, SEO hardening
- `<SiteContent>` full 2D styling for fallback/simple mode; WebGL2 + float detection paths; context-loss fallback
- Focus order, ARIA landmarks/labels, visible focus rings, skip-3D link, contrast check, reduced motion/data
- Per-route meta + OG tags, JSON-LD `Person` + `CreativeWork` per project, generated OG images (static per route), favicon
- **Done when:** Lighthouse Accessibility ≥ 95 and SEO ≥ 95 on shell and fallback; site fully usable with WebGL disabled and with keyboard only.

### Phase 9: Optimization & launch
- Bundle analysis, font subsetting, image compression, budget check script in CI (`pnpm check:budgets` fails if Section 8.1 is exceeded)
- Real devices: mid-range Android, iPhone, low-end laptop; 5-minute memory soak
- Production deploy, custom domain, optional privacy-friendly analytics (ask first)
- **Done when:** Section 8 budgets are met, Section 12 checklist passes, production URL is live.

---

## 10. Accessibility, SEO & fallback (non-negotiable)

- `<SiteContent>` is the single source of accessible, indexable content; the 3D world is an enhancement on top of it.
- Every route (`/`, `/assembly`, `/projects/<slug>`, `/skills`, `/about`, `/contact`) is prerendered with unique `<title>`, description, canonical URL and OG/Twitter tags.
- Canvas is `aria-hidden="true"`; HUD and panels use real buttons/links with labels; station changes are announced via an `aria-live="polite"` region.
- Full keyboard navigation (Tab, arrows, Enter, Esc) with visible focus; a "Skip 3D" link is the first focusable element.
- `prefers-reduced-motion`: no warp, shake, idle orbit, parallax or large particle motion; keep fades.
- `prefers-reduced-data` or `Save-Data`: start in simple mode, offer "Load 3D".
- Never rely on color alone; HUD text meets WCAG AA.

---

## 11. Mobile strategy

- Touch/small screens default to **low**; DOF off; DPR 1.
- Swipe left/right changes item; two-finger swipe or the nav dots change station; tap = select. Every hover effect has a tap equivalent (tap once disperses, tap again opens).
- Pointer interaction uses touch position while the finger is down; shockwave on tap.
- HUD respects `env(safe-area-inset-*)` and uses `dvh` units; landscape and portrait both supported.
- If fps stays < 30 after stepping down to low, show a one-time "Switch to simple mode?" prompt.
- Watch iOS memory: release station GPU resources that are 2+ stations away.

---

## 12. Testing & QA checklist

Automated (CI on every push):
- [ ] Unit: FSM transitions, router mapping, IK, springs, Morton sort, content validation
- [ ] E2E (Playwright): each route loads, prerendered HTML has the right `<h1>`, canvas renders, no console errors/WebGL warnings, keyboard can reach a case study
- [ ] Budgets: bundle sizes within Section 8.1
- [ ] Lighthouse CI on shell + fallback: Performance ≥ 80, Accessibility ≥ 95, SEO ≥ 95

Manual (each phase on the preview URL, full pass before launch):
- [ ] No memory growth after 5 min of station switching
- [ ] fps ≥ 55 on medium during transitions
- [ ] Deep links: `/projects/<slug>`, `/contact`
- [ ] Back/forward buttons
- [ ] Sound toggle persists; no sound before a gesture
- [ ] Resize and orientation change (camera aspect, HUD)
- [ ] Tab hidden → loop paused, audio suspended; resumes cleanly
- [ ] Chrome, Firefox, Safari desktop; Chrome Android, Safari iOS
- [ ] WebGL disabled → fallback site; JS disabled → content still readable

---

## 13. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Float render targets unsupported | Half-float path → CPU 4k path → fallback (6.1) |
| Safari/iOS WebGL quirks and memory limits | Test from Phase 2 via preview URL; release far-away station resources; keep shaders WebGL2-core only |
| Laptop performance | Benchmarked tiers, DPR cap, one-draw-call swarm, high-only DOF/reflections |
| Bundle bloat (three + drei) | Lazy world chunk, per-station chunks, individual drei imports, CI budget check |
| Spectacle hides content | ≤ 3 interactions to a case study; DOM nav always visible; deep links |
| SEO invisibility | Prerendered routes from the same content components |
| Motion sickness | Reduced-motion mode, damped camera, arcs instead of rushes, no FOV punches |
| Scope creep | Vertical slice milestone; core loop (core + swarm + arms + projects) before extras |
| Library churn (React 19 peers) | Pin versions, log them in `DECISIONS.md`, stop and report on conflicts |
| IP/trademark | Original designs only; no Marvel/Disney names, logos or assets |

---

## 14. Definition of done

1. Boot → Core Hall → all 5 stations reachable and polished
2. Robotic arms visibly build each project from the shared swarm
3. Repulse, shockwave, morph and explode work on every station (with tap/keyboard equivalents)
4. Budgets met on target devices; auto-tiering works
5. Fallback/simple mode works with identical content (same components)
6. Accessibility and SEO targets met; production URL live
7. README: how to run, edit content in `/src/content`, add a project, add a build shape, tune tiers, and what each `pnpm` script does

---

## 15. Kickoff prompt (paste into Claude Code)

```
Read PROJECT_PLAN.md completely.

1. Summarize the project in about 10 lines and list any questions or
   assumptions you need confirmed. Do not write code yet.
2. After I answer, begin Phase 1 only (Foundation & shell).
3. When Phase 1 is done: run the dev server, build, lint, typecheck and
   tests, report the real results, make a git commit, and stop.
4. Wait for me to say "continue" before starting Phase 2.

Follow Section 0 at all times. Procedural geometry, shaders and sound only.
```

### Placeholders to fill before starting

```
NAME:            <your name>
ROLE:            <developer / designer / 3D artist ...>
MANIFESTO:       <one or two lines, ≤ 40 words>
PROJECTS:        <3–5 projects, or "use dummy data">
BRAND ACCENT:    cyan #4DEBFF (default)
SOUND:           WebAudio synth (default)
CONTACT FORM:    mailto (default) or form service
DEPLOY TARGET:   Vercel (default) or Netlify
DOMAIN:          <optional>
```
