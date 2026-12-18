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

## [2026-12-19] Move Add/Edit Member form into a modal dialog
- Phase / tasks: P5 / P5-6e (Members modal form)
- What changed:
  - Moved the Add / Edit Member form in `src/components/MembersScreen.tsx` into a modal dialog (`.modal-backdrop` + `.modal-card`) supporting `Escape` key and backdrop click to close, keeping `Membership Mix` clean on the right column.
- Files touched: `src/components/MembersScreen.tsx`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (36.09 KB gzip / 300 KB max), `npm test` (27/27 passed), `npm run lint`, `npm run format:check`
- Decisions: none
- Follow-ups / known issues: Ready to start Phase 6 (`P6-1` backend set up — auth, database, hosting).

## [2026-12-19] Balance ReportsScreen 3-column height & remove empty space
- Phase / tasks: P5 / P5-6e (Reports whitespace fix)
- What changed:
  - Rebalanced `src/components/ReportsScreen.tsx` across all 3 columns: `Attendance Trends` + `Busiest Hours` in column 1, `Daily Summary` + `Monthly Income, Expenses & Profit` (with `SplitBar`) + `Best-Selling Items` in column 2, and `Membership Mix` + `Expiring & Expired Memberships` (with `EmptyState`) in column 3.
- Files touched: `src/components/ReportsScreen.tsx`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (35.97 KB gzip / 300 KB max), `npm test` (27/27 passed), `npm run lint`, `npm run format:check`
- Decisions: none
- Follow-ups / known issues: Ready to start Phase 6 (`P6-1` backend set up — auth, database, hosting).

## [2026-12-19] Move Settings Recent Audit Log into a modal
- Phase / tasks: P5 / P5-6e (Settings whitespace fix)
- What changed:
  - Moved the `Recent Audit Log` list in `src/components/SettingsScreen.tsx` into a modal dialog opened via `Audit Log (N)` button in `Staff & Relief Accounts` (supports `Escape` key and backdrop click to close), eliminating the tall empty space in the other columns.
  - Added `.modal-backdrop`, `.modal-card`, and `.modal-scroll-body` styles in `src/styles.css`.
- Files touched: `src/components/SettingsScreen.tsx`, `src/styles.css`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (35.88 KB gzip / 300 KB max), `npm test` (27/27 passed), `npm run lint`, `npm run format:check`
- Decisions: none
- Follow-ups / known issues: Ready to start Phase 6 (`P6-1` backend set up — auth, database, hosting).

## [2026-12-19] Uniform 4-card KPI Strip & hero overlap fix across all screens
- Phase / tasks: P5 / P5-6e (follow-up fix for Members, Shifts, Expenses, Reports, Settings)
- What changed:
  - Added shared `KpiCard` (`src/components/PageLayout.tsx`) with icon box, metric value, subtext, and `MiniSparkline`, and added the 4-card KPI strip to all 6 screens (`CounterScreen`, `MembersScreen`, `ShiftsScreen`, `ExpensesScreen`, `ReportsScreen`, `SettingsScreen`).
  - Removed `height: 100%` from `.hero-banner-card` and `.hero-dark-card` (`src/styles.css`) so CSS Grid `align-items: stretch` keeps equal row heights without overflowing into the KPI row.
  - Migrated `MembersScreen`, `ShiftsScreen`, `ReportsScreen`, and `SettingsScreen` onto `BentoGrid` + `HeroPrimaryCard` + `HeroGaugeCard` + `EmptyState`.
- Files touched: `src/components/PageLayout.tsx`, `src/styles.css`, `src/components/CounterScreen.tsx`, `src/components/MembersScreen.tsx`, `src/components/ShiftsScreen.tsx`, `src/components/ExpensesScreen.tsx`, `src/components/ReportsScreen.tsx`, `src/components/SettingsScreen.tsx`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (35.59 KB gzip / 300 KB max), `npm test` (27/27 passed), `npm run lint`, `npm run format:check`
- Decisions: none
- Follow-ups / known issues: Ready to start Phase 6 (`P6-1` backend set up — auth, database, hosting).

## [2026-12-19] Navy/Purple/Peach/Cream template, 12-col PageLayout, and Area Chart
- Phase / tasks: P5 / P5-6e (template + color palette + 12-column fluid BentoGrid)
- What changed:
  - Created shared 12-column layout primitives (`src/components/PageLayout.tsx`: `BentoGrid`, `HeroPrimaryCard`, `HeroGaugeCard`, `EmptyState`) and applied across all 6 screens.
  - Applied user's 4-color palette (`#333D6D` Deep Navy, `#723EC3` Royal Purple, `#FFCF95` Warm Peach, `#FFF0D9` Warm Cream) and dark-navy gym dashboard template (`src/styles.css`, `src/app.tsx`) with sticky full-height sidebar, compact tablet icon rail, and floating bottom pill bar on mobile (`<768px`).
  - Added `InteractiveAreaChart` (glowing line/area chart with interactive hover/tap nodes) and `MiniSparkline` (4-card KPI strip) in `src/components/Charts.tsx`.
  - Upgraded `ExpensesScreen` with hero mini-stats (`This Week`, `This Month`, `Biggest Category`), full `Recent Expenses` table with internal scroll, and `EmptyState` CTAs.
- Files touched: `src/components/PageLayout.tsx`, `src/components/Charts.tsx`, `src/components/ExpensesScreen.tsx`, `src/components/CounterScreen.tsx`, `src/components/MembersScreen.tsx`, `src/components/ShiftsScreen.tsx`, `src/components/ReportsScreen.tsx`, `src/components/SettingsScreen.tsx`, `src/app.tsx`, `src/styles.css`, `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (34.90 KB gzip / 300 KB max), `npm test` (27/27 passed), `npm run lint`, `npm run format:check`
- Decisions: none
- Follow-ups / known issues: Ready to start Phase 6 (`P6-1` backend set up — auth, database, hosting).

## [2026-12-19] Fluid responsive scaling, overlap fixes, and interactive charts
- Phase / tasks: P5 / P5-6d (responsive layout polish + interactive charts)
- What changed:
  - Fixed SVG text overlap/clipping in `ArcGauge` and `DonutChart` by replacing SVG `<text>` with centered HTML overlays (`src/components/Charts.tsx`, `src/styles.css`).
  - Replaced static SVG bar chart with `InteractiveBarChart`: responsive HTML+CSS capsule bars, Y-axis gridlines, hover/tap dark tooltips, and active bar inspection pills (no font-scaling distortion).
  - Made `DonutChart`, `SplitBar`, and `HorizontalRankBars` interactive on hover/tap/focus.
  - Made the layout fluid across mobile, tablet, laptop, and ultrawide (`minmax(0, 1fr)`, `clamp()` typography, symmetric `2×2` Settings grid, and matching Hero Row on `ExpensesScreen`).
- Files touched: `src/components/Charts.tsx`, `src/components/ReportsScreen.tsx`, `src/components/ExpensesScreen.tsx`, `src/i18n/strings.ts`, `src/styles.css`, `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (32.32 KB gzip / 300 KB max), `npm test` (27/27 passed), `npm run lint`, `npm run format:check`
- Decisions: none
- Follow-ups / known issues: Ready to start Phase 6 (`P6-1` backend set up — auth, database, hosting).

## [2026-12-19] Reference-matched Charcoal, White & Electric Violet design system
- Phase / tasks: P5 / P5-6c (copied reference aesthetic consistently across all 6 screens)
- What changed:
  - Replaced mixed accent colors with a single cohesive palette matching the reference: `#f4f5f9` canvas, `#ffffff` 22px-rounded cards, `#111216` Charcoal rail & dark gauge cards, `#635bff` Electric Violet primary accent, and `#eeecff` soft lavender badges.
  - Built narrow floating dark left icon rail (`88px` desktop, 3-column mobile drawer) with `DG` emblem, active Violet pill, and bottom avatar/logout (`src/app.tsx`, `src/styles.css`).
  - Added unified `top-header-bar` across all 6 screens and standardized every page on the Hero Row (Violet hero + Charcoal `ArcGauge`), 4-card Mini KPI Strip, and 2-column Bento grid.
  - Fixed DonutChart label clipping and 1-day bar width stretching (`PillBarChart` with capsule background tracks and dark peak-value badge in `src/components/Charts.tsx`).
- Files touched: `src/app.tsx`, `src/styles.css`, `src/components/Charts.tsx`, `src/components/CounterScreen.tsx`, `src/components/MembersScreen.tsx`, `src/components/ShiftsScreen.tsx`, `src/components/ExpensesScreen.tsx`, `src/components/ReportsScreen.tsx`, `src/components/SettingsScreen.tsx`, `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (30.86 KB gzip / 300 KB max), `npm test` (27/27 passed), `npm run lint`, `npm run format:check`
- Decisions: none
- Follow-ups / known issues: Ready to start Phase 6 (`P6-1` backend set up — auth, database, hosting).

## [2026-12-19] Bento Dashboard Layout & Left Sidebar Rail
- Phase / tasks: P5 / P5-6b (user-requested wireframe layout)
- What changed:
  - Replaced top pill navigation with a full-height left-rail sidebar (`src/app.tsx`, `src/styles.css`) featuring a rounded white gym identity card at the top, stacked icon navigation buttons, and a bottom-pinned Logout CTA, collapsing to a mobile topbar + drawer on small screens.
  - Aligned `CounterScreen`, `MembersScreen`, `ShiftsScreen`, and `ReportsScreen` to the 3-row Bento dashboard grid: top full-width status banner, 3-column KPI strip with inline `Sparkline` and `SplitBar` charts (`src/components/Charts.tsx`), and an asymmetric wide-left / right-panel workspace.
- Files touched: `src/app.tsx`, `src/styles.css`, `src/components/Charts.tsx`, `src/components/CounterScreen.tsx`, `src/components/MembersScreen.tsx`, `src/components/ShiftsScreen.tsx`, `src/components/ReportsScreen.tsx`, `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (29.58 KB gzip / 300 KB max), `npm test` (27/27 passed), `npm run lint`, `npm run format:check`
- Decisions: none
- Follow-ups / known issues: Ready to start Phase 6 (`P6-1` backend set up — auth, database, hosting).

## [2026-12-18] Visual redesign: Obsidian & Emerald athletic theme + SVG charts
- Phase / tasks: P5 / P5-6a (user-requested visual & chart upgrade)
- What changed:
  - Added zero-dependency SVG/CSS charts (`src/components/Charts.tsx`): `SplitBar`, `VerticalBarChart`, `DonutChart`, and `HorizontalRankBars`.
  - Redesigned the palette (`src/styles.css`, `src/app.tsx`) into an athletic Obsidian (`#0f172a`) + Kinetic Emerald (`#10b981`) + Solar Amber (`#f59e0b`) + GCash Blue (`#007dfe`) theme with an obsidian glass floating pill navbar and dumbbell emblem.
  - Upgraded `CounterScreen` into a 2-column register layout (KPI hero strip, seamless single-surface product cards, sticky dark Live Ticket panel, and Cash/GCash split bar).
  - Added a Member Status `DonutChart` to `MembersScreen`, live payment `SplitBar` + KPI cards to `ShiftsScreen`, and full visual graphs (daily/hourly attendance bar charts, best-seller ranking bars, income vs expenses split, KPI strip) to `ReportsScreen`.
- Files touched: `src/components/Charts.tsx`, `src/components/CounterScreen.tsx`, `src/components/MembersScreen.tsx`, `src/components/ShiftsScreen.tsx`, `src/components/ReportsScreen.tsx`, `src/app.tsx`, `src/styles.css`, `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (28.37 KB gzip / 300 KB max), `npm test` (27/27 passed), `npm run lint`, `npm run format:check`
- Decisions: none
- Follow-ups / known issues: Ready to start Phase 6 (`P6-1` backend set up — auth, database, hosting).

## [2026-12-18] Phase 5 expenses, owner reports, and CSV exports
- Phase / tasks: P5 / P5-1, P5-2, P5-3, P5-4, P5-5, P5-6, P5-7
- What changed:
  - Added pure reporting & CSV helpers (`src/domain/reports.ts`): daily summary (by source & payment method), monthly income/expenses/profit, best-selling items, expiring/expired memberships, attendance trends (by day, hour, weekday in Manila time), and `toCsv`.
  - Added expense recording & Owner voiding (`src/services/expenses.ts`) enforcing `record_expense` (Staff & Owner allowed, Relief blocked) and till deduction when `paidFromTill` is enabled.
  - Built `ExpensesScreen` (`src/components/ExpensesScreen.tsx`) and Owner-only `ReportsScreen` (`src/components/ReportsScreen.tsx`) with CSV export for each report, wired into `src/app.tsx`.
- Files touched: `src/domain/reports.ts`, `src/domain/reports.test.ts`, `src/services/expenses.ts`, `src/services/expenses.test.ts`, `src/components/ExpensesScreen.tsx`, `src/components/ReportsScreen.tsx`, `src/i18n/strings.ts`, `src/app.tsx`, `src/styles.css`, `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (25.54 KB gzip / 300 KB max), `npm test` (27/27 passed across 12 test files), `npm run lint`, `npm run format:check`
- Decisions: none
- Follow-ups / known issues: Ready to start Phase 6 (`P6-1` backend set up — auth, database, hosting).

## [2026-12-18] Phase 4 shifts, expected cash, variance, and shift guard
- Phase / tasks: P4 / P4-1, P4-2, P4-3, P4-4, P4-5, P4-6
- What changed:
  - Added pure shift cash/GCash/Maya/expense/variance calculation (`src/domain/shifts.ts`).
  - Added `shiftsRepo` and `expensesRepo` (`src/db/repositories.ts`) and shift services (`src/services/shifts.ts`) for opening with starting cash, live expected cash, closing with counted cash and variance, and `getOpenShiftOrThrow()` blocking counter/member transactions when no shift is open.
  - Built `ShiftsScreen` (`src/components/ShiftsScreen.tsx`) with Open Shift, live till/GCash breakdown, Close Shift, and Owner-only Shift History & Variances, plus no-open-shift banners on `CounterScreen` and `MembersScreen`.
- Files touched: `src/domain/shifts.ts`, `src/domain/shifts.test.ts`, `src/db/repositories.ts`, `src/services/shifts.ts`, `src/services/shifts.test.ts`, `src/services/counter.ts`, `src/services/counter.test.ts`, `src/services/members.ts`, `src/services/members.test.ts`, `src/components/ShiftsScreen.tsx`, `src/components/CounterScreen.tsx`, `src/components/MembersScreen.tsx`, `src/i18n/strings.ts`, `src/app.tsx`, `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (22.29 KB gzip / 300 KB max), `npm test` (23/23 passed across 10 test files), `npm run lint`, `npm run format:check`
- Decisions: none
- Follow-ups / known issues: Ready to start Phase 5 (`P5-1` expense entry).

## [2026-12-18] UI polish: floating pill navigation bar and cohesive design system
- Phase / tasks: P1 / P1-6a (user-requested UI polish)
- What changed:
  - Replaced the stacked topbar/nav with a sticky, center-aligned floating pill navigation bar (`backdrop-filter: blur(12px)`, soft shadow, active pill indicator, and primary CTA button) in `src/app.tsx` and `src/styles.css`.
  - Added a responsive mobile hamburger menu with a dropdown drawer for small screens.
  - Applied a cohesive minimal palette (`#f8fafc` canvas, `#ffffff` cards, `#0f172a` ink, `#2563eb` Royal Blue accent), soft shadows, focus-visible rings, and `prefers-reduced-motion` support.
- Files touched: `src/app.tsx`, `src/styles.css`, `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (20.41 KB gzip / 300 KB max), `npm test` (21/21 passed), `npm run lint`, `npm run format:check`
- Decisions: none
- Follow-ups / known issues: Ready to start Phase 4 (`P4-1` open shift with starting cash).

## [2026-12-18] Phase 3 walk-ins, product sales, payments, and void flow
- Phase / tasks: P3 / P3-1, P3-2, P3-3, P3-4, P3-5, P3-6
- What changed:
  - Added pure counter calculations and today-in-Manila transaction summary (`src/domain/counter.ts`) excluding voided records from totals.
  - Added `salesRepo` (`src/db/repositories.ts`) and counter/void services (`src/services/counter.ts`) for walk-ins, product sales, combined entrance + product transactions, and Staff-request / Owner-approve void workflow with audit logging.
  - Built `CounterScreen` (`src/components/CounterScreen.tsx`) with Regular ₱40 / Student ₱30 walk-in buttons, product sachet quantity tiles, Cash/GCash/Maya payment selection with optional reference number, combined charge, and Today's Transactions list, wired into `src/app.tsx`.
- Files touched: `src/domain/counter.ts`, `src/domain/counter.test.ts`, `src/db/repositories.ts`, `src/services/counter.ts`, `src/services/counter.test.ts`, `src/components/CounterScreen.tsx`, `src/i18n/strings.ts`, `src/app.tsx`, `src/styles.css`, `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (19.25 KB gzip / 300 KB max), `npm test` (21/21 passed across 8 test files), `npm run lint`, `npm run format:check`
- Decisions: none
- Follow-ups / known issues: Ready to start Phase 4 (`P4-1` open shift with starting cash).

## [2026-12-18] Phase 2 members, check-in, renewal, and CSV import
- Phase / tasks: P2 / P2-1, P2-2, P2-3, P2-4, P2-5, P2-6, P2-7, P2-8
- What changed:
  - Added pure member domain logic (`src/domain/members.ts`): `Active`/`Expiring`/`Expired` status, calendar-month renewal with month-end clamping, fast search/filtering, and CSV import parsing.
  - Added `membersRepo`, `entrancesRepo`, and `membershipPaymentsRepo` (`src/db/repositories.ts`) and member services (`src/services/members.ts`) for add/edit, check-in, expired blocking with renew or walk-in charge, payment/entrance history, and bulk CSV import.
  - Built `MembersScreen` (`src/components/MembersScreen.tsx`) with search-as-you-type, status filter pills, 1-tap check-in, expired block actions, renewal form, history view, and CSV import, wired into `src/app.tsx`.
- Files touched: `src/domain/members.ts`, `src/domain/members.test.ts`, `src/db/repositories.ts`, `src/services/members.ts`, `src/services/members.test.ts`, `src/components/MembersScreen.tsx`, `src/i18n/strings.ts`, `src/app.tsx`, `src/styles.css`, `docs/DECISIONS.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (16.68 KB gzip / 300 KB max), `npm test` (18/18 passed across 6 test files), `npm run lint`, `npm run format:check`
- Decisions: D-008 (calendar-month renewal and month-end clamping)
- Follow-ups / known issues: Ready to start Phase 3 (`P3-1` walk-in entrance buttons on the counter screen).

## [2026-12-16] Phase 1 core data, IndexedDB, PIN auth, roles, and settings
- Phase / tasks: P1 / P1-1, P1-2, P1-3, P1-4, P1-5, P1-6
- What changed:
  - Added TypeScript data schema (`src/types/schema.ts`), centavos/Manila date formatters (`src/utils/format.ts`), and role permission checks (`src/auth/permissions.ts`).
  - Built native typed IndexedDB storage (`src/db/idb.ts`) and repositories (`src/db/repositories.ts`), tested with `fake-indexeddb`.
  - Implemented salted SHA-256 PIN hashing, login rate limiting (5 attempts -> 30s lockout), first-time Owner setup, and PIN login (`src/auth/pin.ts`, `src/components/LoginScreen.tsx`).
  - Added Owner-only settings screen for walk-in rates, membership price (TBD), expiring-soon days, Maya toggle, products, staff/relief accounts, and audit log preview (`src/components/SettingsScreen.tsx`, `src/services/admin.ts`).
  - Built high-contrast, big-button UI shell with role-filtered navigation and central English/Filipino strings (`src/app.tsx`, `src/styles.css`, `src/i18n/strings.ts`).
- Files touched: `package.json`, `package-lock.json`, `src/types/schema.ts`, `src/utils/format.ts`, `src/auth/*`, `src/db/*`, `src/services/admin.ts`, `src/i18n/strings.ts`, `src/components/*`, `src/app.tsx`, `src/styles.css`, `src/app.test.ts`, `docs/DECISIONS.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`
- How it was tested: `npm run build`, `npm run budget` (12.72 KB gzip / 300 KB max), `npm test` (11/11 passed across 4 test files), `npm run lint`, `npm run format:check`
- Decisions: D-007 (native typed IndexedDB wrapper, `fake-indexeddb` devDependency only)
- Follow-ups / known issues: Ready to start Phase 2 (`P2-1` add / edit member).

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
