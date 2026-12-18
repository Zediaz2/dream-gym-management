# Decisions and Open Questions

Add a new entry for each decision. Never delete old ones; mark them **Superseded** and link to the new one.

## Template
```
### D-XXX: Title
- Date:
- Status: Proposed | Accepted | Superseded by D-YYY
- Context:
- Decision:
- Consequences / trade-offs:
```

## Decisions

### D-001: Web app (PWA), offline-first
- Date: 2026-12-15
- Status: Accepted
- Context: Gym may use old laptops/phones, unreliable power/internet; owner wants phone access.
- Decision: Build an installable web app that stores data locally first and syncs in the background.
- Consequences: No app store, one codebase for all devices; sync logic adds complexity (handled in Phase 6).

### D-002: Money stored as integer centavos
- Date: 2026-12-15
- Status: Accepted
- Decision: All amounts are integers in centavos. Formatting happens only at display time.

### D-003: No hard deletes; append-only money records
- Date: 2026-12-15
- Status: Accepted
- Decision: Voids/corrections create new linked records plus an audit log entry.

### D-004: PIN login with roles (Owner, Staff, Relief)
- Date: 2026-12-15
- Status: Accepted
- Decision: Fast PIN login suits a shared counter device. Relief PINs are temporary and owner-controlled.

### D-005: Tech stack
- Date: 2026-12-15
- Status: Accepted
- Context: Need a tiny, fast, offline-first PWA that runs smoothly on old laptops (2–4 GB RAM) and cheap Android phones, staying under the ~300 KB gzipped initial bundle budget.
- Decision:
  - **Frontend:** Preact + TypeScript + Vite
  - **Local storage:** IndexedDB (added in P1-2, e.g. `idb` or `dexie`)
  - **Testing:** Vitest
  - **Lint/Format:** ESLint + Prettier (or TypeScript `tsc --noEmit`)
  - **Backend (Phase 6):** PocketBase or Supabase (to be finalised in P6-1)
- Consequences / trade-offs: Preact + Vite produces a very small initial bundle (~5–15 KB gzipped for the runtime) with familiar JSX/hooks ergonomics and strong TypeScript support.

### D-006: Oldest supported browser and device target
- Date: 2026-12-15
- Status: Accepted
- Context: The gym uses older, low-end laptops and phones, and we need a clear baseline for Vite build targets, CSS, and Service Worker / IndexedDB features.
- Decision: Support **Chrome / Edge 90+** (Android 8+ and Windows 10+) on devices with ~2–4 GB RAM. Configure Vite `build.target` to `chrome90` / `edge90`.
- Consequences / trade-offs: Modern Web Crypto (`crypto.subtle` for PIN hashing), IndexedDB, and Service Workers work natively without heavy polyfills, keeping the bundle small. Devices older than Chrome 90 are out of scope unless discovered during the pilot.

### D-007: Native typed IndexedDB wrapper (no Dexie runtime dependency)
- Date: 2026-12-16
- Status: Accepted
- Context: We need fast offline IndexedDB persistence while keeping the initial JS+CSS bundle well below the 300 KB gzipped budget for low-end devices.
- Decision: Implement a small, typed IndexedDB wrapper (`src/db/idb.ts`) and repository functions (`src/db/repositories.ts`) using browser-native IndexedDB, and use `fake-indexeddb` as a devDependency only for Vitest unit tests.
- Consequences / trade-offs: Zero runtime dependency overhead for storage (~1 KB vs ~20+ KB for Dexie), while keeping stores and indexes explicit and easy to test.

### D-008: Calendar-month membership renewal rules
- Date: 2026-12-18
- Status: Accepted
- Context: Monthly memberships need predictable expiry dates, including month-end edge cases (e.g., renewing on the 31st) and renewing before vs after expiry.
- Decision:
  - Adding 1 calendar month clamps to the last day of the target month (`2026-01-31` → `2026-02-28`, `2024-01-31` → `2024-02-29`, `2026-03-31` → `2026-04-30`).
  - Renewing an Active or Expiring member (`expiryDate >= today`) extends 1 calendar month from `expiryDate`; renewing an Expired member (`expiryDate < today`) starts 1 calendar month from `today`.
- Consequences / trade-offs: Active members don't lose remaining days when renewing early, and expired members get a full month from the day they pay. Can be adjusted later if Kuya Orlie wants a different rule.

## Open questions
See the TBD list in `docs/REQUIREMENTS.md`. Add new questions here with the date asked and who can answer.
