# Architecture

How the Droid Learning Center system works after the CMS transformation.

## System Overview

The application is a Next.js 16 App Router project that serves a learning center with tracks, lessons, quizzes, and badges. It is being transformed from a fully static/client-side app to a dynamic CMS-backed platform.

## Components

### Database Layer (SQLite + Drizzle ORM)
- **Database file**: `data/learning-center.db` (gitignored)
- **ORM**: Drizzle ORM with better-sqlite3 driver
- **Connection**: Singleton pattern via `globalThis` to survive HMR in dev
- **Pragmas**: WAL mode, foreign keys ON, busy timeout 5000ms
- **Schema location**: `src/db/schema.ts` (barrel export) + `src/db/schema/*.ts` (per-table)
- **Migrations**: `drizzle/` directory, managed by drizzle-kit

### Database Schema (key tables)
- **users**: id, name, email (unique), passwordHash (nullable for SSO), isAdmin (boolean, default false), createdAt
- **sessions**: id (token), userId (FK), expiresAt
- **tracks**: id, slug (unique), title, description, requiresAuth (boolean), order (integer), status ('draft' | 'published'), createdAt, updatedAt
- **lessons**: id, slug, title, trackId (FK to tracks), description, duration, order (integer), content (text — the parsed lesson body as structured JSON or HTML), status ('draft' | 'published'), createdAt, updatedAt
- **lesson_quizzes**: id, lessonId (FK), question, options (JSON array), correctIndex, explanation, order
- **progress**: id, userId (FK), lessonId (FK), completedAt (unique constraint on userId+lessonId)

### API Layer (Next.js Route Handlers)
All API routes under `src/app/api/`:

**Public routes:**
- `GET /api/tracks` — list published tracks with lesson counts
- `GET /api/tracks/[slug]` — get track with its published lessons
- `GET /api/lessons/[trackSlug]/[lessonSlug]` — get lesson with content and quizzes
- `POST /api/auth/login` — email login, creates session, sets httpOnly cookie
- `POST /api/auth/sso` — SSO login (demo user)
- `POST /api/auth/logout` — destroy session
- `GET /api/auth/me` — get current user from session

**Authenticated routes:**
- `GET /api/progress` — get user's completed lessons
- `POST /api/progress` — mark lesson complete
- `DELETE /api/progress/[lessonId]` — mark lesson incomplete
- `GET /api/badges` — get computed badge states

**Admin routes (require isAdmin):**
- `POST /api/admin/upload` — file upload and parsing
- `GET/POST/PUT/DELETE /api/admin/tracks` — track CRUD
- `GET/POST/PUT/DELETE /api/admin/lessons` — lesson CRUD
- `POST /api/admin/tracks/[id]/publish` — publish track
- `POST /api/admin/tracks/[id]/unpublish` — unpublish track
- `POST /api/admin/lessons/[id]/publish` — publish lesson
- `POST /api/admin/lessons/[id]/unpublish` — unpublish lesson

### Frontend Layer
- **Pages**: Server components that fetch data from API or directly from DB (since Next.js runs server-side)
- **Client components**: Interactive elements (Quiz, CompletionToggle, Sidebar, Header, forms)
- **Auth context**: Migrated from localStorage to API-backed sessions. `AuthProvider` now calls `/api/auth/me` on mount.
- **Progress store**: Migrated from localStorage to API-backed. Uses React Query or SWR for caching, or custom `useSyncExternalStore` with API fetch.
- **Badge computation**: Server-side in API, or derived client-side from progress API response

### Content Rendering Pipeline
1. Lesson content stored in DB as structured data (sections, quizzes, callouts, code blocks)
2. API returns structured JSON
3. Frontend renders using existing components (Quiz, CalloutBox, CodeBlock, ExpandableExample)
4. No more MDX dynamic imports — content is data-driven

### Document Parsing Pipeline
1. Admin uploads .docx/.txt/.md via `/api/admin/upload`
2. Parser chain: mammoth (docx→markdown), remark (markdown→AST), custom extractors (quizzes, callouts, code blocks)
3. Returns structured JSON preview
4. Admin edits in preview UI
5. Saves as draft lesson in DB

### Admin UI
- `/admin` — dashboard with content overview
- `/admin/tracks` — track management
- `/admin/lessons` — lesson management
- `/admin/upload` — file upload interface
- `/admin/format-guide` — document formatting instructions
- Protected by admin role check (middleware or layout-level)

## Data Flows

### Content Reading Flow
```
User visits /tracks/[track]/[lesson]
  → Server component fetches track + lesson from DB
  → Returns structured content JSON
  → Client renders with Quiz, CalloutBox, CodeBlock components
```

### Progress Flow
```
User clicks "Mark as Complete"
  → POST /api/progress { lessonId }
  → DB insert into progress table
  → UI updates optimistically
  → Badge state recomputed (count completed vs total published lessons per track)
```

### Publishing Flow
```
Admin publishes lesson
  → POST /api/admin/lessons/[id]/publish
  → Lesson becomes visible in public API responses
  → Track lesson count increases
  → All users' badge computations reflect new total
  → Previously earned badges may revert if track now has more lessons
```

## Key Invariants

1. **Badge computation**: A track badge is earned IFF all published lessons in that track are in the user's progress. Droid Whisperer is earned IFF all track badges are earned.
2. **Draft visibility**: Draft content is NEVER visible to non-admin users — not in sidebar, not in track counts, not in direct URL access.
3. **Progress integrity**: Progress entries reference lesson IDs. If a lesson is deleted, its progress entries are cascade-deleted or orphan-cleaned.
4. **Content fidelity**: After seed migration, the 27 original lessons must produce identical rendering output to the current hardcoded MDX content.
5. **Session security**: Session tokens are httpOnly cookies. No session data in localStorage for auth (progress may have localStorage cache for optimistic UI).
