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

## Open questions
See the TBD list in `docs/REQUIREMENTS.md`. Add new questions here with the date asked and who can answer.
