# Changelog

Newest entries at the TOP. Every change to the project gets an entry (agents and humans).

## Entry template
```
## [YYYY-MM-DD] <short title>
- Phase / tasks: P2 / P2-4, P2-5
- What changed: (plain language, 1–5 bullets)
- Files touched: (key files)
- How it was tested: (commands / manual steps / devices)
- Decisions: (D-XXX if any)
- Follow-ups / known issues: (or "none")
```

---

## [2026-12-15] Phase 0 foundation, PWA scaffold, budget check, and test runner
- Phase / tasks: P0 / P0-1, P0-2, P0-3, P0-4, P0-5, P0-6
- What changed:
  - Initialized git repository in `dream-gym/` with `.gitignore` and committed `AGENTS.md`, `CLAUDE.md`, and `docs/*`.
  - Finalised tech stack (Preact + TypeScript + Vite + Vitest + ESLint/Prettier) in `docs/DECISIONS.md` (D-005) and oldest browser target (Chrome/Edge 90+) in D-006.
  - Scaffolded Preact PWA with `public/manifest.webmanifest`, `public/sw.js`, `public/icon.svg`, and minimal app shell (`src/main.tsx`, `src/app.tsx`, `src/styles.css`).
  - Added `scripts/check-budget.mjs` (`npm run budget`) enforcing the 300 KB gzipped JS+CSS limit.
  - Configured Vitest with passing unit tests for `formatCentavos` in `src/app.test.ts`.
- Files touched: `.gitignore`, `package.json`, `tsconfig.json`, `vite.config.ts`, `eslint.config.js`, `.prettierrc`, `index.html`, `public/*`, `src/*`, `scripts/check-budget.mjs`, `docs/DECISIONS.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (5.31 KB gzip / 300 KB max), `npm test` (2/2 passed), `npm run lint`, `npm run format:check`
- Decisions: D-005 (Accepted), D-006 (Accepted)
- Follow-ups / known issues: Ready to start Phase 1 (`P1-1` data schema).

## [2026-12-15] Project docs and agent rules created
- Phase / tasks: P0 / P0-1 (partial)
- What changed:
  - Added `AGENTS.md` and `CLAUDE.md` so AI agents check the plan before work and document every update.
  - Added `docs/IMPLEMENTATION_PLAN.md` (phased tracker), `docs/REQUIREMENTS.md`, `docs/DECISIONS.md`, and this changelog.
- Files touched: AGENTS.md, CLAUDE.md, docs/*
- How it was tested: n/a (documentation only)
- Decisions: D-001 to D-005 recorded (D-005 stack still proposed)
- Follow-ups / known issues: repo and scaffold not created yet (P0-1, P0-3).
