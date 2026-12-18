# Dream Gym — Implementation Plan (Phase Tracker)

**Last updated:** 2026-12-19 · **Current phase:** Phase 6 · **Overall:** 45 / 71 tasks done

> AI agents: read this file before every task and update it after every change (see `AGENTS.md`).
> Checkbox key: `[ ]` not started · `[~]` in progress · `[x]` done · `[!]` blocked (add the reason beside it)

## Progress overview
| Phase | Name | Tasks | Done | Status |
|---|---|---|---|---|
| 0 | Foundation and decisions | 6 | 6 | Done |
| 1 | Core data, auth and roles | 7 | 7 | Done |
| 2 | Members and check-in | 8 | 8 | Done |
| 3 | Walk-ins, sales and payments | 6 | 6 | Done |
| 4 | Shifts and cash count | 6 | 6 | Done |
| 5 | Expenses and reports | 12 | 12 | Done |
| 6 | Sync, owner remote access and backups | 7 | 0 | Not started |
| 7 | Low-end hardening and QA | 7 | 0 | Not started |
| 8 | Demo build and pitch | 5 | 0 | Not started |
| 9 | Pilot and handover | 7 | 0 | Not started |
| | **Total** | **71** | **45** | |

Status values: Not started · In progress · Done · Blocked.
Order matters: finish a phase's exit criteria before starting the next, unless the owner of the project decides otherwise.

---

## Phase 0 — Foundation and decisions
**Goal:** a working project skeleton with docs and agreed tooling.
- [x] **P0-1** Create the git repo and folder structure; add `AGENTS.md`, `CLAUDE.md`, and `docs/*` (the files are drafted; commit them)
- [x] **P0-2** Finalise the tech stack and record it in `docs/DECISIONS.md` (D-005)
- [x] **P0-3** Project scaffold: build, lint/format, PWA manifest and service worker skeleton
- [x] **P0-4** Performance budget check (script that fails if the bundle is over about 300 KB gzipped)
- [x] **P0-5** Test runner set up with one passing example test
- [x] **P0-6** Choose the oldest browser/device to support; note it in `docs/DECISIONS.md`

**Exit criteria:** app builds, opens in the browser, is installable, docs committed.

## Phase 1 — Core data, auth and roles
**Goal:** data layer and secure access that everything else builds on.
- [x] **P1-1** Data schema: members, entrances, products, sales, membership payments, expenses, shifts, users, audit log (money as integer centavos)
- [x] **P1-2** Local storage layer (IndexedDB) with simple repository functions and tests
- [x] **P1-3** PIN login and roles (Owner, Staff, Relief) with permission checks
- [x] **P1-4** Owner settings screen: walk-in rates (₱40 / ₱30 defaults), membership price (TBD), products and prices, expiring-soon days
- [x] **P1-5** Audit log helper used by all sensitive actions
- [x] **P1-6** UI shell: navigation, big-button theme, high contrast, central strings file (English with Filipino labels)
- [x] **P1-6a** Minimal contemporary UI polish: floating pill-shaped glass navbar, active pill indicator, mobile hamburger drawer, and cohesive Royal Blue accent palette

**Exit criteria:** can log in as each role; Owner can edit settings; Staff cannot; data persists after refresh.

## Phase 2 — Members and check-in
**Goal:** replace the notebook-and-highlighter process for members.
- [x] **P2-1** Add / edit member (name, contact optional, start date)
- [x] **P2-2** Search-as-you-type member lookup (fast with hundreds of members)
- [x] **P2-3** Member status logic: Active / Expiring / Expired (unit-tested pure functions)
- [x] **P2-4** Check-in action that records a time-stamped entrance
- [x] **P2-5** Expired member is blocked: offer **Renew** or **Charge as walk-in**
- [x] **P2-6** Monthly renewal with automatic expiry date (decide and test edge cases, e.g. renewing on the 31st)
- [x] **P2-7** Member payment history view
- [x] **P2-8** Bulk entry or CSV import of existing members from the notebook

**Exit criteria:** a member can be found, checked in, blocked when expired, and renewed — all in a few taps.

## Phase 3 — Walk-ins, sales and payments
**Goal:** the full counter workflow for money coming in.
- [x] **P3-1** Walk-in entrance buttons: Regular ₱40, Student ₱30
- [x] **P3-2** Payment method: Cash / GCash (Maya toggle in settings), optional GCash reference number
- [x] **P3-3** Product sale screen (sachet buttons, quantity, total)
- [x] **P3-4** Combined transaction (entrance + products in one payment)
- [x] **P3-5** Void flow: Staff requests with a reason, Owner approves; recorded in the audit log
- [x] **P3-6** "Today's transactions" list on the counter screen

**Exit criteria:** a full busy-hour sequence can be entered quickly; totals match by hand calculation.

## Phase 4 — Shifts and cash count
**Goal:** catch missing cash and make each shift accountable.
- [x] **P4-1** Open shift with starting cash
- [x] **P4-2** Expected cash calculation (starting + cash sales − cash expenses)
- [x] **P4-3** Close shift with counted cash and variance
- [x] **P4-4** Separate GCash total per shift for matching with the GCash app
- [x] **P4-5** Block transactions when no shift is open; record who ran the shift (Staff or Relief)
- [x] **P4-6** Shift history and variances (Owner view)

**Exit criteria:** a shift can be opened, run, and closed with the correct variance.

## Phase 5 — Expenses and reports
**Goal:** the owner can see how much the gym makes.
- [x] **P5-1** Expense entry (rent, electricity, salary, repairs, restocking, other)
- [x] **P5-2** Daily summary (income by entrance / membership / products; cash vs GCash)
- [x] **P5-3** Monthly income, expenses, and profit
- [x] **P5-4** Best-selling items
- [x] **P5-5** Expiring memberships list
- [x] **P5-6** Attendance trends (per day, busiest hours and days)
- [x] **P5-6a** Athletic Obsidian & Kinetic Emerald theme + zero-dependency SVG charts (`SplitBar`, `VerticalBarChart`, `DonutChart`, `HorizontalRankBars`) and 2-column Counter register layout
- [x] **P5-6b** Left-rail sidebar + 3-row Bento dashboard layout (brand card, stacked nav, bottom logout, top banner, 3 KPI cards with `Sparkline` & `SplitBar`, 2-col asymmetric workspace)
- [x] **P5-6c** Reference-matched Charcoal + White + Electric Violet (`#635bff`) design system: narrow floating left icon rail, unified top header bar across all 6 screens, Violet hero + dark `ArcGauge` card, 4-card mini KPI strip, `PillBarChart`, and centered `DonutChart`
- [x] **P5-6d** Responsive fluid scaling across all screen sizes, HTML+SVG centered gauge/donut overlays (eliminating text clipping), and interactive charts (`InteractiveBarChart`, interactive `DonutChart`, interactive `SplitBar`)
- [x] **P5-6e** Shared `PageLayout` 12-column Bento Grid (`1536px+` 3-col, `1280px` 8/4, `1024px` 7/5, `<768px` floating bottom pill bar), Navy/Purple/Peach/Cream palette (`#333D6D`, `#723EC3`, `#FFCF95`, `#FFF0D9`), `InteractiveAreaChart`, `MiniSparkline`, `EmptyState`, and Expenses table
- [x] **P5-7** CSV export for each report

**Exit criteria:** report numbers match the raw records; Staff/Relief cannot open profit reports.

## Phase 6 — Sync, owner remote access and backups
**Goal:** data is safe in the cloud and visible on the owner's phone.
- [ ] **P6-1** Backend set up (auth, database, hosting)
- [ ] **P6-2** Background sync queue (upload when online, retry on failure)
- [ ] **P6-3** Conflict rules (append-only money records; last-write-wins elsewhere)
- [ ] **P6-4** Owner remote login and mobile dashboard layout
- [ ] **P6-5** Automatic daily backup and a tested restore
- [ ] **P6-6** Sync status indicator (online / offline / pending count)
- [ ] **P6-7** Server-side role enforcement

**Exit criteria:** work offline, reconnect, and the owner's phone shows the same totals.

## Phase 7 — Low-end hardening and QA
**Goal:** prove it runs well on the old devices.
- [ ] **P7-1** Test on the oldest available laptop/phone and browser
- [ ] **P7-2** Performance pass (bundle size, startup time, list speed)
- [ ] **P7-3** Offline and power-cut tests (nothing lost)
- [ ] **P7-4** Rush-hour test (about 10 entries in 5 minutes)
- [ ] **P7-5** Usability test: a new person can do the basics in about 10 minutes without help
- [ ] **P7-6** Bug bash and basic accessibility checks
- [ ] **P7-7** Security review (PIN hashing, rate limits, role checks, input validation)

**Exit criteria:** meets the performance budget and passes all tests on the oldest device.

## Phase 8 — Demo build and pitch
**Goal:** show Kuya Orlie a working system, not a promise.
- [ ] **P8-1** Realistic seed/demo data (members in each status, a week of sales and attendance)
- [ ] **P8-2** Demo script: check in a member in 2 taps; an expired member blocked; owner dashboard on a phone
- [ ] **P8-3** Deploy the demo and install it on the demo device
- [ ] **P8-4** Pitch materials: one-page summary, screenshots, pricing options (decide your numbers first)
- [ ] **P8-5** Pitch to Kuya Orlie; record his feedback and answers to the TBD questions in `docs/REQUIREMENTS.md`

**Exit criteria:** pitch done; feedback turned into new tasks in this plan.

## Phase 9 — Pilot and handover (after the owner agrees)
**Goal:** run it for real alongside the notebook, then retire the notebook.
- [ ] **P9-1** Real setup: prices, members, products, users and PINs
- [ ] **P9-2** Install on the gym's device(s)
- [ ] **P9-3** Two-week parallel run with the notebook; compare daily totals
- [ ] **P9-4** Fix issues found during the pilot
- [ ] **P9-5** Train the owner, Kuya Dick, and the substitute
- [ ] **P9-6** Retire the notebook; agree the support arrangement
- [ ] **P9-7** Review and plan the next improvements from the Backlog

**Exit criteria:** the gym runs on the system; the owner is satisfied; the support plan is agreed.

---

## Backlog (not scheduled)
- SMS or Messenger reminders for expiring memberships
- Credit ("utang") for regular customers
- Member photo via webcam or phone camera
- Receipt printing (if ever needed)
- Inventory counts and low-stock alerts (the owner said they are not needed)

## Notes from the pitch and pilot
Add feedback and new requests here with the date, then convert them into tasks above.
