# User Testing

Testing surface, required testing skills/tools, resource cost classification per surface.

---

## Validation Surface

### Web Browser (Primary Surface)
- **Tool**: `agent-browser`
- **URL**: http://localhost:3100
- **Server**: Next.js dev server (`npx next dev --port 3100`)
- **Auth flows**: Login via email at `/login`, SSO button, admin login for `/admin` routes
- **Admin access**: Seeded admin user (email TBD during implementation — likely `admin@factory.ai`)
- **File upload testing**: Requires test fixture files (.md, .docx, .txt) in a known location

### Test Fixture Requirements
- Sample `.md` file with headings, quiz blocks, callouts, code blocks
- Sample `.docx` file with Word heading styles and quiz content
- Sample `.txt` file with convention-based formatting
- These should be created in `test-fixtures/` directory during the upload/parsing milestone

## Validation Concurrency

### agent-browser
- **Machine**: 4 CPUs, 15GB RAM
- **Baseline usage**: ~1.8GB used, ~13GB available
- **Next.js dev server**: ~820MB RSS
- **Per agent-browser instance**: ~300MB (daemon ~127MB shared + ~140MB Chromium)
- **Headroom**: 13GB - 0.82GB (dev server) = ~12.2GB available for validators
- **Budget (70% of headroom)**: ~8.5GB
- **Max concurrent validators**: 5 (5 × 300MB = 1.5GB, well within budget)
- **Rationale**: App is lightweight, Chromium instances are small. 5 is the cap.

## Flow Validator Guidance: agent-browser

- Use only assigned assertion IDs and keep test actions scoped to those assertions.
- Use the shared app URL `http://localhost:3100` and do not start/stop services from flow validators.
- Keep each validator in its own browser session/workspace to avoid auth-state collisions.
- Prefer unique non-admin emails per validator when creating accounts via email login.
- Do not mutate global app configuration or database schema from flow validators.
- Save screenshots/evidence only under the assigned mission evidence directory.

## Observed Frictions: content-progress-migration (round 1)

- `agent-browser` request capture may miss SPA navigations; use URL transitions/screenshots and (when available) performance entries as supplementary evidence.
- In API-backed auth/progress milestones, `dlc-auth` and `dlc-progress` localStorage keys may be absent; validate persistence via network/API behavior and visible UI state.
- Assertions requiring intentional backend failure injection (e.g., content API degradation) may need a dedicated controlled setup step outside isolated flow validators.

## Observed Frictions: content-progress-migration (round 2)

- In this build, content routes did not expose browser-visible `/api/tracks` or `/api/lessons` calls during navigation, so browser-only route-abort hooks could not force app-level content API failure behavior.
- `agent-browser` network logs may omit HTTP status codes; corroborate request evidence with explicit UI-state transitions and screenshots.

## Observed Frictions: document-upload-parsing (round 1)

- `agent-browser` request logs may not include HTTP status codes (and sometimes miss `/api/admin/upload` entries). For upload assertions, capture status via in-page `fetch` instrumentation and/or `performance.getEntriesByType('resource')`.
- The upload control may use a hidden `input[type=file]` that does not appear in snapshots; target the underlying file input selector directly when driving uploads.


## Observed Frictions: admin-publishing (round 1)

- `agent-browser` request logs may omit status codes for some UI-triggered admin actions; corroborate with in-page `fetch` checks for explicit status where assertion evidence requires status verification.
- For end-to-end lifecycle checks that require rendered quiz/code/callout components after publish, supplement UI evidence with direct lesson API payload inspection to confirm structured block presence when components are missing.
