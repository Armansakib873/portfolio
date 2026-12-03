# THE FORGE

3D workshop portfolio of Md. Arman Hossen. Spec: [PROJECT_PLAN.md](PROJECT_PLAN.md).

## Run

```
pnpm install
pnpm dev          # http://localhost:5173
pnpm build        # client build + SSR build + prerender of every route into dist/
pnpm preview      # serve dist/ at http://localhost:4173
pnpm lint
pnpm typecheck
pnpm test
```

Requires Node 20+ and pnpm 9+.

## Edit content

All text lives in `src/content/`:

- `profile.ts`: name, role, manifesto, bio, contact links, site URL
- `projects.ts`: projects (add one by appending an object; `slug` becomes `/projects/<slug>`)
- `skills.ts`: skill groups
- `timeline.ts`: work, education and milestones

`pnpm test` validates the content (unique slugs, sequential codes, alt text, manifesto length).

## Quality tiers

`src/lib/device.ts`: `guessTier()` picks the starting tier; `TIER_SETTINGS` holds DPR caps and particle counts. Users can override the tier in the HUD. "Simple mode" shows the 2D site.

## Dev tools

In `pnpm dev` a leva panel (look tuning) and a GPU stats panel load automatically. Neither ships in production.
