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
- Status: **Proposed — to be finalised in P0-2**
- Proposal: Lightweight front end (Svelte or Preact), IndexedDB for local data (e.g. Dexie), small backend (PocketBase or Supabase) for sync, login, and the owner's remote dashboard.
- Why: Small bundle sizes for old devices; low hosting cost.
- To decide: which framework you are most comfortable with, hosting choice, oldest supported browser.

## Open questions
See the TBD list in `docs/REQUIREMENTS.md`. Add new questions here with the date asked and who can answer.
