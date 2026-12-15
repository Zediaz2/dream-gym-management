# AGENTS.md — Rules for AI coding agents (Dream Gym)

This file is read by AI agents working in this repo (Claude Code, Cursor, Copilot, Windsurf, Codex, etc.).
**Follow it on every task, every session, without being reminded.**

## Project in one paragraph
Dream Gym Management System: a lightweight, offline-first web app (PWA) for a small local gym in the Philippines.
It tracks member check-ins, monthly memberships, walk-in entrance fees, supplement/drink sales, Cash/GCash payments,
shift cash counts, expenses, and owner reports. It must run smoothly on **old, low-end laptops and phones**.

## 1. Before you do ANY work (mandatory)
1. Read `docs/IMPLEMENTATION_PLAN.md` — find the **current phase** and the **next unchecked task**.
2. Read `docs/REQUIREMENTS.md` — the confirmed facts and the TBD items. Never guess a TBD value; make it a setting.
3. Read the **latest 5 entries** of `docs/CHANGELOG.md` to know what changed recently.
4. Read `docs/DECISIONS.md` if your task touches architecture, data, security, or tooling.
5. Start your reply with one line: `Plan check: Phase X, working on <task ID> <task name>.`

## 2. Staying on plan
- Work on tasks in order, inside the current phase. Do not jump ahead to later phases unless the user says so.
- If the user asks for something that is **not in the plan**, do it only if they confirm, then add it to the plan
  (right phase, new task ID) or to the Backlog, and note it in the changelog.
- If a task turns out bigger than expected, split it into sub-tasks in the plan (e.g. `P2-4a`, `P2-4b`) instead of silently doing more.
- **Out of scope for now** (do not build): inventory/stock counting, receipt printing, payment-gateway/GCash API integration,
  barcode scanners, face/biometric check-in. These are in the Backlog only.

## 3. After EVERY change (mandatory — this is the documentation rule)
Before you say a task is done, update the docs **in the same change**:
1. **`docs/IMPLEMENTATION_PLAN.md`**
   - Tick the task checkbox only when it meets the Definition of Done (section 4). Use `[~]` for in progress, `[!]` for blocked.
   - Update the progress table at the top (counts + status of the phase) and the "Last updated" line.
2. **`docs/CHANGELOG.md`** — add a new entry at the TOP using the template in that file:
   date, phase, task IDs, what changed, files touched, how it was tested, follow-ups/known issues.
3. **`docs/DECISIONS.md`** — add an entry if you made or changed a technical/product decision (stack, data shape, rule, trade-off).
4. **`docs/REQUIREMENTS.md`** — update if you learned a new fact about the gym (e.g. a TBD got answered).
5. End your reply with a short **Plan status** block:
   `Plan status: Phase X — N/M tasks done. Next: <task ID> <name>.`

If you changed code but did not update the docs, the task is **not done**.

## 4. Definition of Done (for ticking a task)
- Works as described in the task, including the empty state and error state.
- Tested: at least the main flow, plus unit tests for money/date/status logic.
- Works **offline** (if it reads or writes data) and with no console errors.
- Fits the performance budget (section 5) and is usable on a small, low-resolution screen with touch.
- Docs updated per section 3.

## 5. Non-negotiable design constraints
**Low-end devices**
- Target: old laptop (about 2–4 GB RAM, slow CPU), cheap Android phone, older Chrome/Edge. Confirm the oldest browser in `docs/DECISIONS.md`.
- Performance budget: initial JS+CSS download **under ~300 KB gzipped**; no heavy animations; no big images; no large dependencies
  when a few lines of code will do. Adding a dependency requires a line in `docs/DECISIONS.md` explaining why.
- Lists (members, transactions) must stay fast with hundreds to thousands of rows (paginate or virtualise; index the DB).

**Offline-first and power cuts**
- Every write is saved locally immediately (before any network call). A power cut or lost connection must never lose a transaction.
- Sync is a background queue. Money records are **append-only**; corrections are new records that reference the old one.

**Money and data integrity**
- Store money as **integer centavos** (never floating point). Display as `₱40.00` / `₱40`.
- **No hard deletes** of members, entrances, sales, payments, expenses, or shifts. Use void/inactive flags with a reason.
- Sensitive actions (void, price change, edit, role change, login failure) go to the **audit log** with user, time, and reason.
- Dates/times are stored in UTC and shown in `Asia/Manila`.

**Roles** (enforce in the UI *and* on the server): Owner, Staff, Relief. See `docs/REQUIREMENTS.md` for the permission table.
Staff and Relief must **never** see profit or change prices/rates.

**UI/UX**
- Big touch targets, high contrast, one or two taps for the common actions (check-in, sell, pay).
- Simple English with Filipino labels where helpful. All UI text lives in one strings file so it can be changed easily.
- The counter screen is for speed: no extra confirmation dialogs for normal actions; use undo/void instead.

**Security**
- No secrets in the repo. Use environment variables and document them in `docs/DECISIONS.md` / README.
- Hash PINs. Rate-limit login attempts. Validate all input on the server.

## 6. Code and git conventions
- Keep code small, readable, and typed where the stack allows. Business rules (member status, expiry, cash variance, totals) go in
  pure functions with unit tests.
- Commit messages: `P2-4: record check-in with timestamp` (task ID first). One task per commit where possible.
- Do not rewrite or reformat unrelated files.

## 7. When unsure
Ask the user one short, specific question rather than guessing. For gym facts that are TBD, add the question to
`docs/DECISIONS.md` under **Open questions** and build it as a configurable setting.
