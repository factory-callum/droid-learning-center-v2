/**
 * @vitest-environment node
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/db/schema";

function createTestDb() {
  const sqlite = new Database(":memory:");
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });

  sqlite.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      is_admin INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE tracks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      requires_auth INTEGER NOT NULL DEFAULT 0,
      "order" INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'published')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE lessons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      track_id INTEGER NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
      description TEXT NOT NULL DEFAULT '',
      duration INTEGER NOT NULL DEFAULT 0,
      "order" INTEGER NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'published')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE lesson_quizzes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      question TEXT NOT NULL,
      options TEXT NOT NULL,
      correct_index INTEGER NOT NULL,
      explanation TEXT NOT NULL DEFAULT '',
      "order" INTEGER NOT NULL
    );

    CREATE TABLE progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, lesson_id)
    );
  `);

  return { db, sqlite };
}

let testDb: ReturnType<typeof createTestDb>["db"];
let testSqlite: Database.Database;

// Mock auth middleware
let mockAdminResult: {
  session: {
    user: { id: number; name: string; email: string; isAdmin: boolean };
    sessionId: string;
  };
  error: null;
} | {
  session: null;
  error: Response;
};

vi.mock("@/lib/auth-middleware", () => ({
  requireAdmin: vi.fn(async () => mockAdminResult),
}));

// Mock db
vi.mock("@/db", () => ({
  get db() {
    return testDb;
  },
}));

// Import after mocks
import { GET } from "../../admin/stats/route";

describe("GET /api/admin/stats", () => {
  beforeEach(() => {
    const created = createTestDb();
    testDb = created.db;
    testSqlite = created.sqlite;

    mockAdminResult = {
      session: {
        user: { id: 1, name: "Admin", email: "admin@factory.ai", isAdmin: true },
        sessionId: "test-session",
      },
      error: null,
    };
  });

  it("returns 401 for unauthenticated users", async () => {
    mockAdminResult = {
      session: null,
      error: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };

    const response = await GET();
    expect(response.status).toBe(401);
  });

  it("returns 403 for non-admin users", async () => {
    mockAdminResult = {
      session: null,
      error: Response.json({ error: "Forbidden" }, { status: 403 }),
    };

    const response = await GET();
    expect(response.status).toBe(403);
  });

  it("returns correct stats for empty database", async () => {
    const response = await GET();
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data.totalTracks).toBe(0);
    expect(data.totalLessons).toBe(0);
    expect(data.publishedLessons).toBe(0);
    expect(data.draftLessons).toBe(0);
  });

  it("returns correct stats with tracks and lessons", async () => {
    // Insert tracks
    testSqlite.exec(`
      INSERT INTO tracks (slug, title, description, "order", status) VALUES
        ('track-1', 'Track 1', 'Desc 1', 1, 'published'),
        ('track-2', 'Track 2', 'Desc 2', 2, 'published'),
        ('track-3', 'Track 3', 'Desc 3', 3, 'draft');
    `);

    // Insert lessons
    testSqlite.exec(`
      INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
        ('lesson-1', 'Lesson 1', 1, 1, 'published'),
        ('lesson-2', 'Lesson 2', 1, 2, 'published'),
        ('lesson-3', 'Lesson 3', 2, 1, 'published'),
        ('lesson-4', 'Lesson 4', 2, 2, 'draft'),
        ('lesson-5', 'Lesson 5', 3, 1, 'draft');
    `);

    const response = await GET();
    const data = await response.json();

    expect(data.totalTracks).toBe(3);
    expect(data.totalLessons).toBe(5);
    expect(data.publishedLessons).toBe(3);
    expect(data.draftLessons).toBe(2);
  });

  it("returns tracks with their lessons", async () => {
    testSqlite.exec(`
      INSERT INTO tracks (slug, title, description, "order", status) VALUES
        ('track-1', 'Track 1', 'Desc 1', 1, 'published');
    `);

    testSqlite.exec(`
      INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
        ('lesson-1', 'Lesson 1', 1, 1, 'published'),
        ('lesson-2', 'Lesson 2', 1, 2, 'draft');
    `);

    const response = await GET();
    const data = await response.json();

    expect(data.tracks).toBeDefined();
    expect(data.tracks).toHaveLength(1);
    expect(data.tracks[0].title).toBe("Track 1");
    expect(data.tracks[0].status).toBe("published");
    expect(data.tracks[0].lessons).toHaveLength(2);
    expect(data.tracks[0].lessons[0].title).toBe("Lesson 1");
    expect(data.tracks[0].lessons[0].status).toBe("published");
    expect(data.tracks[0].lessons[1].title).toBe("Lesson 2");
    expect(data.tracks[0].lessons[1].status).toBe("draft");
  });
});
