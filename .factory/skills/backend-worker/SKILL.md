---
name: backend-worker
description: Implements database schema, API routes, auth, migrations, and server-side logic
---

# Backend Worker

NOTE: Startup and cleanup are handled by `worker-base`. This skill defines the WORK PROCEDURE.

## When to Use This Skill

Features involving:
- Database schema design and migrations (Drizzle ORM + SQLite)
- API route handlers (Next.js Route Handlers)
- Authentication and session management
- Document parsing pipeline (mammoth, remark)
- Seed scripts and data migrations
- Server-side business logic

## Required Skills

None. Backend features are verified via automated tests and curl commands.

## Work Procedure

1. **Read context**: Read `.factory/library/architecture.md`, `.factory/library/environment.md`, and the feature description thoroughly. Understand preconditions and dependencies.

2. **Write failing tests first (TDD)**:
   - Create test file in the appropriate `__tests__/` directory.
   - Write tests covering all `expectedBehavior` items from the feature.
   - For API routes: test request/response, status codes, error cases.
   - For schema: test constraints, relations, CRUD operations.
   - For parsing: test each file type with known input/expected output.
   - Run tests — confirm they FAIL (red phase).

3. **Implement**:
   - Schema changes: add/modify files in `src/db/schema/`, update barrel export.
   - API routes: create handlers in `src/app/api/`.
   - Business logic: create/update files in `src/lib/`.
   - Follow existing conventions (see AGENTS.md).

4. **Make tests pass (green phase)**:
   - Run `npx vitest run` — all new tests pass, no existing tests broken.
   - If existing tests break, fix them (they may need updates for the new data layer).

5. **Run validators**:
   - `npx tsc --noEmit` — no type errors.
   - `npx next lint` — no lint errors.
   - `npx vitest run` — all tests pass.

6. **Manual verification**:
   - For API routes: use curl to hit the endpoint and verify response.
   - For schema: verify migrations apply cleanly.
   - For seed: verify seed script runs idempotently.
   - Start the dev server (`npx next dev --port 3100`) and verify basic functionality.
   - Stop the dev server after verification.

7. **Update shared state**:
   - If you discover new environment requirements, update `.factory/library/environment.md`.
   - If you discover architectural patterns worth documenting, update `.factory/library/architecture.md`.

## Example Handoff

```json
{
  "salientSummary": "Implemented SQLite schema with users, sessions, tracks, lessons, progress tables using Drizzle ORM. Created seed script migrating all 27 lessons from hardcoded tracks.ts into the database. Ran `npx vitest run` (12 new tests passing), `npx tsc --noEmit` clean, verified seed with `npx tsx src/db/seed.ts` producing 5 tracks and 27 lessons.",
  "whatWasImplemented": "Database schema (src/db/schema/*.ts) with 6 tables: users, sessions, tracks, lessons, lesson_quizzes, progress. Drizzle config and connection singleton. Seed script parsing all 27 MDX files into structured JSON and inserting into DB. Migration files generated.",
  "whatWasLeftUndone": "",
  "verification": {
    "commandsRun": [
      { "command": "npx vitest run", "exitCode": 0, "observation": "378 tests passed (12 new)" },
      { "command": "npx tsc --noEmit", "exitCode": 0, "observation": "No type errors" },
      { "command": "npx next lint", "exitCode": 0, "observation": "No lint warnings" },
      { "command": "npx tsx src/db/seed.ts", "exitCode": 0, "observation": "Seeded 5 tracks, 27 lessons, 54 quizzes, 1 admin user" },
      { "command": "curl -s http://localhost:3100/api/tracks | head -c 200", "exitCode": 0, "observation": "Returns JSON array with 5 tracks, correct titles and slugs" }
    ],
    "interactiveChecks": []
  },
  "tests": {
    "added": [
      { "file": "src/db/__tests__/schema.test.ts", "cases": [
        { "name": "creates user with default isAdmin=false", "verifies": "User table defaults" },
        { "name": "enforces unique email constraint", "verifies": "Data integrity" },
        { "name": "cascades lesson delete to progress", "verifies": "FK constraints" }
      ]},
      { "file": "src/db/__tests__/seed.test.ts", "cases": [
        { "name": "seeds all 27 lessons across 5 tracks", "verifies": "Seed completeness" },
        { "name": "seed is idempotent", "verifies": "Safe re-runs" }
      ]}
    ]
  },
  "discoveredIssues": []
}
```

## When to Return to Orchestrator

- Database file is corrupted or inaccessible
- Schema conflicts with existing data that can't be resolved by migration
- Native module (better-sqlite3) fails to build/install
- Feature depends on frontend changes not yet implemented
- Existing test suite has failures unrelated to current feature
