# Drizzle ORM + SQLite (better-sqlite3) Research Report

> **Date:** 2026-04-06
> **Context:** Next.js 16 App Router content management backend for a learning center app
> **Stack:** Drizzle ORM + better-sqlite3 + SQLite + Next.js API Routes

---

## 1. Package Versions (as of April 2026)

| Package | Version | Type |
|---------|---------|------|
| `drizzle-orm` | `^0.45.2` | dependency |
| `better-sqlite3` | `^12.8.0` | dependency |
| `drizzle-kit` | `^0.31.x` | devDependency |
| `@types/better-sqlite3` | `^7.6.x` | devDependency |

### Installation

```bash
npm install drizzle-orm better-sqlite3
npm install -D drizzle-kit @types/better-sqlite3
```

---

## 2. Project Setup

### 2.1 Recommended File Structure

```
📦 project root
 ├ 📂 src/
 │  ├ 📂 db/
 │  │  ├ 📜 index.ts          # DB connection singleton
 │  │  ├ 📜 schema.ts         # Schema barrel export
 │  │  └ 📂 schema/
 │  │     ├ 📜 lessons.ts     # Individual table schemas
 │  │     ├ 📜 modules.ts
 │  │     └ 📜 quizzes.ts
 │  └ 📂 app/
 │     └ 📂 api/              # Next.js Route Handlers
 ├ 📂 drizzle/                # Generated migrations (auto-managed by drizzle-kit)
 ├ 📜 drizzle.config.ts       # Drizzle Kit config
 ├ 📜 sqlite.db               # SQLite database file (gitignored)
 └ 📜 next.config.ts
```

### 2.2 `drizzle.config.ts`

```typescript
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  out: './drizzle',
  schema: './src/db/schema.ts',
  dialect: 'sqlite',
  dbCredentials: {
    url: './sqlite.db',
  },
});
```

### 2.3 Database Connection — `src/db/index.ts`

```typescript
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';

// Singleton pattern: reuse the same connection across hot-reloads in dev
const globalForDb = globalThis as unknown as {
  _db: ReturnType<typeof drizzle> | undefined;
  _sqlite: Database.Database | undefined;
};

function createDb() {
  const sqlite = new Database('./sqlite.db');

  // Enable WAL mode for better concurrent read performance
  sqlite.pragma('journal_mode = WAL');

  // Recommended pragmas for performance
  sqlite.pragma('busy_timeout = 5000');
  sqlite.pragma('synchronous = NORMAL');
  sqlite.pragma('cache_size = 20000');
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('temp_store = MEMORY');

  return { sqlite, db: drizzle(sqlite, { schema }) };
}

if (!globalForDb._db) {
  const { sqlite, db } = createDb();
  globalForDb._sqlite = sqlite;
  globalForDb._db = db;
}

export const db = globalForDb._db!;
export const sqlite = globalForDb._sqlite!;
```

### 2.4 `next.config.ts` — External Packages

`better-sqlite3` is a native Node.js addon (C++ compiled). It **must** be marked as an external package so Next.js doesn't try to bundle it with Webpack/Turbopack:

```typescript
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['better-sqlite3'],
};

export default nextConfig;
```

> **Note:** In Next.js 15+, the config key is `serverExternalPackages` (previously `serverComponentsExternalPackages` in older versions).

---

## 3. Schema Definition Patterns

### 3.1 Column Types (SQLite)

Drizzle provides the following SQLite column types from `drizzle-orm/sqlite-core`:

| Drizzle Helper | SQLite Type | TypeScript Type | Notes |
|---|---|---|---|
| `integer()` | `INTEGER` | `number` | Also used for boolean (`{ mode: 'boolean' }`) and timestamps (`{ mode: 'timestamp' }`) |
| `text()` | `TEXT` | `string` | Also supports `{ enum: [...] }` for type-safe enums |
| `real()` | `REAL` | `number` | Floating point |
| `blob()` | `BLOB` | `Buffer` | Binary data |

### 3.2 Table Definition Example

```typescript
// src/db/schema/lessons.ts
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const modules = sqliteTable('modules', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const lessons = sqliteTable('lessons', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  moduleId: integer('module_id')
    .notNull()
    .references(() => modules.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  content: text('content'), // MDX content as text
  difficulty: text('difficulty', { enum: ['beginner', 'intermediate', 'advanced'] })
    .notNull()
    .default('beginner'),
  estimatedMinutes: integer('estimated_minutes'),
  published: integer('published', { mode: 'boolean' }).notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const quizQuestions = sqliteTable('quiz_questions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  lessonId: integer('lesson_id')
    .notNull()
    .references(() => lessons.id, { onDelete: 'cascade' }),
  question: text('question').notNull(),
  options: text('options', { mode: 'json' }).$type<string[]>().notNull(),
  correctIndex: integer('correct_index').notNull(),
  explanation: text('explanation'),
  sortOrder: integer('sort_order').notNull().default(0),
});
```

### 3.3 Relations (for Relational Query API)

Relations are defined separately from tables and are used by Drizzle's relational query builder (`db.query.*`). They do NOT create foreign keys — those are defined in the table schema with `.references()`.

```typescript
// src/db/schema/relations.ts
import { relations } from 'drizzle-orm';
import { modules, lessons, quizQuestions } from './lessons';

export const modulesRelations = relations(modules, ({ many }) => ({
  lessons: many(lessons),
}));

export const lessonsRelations = relations(lessons, ({ one, many }) => ({
  module: one(modules, {
    fields: [lessons.moduleId],
    references: [modules.id],
  }),
  quizQuestions: many(quizQuestions),
}));

export const quizQuestionsRelations = relations(quizQuestions, ({ one }) => ({
  lesson: one(lessons, {
    fields: [quizQuestions.lessonId],
    references: [lessons.id],
  }),
}));
```

### 3.4 Schema Barrel Export

```typescript
// src/db/schema.ts
export * from './schema/lessons';
export * from './schema/relations';
```

### 3.5 Type Inference

Drizzle provides type inference helpers:

```typescript
import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import { lessons } from './schema';

// Type for a selected lesson row
export type Lesson = InferSelectModel<typeof lessons>;

// Type for inserting a new lesson
export type NewLesson = InferInsertModel<typeof lessons>;
```

---

## 4. Migrations with `drizzle-kit`

### 4.1 Key Commands

| Command | Purpose |
|---------|---------|
| `npx drizzle-kit generate` | Compare schema files to current migration state, generate new SQL migration files in `./drizzle/` |
| `npx drizzle-kit migrate` | Run pending migrations against the database |
| `npx drizzle-kit push` | Push schema changes directly to the database (no migration files — good for rapid prototyping) |
| `npx drizzle-kit studio` | Launch Drizzle Studio, a visual database browser (opens in browser) |
| `npx drizzle-kit check` | Check consistency of migration files |
| `npx drizzle-kit up` | Upgrade migration metadata if upgrading drizzle-kit versions |

### 4.2 Recommended `package.json` Scripts

```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio",
    "db:seed": "tsx src/db/seed.ts"
  }
}
```

### 4.3 Migration Workflow

**Development (fast iteration):**
```bash
# Edit schema files → push directly
npm run db:push
```

**Production/CI:**
```bash
# 1. Generate migration SQL files from schema diff
npm run db:generate

# 2. Review generated SQL in ./drizzle/
# 3. Commit migration files to version control
# 4. Run migrations on deploy
npm run db:migrate
```

### 4.4 Programmatic Migrations (for production startup)

```typescript
// src/db/migrate.ts
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

const sqlite = new Database('./sqlite.db');
const db = drizzle(sqlite);

migrate(db, { migrationsFolder: './drizzle' });

sqlite.close();
console.log('Migrations complete.');
```

This can be called at application startup or as a pre-start script.

### 4.5 Generated Migration File Example

Running `drizzle-kit generate` produces files like:

```
drizzle/
├── 0000_initial.sql
├── 0001_add_published_column.sql
└── meta/
    ├── 0000_snapshot.json
    └── _journal.json
```

Each `.sql` file contains the raw SQL statements. The `meta/` folder tracks migration state.

---

## 5. Querying Data

### 5.1 Select (SQL-like API)

```typescript
import { db } from '@/db';
import { lessons, modules } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';

// Select all published lessons
const publishedLessons = db
  .select()
  .from(lessons)
  .where(eq(lessons.published, true))
  .orderBy(desc(lessons.sortOrder))
  .all();

// Select with join
const lessonsWithModules = db
  .select({
    lessonTitle: lessons.title,
    moduleTitle: modules.title,
  })
  .from(lessons)
  .innerJoin(modules, eq(lessons.moduleId, modules.id))
  .all();
```

### 5.2 Relational Query API

```typescript
// Requires schema with relations passed to drizzle()
const result = await db.query.modules.findMany({
  with: {
    lessons: {
      where: eq(lessons.published, true),
      orderBy: [lessons.sortOrder],
      with: {
        quizQuestions: true,
      },
    },
  },
});
```

### 5.3 Insert / Update / Delete

```typescript
// Insert
db.insert(lessons)
  .values({
    moduleId: 1,
    slug: 'intro-to-react',
    title: 'Introduction to React',
    content: '# Hello World',
    published: true,
  })
  .run();

// Update
db.update(lessons)
  .set({ published: true, updatedAt: new Date() })
  .where(eq(lessons.id, 1))
  .run();

// Delete
db.delete(lessons)
  .where(eq(lessons.id, 1))
  .run();
```

### 5.4 Transactions

```typescript
db.transaction((tx) => {
  const module = tx.insert(modules).values({ slug: 'react', title: 'React' }).returning().get();
  tx.insert(lessons).values({
    moduleId: module.id,
    slug: 'jsx-basics',
    title: 'JSX Basics',
  }).run();
});
```

> **Note:** `better-sqlite3` is synchronous, so transactions are also synchronous. Drizzle wraps them appropriately. No need for `async/await` with the better-sqlite3 driver.

---

## 6. Connection Management in Next.js

### 6.1 The Singleton Pattern (Critical)

Next.js in development mode uses hot-module-replacement (HMR), which re-executes modules on every file save. Without a singleton, each HMR cycle creates a new database connection, potentially leaking file descriptors or causing lock contention.

**The `globalThis` pattern** (shown in §2.3 above) is the standard solution:
- Store the DB instance on `globalThis` to survive HMR
- In production, the module runs once, so the singleton has no overhead

### 6.2 WAL Mode (Write-Ahead Logging)

```typescript
sqlite.pragma('journal_mode = WAL');
```

WAL mode is **essential** for Next.js because:
- Allows concurrent reads while a write is in progress
- Next.js Server Components, Route Handlers, and middleware may fire parallel requests
- Without WAL, readers block writers and vice versa (the default `DELETE` journal mode)
- WAL creates `sqlite.db-wal` and `sqlite.db-shm` sidecar files

### 6.3 Serverless vs. Long-Running

| Environment | Recommendation |
|------------|----------------|
| **Self-hosted / VPS / Docker** | Use `better-sqlite3` directly with file-based SQLite. Ideal case. |
| **Vercel serverless** | ⚠️ SQLite file on disk is ephemeral. Use Turso (libSQL) or Cloudflare D1 instead. |
| **Vercel with persistent storage** | If using Vercel Blob or mounted volume, may work but not recommended. |
| **AWS Lambda** | Similar issue — ephemeral file system. Consider `/tmp` with EFS mount. |

**For self-hosted / Docker deployments (our case):** `better-sqlite3` + file-based SQLite is the best option. Zero network latency, synchronous queries, no external database server needed.

### 6.4 Busy Timeout

```typescript
sqlite.pragma('busy_timeout = 5000');
```

Sets how long SQLite waits when the database is locked before returning `SQLITE_BUSY`. 5 seconds is a sensible default for web apps with light concurrent writes.

---

## 7. Using in Next.js API Route Handlers

```typescript
// src/app/api/lessons/route.ts
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lessons } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET() {
  const allLessons = db
    .select()
    .from(lessons)
    .where(eq(lessons.published, true))
    .all();

  return NextResponse.json(allLessons);
}

export async function POST(request: Request) {
  const body = await request.json();

  const newLesson = db
    .insert(lessons)
    .values(body)
    .returning()
    .get();

  return NextResponse.json(newLesson, { status: 201 });
}
```

### Using in Server Components

```typescript
// src/app/lessons/page.tsx
import { db } from '@/db';
import { lessons } from '@/db/schema';

export default function LessonsPage() {
  // Direct DB access in Server Components — no API call needed
  const allLessons = db.select().from(lessons).all();

  return (
    <ul>
      {allLessons.map((lesson) => (
        <li key={lesson.id}>{lesson.title}</li>
      ))}
    </ul>
  );
}
```

---

## 8. Gotchas and Anti-Patterns

### 8.1 Native Module Issues

`better-sqlite3` compiles native C++ code during `npm install`. This can cause issues:
- **Docker:** Ensure the build environment matches the runtime. Use multi-stage builds or `npm rebuild`.
- **CI/CD:** May need `python3` and `make` installed for compilation.
- **Apple Silicon (M1/M2):** Generally works fine with recent versions.

**Fix:** Always include `better-sqlite3` in `serverExternalPackages` in `next.config.ts`.

### 8.2 Don't Use `better-sqlite3` in Client Components

`better-sqlite3` is a Node.js-only module. It cannot be imported in client components or middleware that runs on the Edge Runtime. Only use it in:
- Server Components
- Route Handlers (`app/api/`)
- Server Actions
- `getServerSideProps` (pages router)

### 8.3 SQLite Write Concurrency

SQLite supports only **one writer at a time**. Under heavy concurrent writes:
- Enable WAL mode (allows concurrent reads during writes)
- Set `busy_timeout` to avoid immediate `SQLITE_BUSY` errors
- Keep write transactions short
- For high write concurrency, consider PostgreSQL instead

### 8.4 Don't Create Multiple Database Instances

```typescript
// ❌ BAD — creates new connection on every import during HMR
const sqlite = new Database('./sqlite.db');
export const db = drizzle(sqlite);

// ✅ GOOD — use globalThis singleton (see §2.3)
```

### 8.5 File Path in Next.js

The SQLite file path is relative to the **project root** (where `next.config.ts` lives), not relative to the source file. Use an absolute path or `process.cwd()` if needed:

```typescript
import path from 'path';
const dbPath = path.join(process.cwd(), 'sqlite.db');
const sqlite = new Database(dbPath);
```

### 8.6 `.gitignore` the Database

```gitignore
# SQLite
sqlite.db
sqlite.db-wal
sqlite.db-shm
```

### 8.7 JSON Columns

SQLite stores JSON as text. Use Drizzle's `{ mode: 'json' }` with `.$type<T>()` for type safety:

```typescript
options: text('options', { mode: 'json' }).$type<string[]>().notNull(),
```

This serializes/deserializes JSON automatically. However, you can't query inside JSON columns with standard Drizzle operators — you'd need raw SQL with `json_extract()`.

### 8.8 Timestamps

SQLite has no native `DATE`/`TIMESTAMP` type. Use `integer` with `{ mode: 'timestamp' }` (Unix epoch seconds) or `{ mode: 'timestamp_ms' }` (Unix epoch milliseconds):

```typescript
createdAt: integer('created_at', { mode: 'timestamp' })
  .notNull()
  .default(sql`(unixepoch())`),
```

Drizzle automatically converts between `Date` objects and integers.

---

## 9. Drizzle Studio

Drizzle Kit includes a built-in database browser:

```bash
npx drizzle-kit studio
```

Opens a web UI at `https://local.drizzle.studio` for browsing and editing data visually. Very useful during development.

---

## 10. Key Documentation Links

| Resource | URL |
|----------|-----|
| Drizzle + SQLite Get Started | https://orm.drizzle.team/docs/get-started/sqlite-new |
| Drizzle SQLite Column Types | https://orm.drizzle.team/docs/column-types/sqlite |
| Drizzle better-sqlite3 Connection | https://orm.drizzle.team/docs/get-started-sqlite |
| Drizzle Kit (Migrations) Overview | https://orm.drizzle.team/docs/kit-overview |
| Drizzle Migrations Guide | https://orm.drizzle.team/docs/migrations |
| Drizzle Relations | https://orm.drizzle.team/docs/relations |
| Drizzle Relational Queries | https://orm.drizzle.team/docs/rqb |
| better-sqlite3 GitHub | https://github.com/WiseLibs/better-sqlite3 |
| better-sqlite3 npm | https://www.npmjs.com/package/better-sqlite3 |
| drizzle-orm npm | https://www.npmjs.com/package/drizzle-orm |
| drizzle-kit npm | https://www.npmjs.com/package/drizzle-kit |

---

## 11. Summary Recommendation

For the Droid Learning Center content management backend:

- **Use `drizzle-orm` + `better-sqlite3`** — zero-config, no external database server, excellent DX
- **Schema-first approach** — define tables in TypeScript, generate migrations with `drizzle-kit`
- **Singleton DB connection** with `globalThis` pattern to survive Next.js HMR
- **Enable WAL mode** and key pragmas for performance
- **Use `db:push` during development**, `db:generate` + `db:migrate` for production
- **Mark `better-sqlite3` as external** in `next.config.ts`
- **Ideal for** self-hosted, Docker, VPS deployments with moderate write traffic
