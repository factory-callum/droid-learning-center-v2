---
name: frontend-worker
description: Implements UI components, pages, client-side logic, and frontend integration with APIs
---

# Frontend Worker

NOTE: Startup and cleanup are handled by `worker-base`. This skill defines the WORK PROCEDURE.

## When to Use This Skill

Features involving:
- React component creation or modification
- Next.js page/layout changes
- Frontend integration with API routes (fetching data, forms)
- Client-side state management (auth context, progress store)
- UI/UX for admin dashboard, upload interface, content preview
- Migrating frontend from hardcoded data to API-backed data

## Required Skills

- `agent-browser` — for verifying UI changes in the browser. Invoke after implementation to take screenshots and verify rendering.

## Work Procedure

1. **Read context**: Read `.factory/library/architecture.md`, `.factory/library/environment.md`, and the feature description. Understand what API routes exist and what data they return.

2. **Write failing tests first (TDD)**:
   - Create test file in the appropriate `__tests__/` directory.
   - Write component/page tests covering all `expectedBehavior` items.
   - Mock API calls, `next/navigation`, and auth context as needed.
   - Run tests — confirm they FAIL (red phase).

3. **Implement**:
   - Components in `src/components/`.
   - Pages/layouts in `src/app/`.
   - Client-side logic in `src/lib/`.
   - Use existing design system (CSS custom properties, Tailwind classes).
   - Follow patterns from existing components (see how Quiz, CompletionToggle, Header work).

4. **Make tests pass (green phase)**:
   - Run `npx vitest run` — all new tests pass, no existing tests broken.
   - If existing tests break due to API migration, update them accordingly.

5. **Run validators**:
   - `npx tsc --noEmit` — no type errors.
   - `npx next lint` — no lint errors.
   - `npx vitest run` — all tests pass.

6. **Manual verification with agent-browser**:
   - Start the dev server: `npx next dev --port 3100` (background).
   - Wait for server to be ready (healthcheck).
   - Use `agent-browser` to navigate to affected pages.
   - Take screenshots to verify:
     - Layout and styling correct
     - Interactive elements work (clicks, form submissions)
     - Data displays correctly from API
     - Error states render properly
     - Mobile responsive behavior if applicable
   - Each verification = one `interactiveChecks` entry in handoff.
   - Stop the dev server after verification.

7. **Update shared state**:
   - If you discover new patterns or gotchas, update `.factory/library/architecture.md`.

## Example Handoff

```json
{
  "salientSummary": "Migrated tracks listing page and track cards from hardcoded data to API-backed. Updated TrackCard to fetch from /api/tracks, added loading states, error handling. Ran `npx vitest run` (14 tests updated, 3 new), verified with agent-browser showing all 5 tracks rendering correctly with progress bars.",
  "whatWasImplemented": "Updated src/app/tracks/page.tsx to fetch from /api/tracks. Updated TrackCard component to accept API response shape. Added loading skeleton and error boundary. Updated 14 existing tests to mock API calls instead of hardcoded imports.",
  "whatWasLeftUndone": "",
  "verification": {
    "commandsRun": [
      { "command": "npx vitest run", "exitCode": 0, "observation": "369 tests passed (3 new, 14 updated)" },
      { "command": "npx tsc --noEmit", "exitCode": 0, "observation": "No type errors" },
      { "command": "npx next lint", "exitCode": 0, "observation": "Clean" }
    ],
    "interactiveChecks": [
      { "action": "Navigate to http://localhost:3100/tracks", "observed": "5 track cards rendered with correct titles, lesson counts, and progress bars. Lock icons on tracks 3-5 for unauthenticated user." },
      { "action": "Click Track 1 card", "observed": "Navigated to /tracks/first-session/installing-droid. Lesson content rendered." },
      { "action": "Navigate to /tracks while logged in", "observed": "No lock icons. Progress bars showing 0% for all tracks." }
    ]
  },
  "tests": {
    "added": [
      { "file": "src/app/__tests__/tracks.test.tsx", "cases": [
        { "name": "shows loading skeleton while fetching", "verifies": "Loading state" },
        { "name": "shows error message on API failure", "verifies": "Error handling" },
        { "name": "renders all tracks from API response", "verifies": "Data integration" }
      ]}
    ]
  },
  "discoveredIssues": []
}
```

## When to Return to Orchestrator

- Required API endpoint does not exist yet or returns unexpected data
- Design system tokens are missing for new UI elements
- Existing component behavior conflicts with new requirements
- Feature depends on database changes not yet implemented
- Test mocking approach doesn't work for new API patterns
