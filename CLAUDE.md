# THE FORGE: working rules

Spec: `PROJECT_PLAN.md` (read it before working). Decisions: `docs/DECISIONS.md` (read it, append to it).

- Work phase by phase (plan Section 9). After each phase: `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, run the dev server, report real results, commit, stop and wait for "continue".
- Procedural only: no downloaded models or audio files.
- Respect performance budgets (plan Section 8); lower a feature's tier instead of removing it.
- TypeScript strict, small files, no `any`. Explain non-obvious shader/math in comments.
- Ask before adding dependencies not in plan Section 4.1.
- All portfolio content lives in `src/content/*.ts`. Never hard-code content in components.
- `src/ui/SiteContent.tsx` and everything it imports must stay free of three.js (it is server-rendered).
- three.js objects from hooks: mutate them via `useThree((s) => s.get)` inside effects or via `useFrame` state, to satisfy `react-hooks/immutability`.
- Originality: no Marvel/Disney names, logos, characters or designs.
- Public content must not include the owner's phone, home address, date of birth, family names or religion.
