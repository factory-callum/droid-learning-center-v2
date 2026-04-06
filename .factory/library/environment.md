# Environment

Environment variables, external dependencies, and setup notes.

**What belongs here:** Required env vars, external API keys/services, dependency quirks, platform-specific notes.
**What does NOT belong here:** Service ports/commands (use `.factory/services.yaml`).

---

## Dependencies

### Core (existing)
- Next.js 16, React 19, Tailwind CSS 4
- MDX processing: @mdx-js/loader, @mdx-js/react, remark-gfm, rehype-pretty-code, rehype-slug, shiki
- Testing: Vitest 4, React Testing Library, jsdom

### New (to be added)
- `drizzle-orm` + `better-sqlite3` — ORM and SQLite driver
- `drizzle-kit` — migration tooling (devDependency)
- `@types/better-sqlite3` — type definitions (devDependency)
- `mammoth` — .docx to markdown/HTML conversion
- `tsx` — TypeScript execution for seed scripts (devDependency)

## Next.js Configuration

- `next.config.ts` must include `serverExternalPackages: ['better-sqlite3']` to prevent bundling of native module
- Dev server runs on port 3100

## Database

- SQLite file at `data/learning-center.db`
- `data/` directory is gitignored
- Connection uses singleton pattern via `globalThis` for HMR safety
- WAL mode enabled for concurrent read performance

## Known Quirks

- `vitest.setup.ts` includes a custom localStorage mock for Node 25 compatibility
- The project uses `passWithNoTests: true` in vitest config
- CSS is disabled in tests (`css: false`)
- `npx next lint` is not reliable in this Next.js 16 mission environment; use `npx eslint src/` for lint validation
- `lsof` is not installed in this environment; prefer `fuser -k 3100/tcp` when a port-based stop command is needed
