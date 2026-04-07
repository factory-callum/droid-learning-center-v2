/**
 * @vitest-environment node
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/db/schema";
import { NextRequest } from "next/server";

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

vi.mock("@/db", () => ({
  get db() {
    return testDb;
  },
}));

let mockAdminResult: {
  session: { user: { id: number; name: string; email: string; isAdmin: boolean }; sessionId: string };
  error: null;
} | {
  session: null;
  error: Response;
};

vi.mock("@/lib/auth-middleware", () => ({
  requireAdmin: vi.fn(async () => mockAdminResult),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
    set: vi.fn(),
    delete: vi.fn(),
  })),
}));

import { POST as publishLesson } from "../lessons/[id]/publish/route";
import { POST as unpublishLesson } from "../lessons/[id]/unpublish/route";
import { POST as publishTrack } from "../tracks/[id]/publish/route";
import { POST as unpublishTrack } from "../tracks/[id]/unpublish/route";

function createRequest(url: string): NextRequest {
  return new NextRequest(`http://localhost:3100${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
}

describe("Publish/Unpublish API", () => {
  beforeEach(() => {
    const result = createTestDb();
    testDb = result.db;
    testSqlite = result.sqlite;

    mockAdminResult = {
      session: {
        user: { id: 1, name: "Admin", email: "admin@factory.ai", isAdmin: true },
        sessionId: "test-session",
      },
      error: null,
    };

    testSqlite.exec(`
      INSERT INTO users (name, email, is_admin) VALUES ('Admin', 'admin@factory.ai', 1);
      INSERT INTO tracks (slug, title, description, "order", status) VALUES
        ('track-1', 'Track 1', 'Desc 1', 1, 'published');
    `);
  });

  afterEach(() => {
    testSqlite.close();
  });

  // -------------------------------------------------------------------------
  // Lesson publish
  // -------------------------------------------------------------------------
  describe("POST /api/admin/lessons/[id]/publish", () => {
    it("publishes a draft lesson", async () => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
          ('draft-lesson', 'Draft Lesson', 1, 1, 'draft');
      `);

      const req = createRequest("/api/admin/lessons/1/publish");
      const res = await publishLesson(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe("published");
      expect(data.title).toBe("Draft Lesson");

      // Verify in DB
      const row = testSqlite.prepare("SELECT status FROM lessons WHERE id = 1").get() as { status: string };
      expect(row.status).toBe("published");
    });

    it("returns success when lesson is already published", async () => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
          ('published-lesson', 'Published Lesson', 1, 1, 'published');
      `);

      const req = createRequest("/api/admin/lessons/1/publish");
      const res = await publishLesson(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe("published");
      expect(data.message).toBe("Lesson is already published.");
    });

    it("returns 404 for non-existent lesson", async () => {
      const req = createRequest("/api/admin/lessons/999/publish");
      const res = await publishLesson(req, { params: Promise.resolve({ id: "999" }) });
      expect(res.status).toBe(404);
    });

    it("returns 400 for invalid ID", async () => {
      const req = createRequest("/api/admin/lessons/abc/publish");
      const res = await publishLesson(req, { params: Promise.resolve({ id: "abc" }) });
      expect(res.status).toBe(400);
    });

    it("returns 401 for unauthenticated users", async () => {
      mockAdminResult = {
        session: null,
        error: Response.json({ error: "Unauthorized" }, { status: 401 }),
      };
      const req = createRequest("/api/admin/lessons/1/publish");
      const res = await publishLesson(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(401);
    });

    it("returns 403 for non-admin users", async () => {
      mockAdminResult = {
        session: null,
        error: Response.json({ error: "Forbidden" }, { status: 403 }),
      };
      const req = createRequest("/api/admin/lessons/1/publish");
      const res = await publishLesson(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(403);
    });
  });

  // -------------------------------------------------------------------------
  // Lesson unpublish
  // -------------------------------------------------------------------------
  describe("POST /api/admin/lessons/[id]/unpublish", () => {
    it("unpublishes a published lesson", async () => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
          ('published-lesson', 'Published Lesson', 1, 1, 'published');
      `);

      const req = createRequest("/api/admin/lessons/1/unpublish");
      const res = await unpublishLesson(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe("draft");

      // Verify in DB
      const row = testSqlite.prepare("SELECT status FROM lessons WHERE id = 1").get() as { status: string };
      expect(row.status).toBe("draft");
    });

    it("returns success when lesson is already draft", async () => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
          ('draft-lesson', 'Draft Lesson', 1, 1, 'draft');
      `);

      const req = createRequest("/api/admin/lessons/1/unpublish");
      const res = await unpublishLesson(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe("draft");
      expect(data.message).toBe("Lesson is already a draft.");
    });

    it("returns 404 for non-existent lesson", async () => {
      const req = createRequest("/api/admin/lessons/999/unpublish");
      const res = await unpublishLesson(req, { params: Promise.resolve({ id: "999" }) });
      expect(res.status).toBe(404);
    });

    it("returns 400 for invalid ID", async () => {
      const req = createRequest("/api/admin/lessons/abc/unpublish");
      const res = await unpublishLesson(req, { params: Promise.resolve({ id: "abc" }) });
      expect(res.status).toBe(400);
    });

    it("returns 401 for unauthenticated users", async () => {
      mockAdminResult = {
        session: null,
        error: Response.json({ error: "Unauthorized" }, { status: 401 }),
      };
      const req = createRequest("/api/admin/lessons/1/unpublish");
      const res = await unpublishLesson(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(401);
    });
  });

  // -------------------------------------------------------------------------
  // Track publish
  // -------------------------------------------------------------------------
  describe("POST /api/admin/tracks/[id]/publish", () => {
    it("publishes a draft track", async () => {
      testSqlite.exec(`
        INSERT INTO tracks (slug, title, description, "order", status) VALUES
          ('draft-track', 'Draft Track', 'Desc', 2, 'draft');
      `);

      const req = createRequest("/api/admin/tracks/2/publish");
      const res = await publishTrack(req, { params: Promise.resolve({ id: "2" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe("published");
      expect(data.title).toBe("Draft Track");

      // Verify in DB
      const row = testSqlite.prepare("SELECT status FROM tracks WHERE id = 2").get() as { status: string };
      expect(row.status).toBe("published");
    });

    it("returns success when track is already published", async () => {
      const req = createRequest("/api/admin/tracks/1/publish");
      const res = await publishTrack(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe("published");
      expect(data.message).toBe("Track is already published.");
    });

    it("returns 404 for non-existent track", async () => {
      const req = createRequest("/api/admin/tracks/999/publish");
      const res = await publishTrack(req, { params: Promise.resolve({ id: "999" }) });
      expect(res.status).toBe(404);
    });

    it("returns 400 for invalid ID", async () => {
      const req = createRequest("/api/admin/tracks/abc/publish");
      const res = await publishTrack(req, { params: Promise.resolve({ id: "abc" }) });
      expect(res.status).toBe(400);
    });

    it("returns 401 for unauthenticated users", async () => {
      mockAdminResult = {
        session: null,
        error: Response.json({ error: "Unauthorized" }, { status: 401 }),
      };
      const req = createRequest("/api/admin/tracks/1/publish");
      const res = await publishTrack(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(401);
    });
  });

  // -------------------------------------------------------------------------
  // Track unpublish
  // -------------------------------------------------------------------------
  describe("POST /api/admin/tracks/[id]/unpublish", () => {
    it("unpublishes a published track", async () => {
      const req = createRequest("/api/admin/tracks/1/unpublish");
      const res = await unpublishTrack(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe("draft");

      // Verify in DB
      const row = testSqlite.prepare("SELECT status FROM tracks WHERE id = 1").get() as { status: string };
      expect(row.status).toBe("draft");
    });

    it("returns success when track is already draft", async () => {
      testSqlite.exec(`
        INSERT INTO tracks (slug, title, description, "order", status) VALUES
          ('draft-track', 'Draft Track', 'Desc', 2, 'draft');
      `);

      const req = createRequest("/api/admin/tracks/2/unpublish");
      const res = await unpublishTrack(req, { params: Promise.resolve({ id: "2" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe("draft");
      expect(data.message).toBe("Track is already a draft.");
    });

    it("returns 404 for non-existent track", async () => {
      const req = createRequest("/api/admin/tracks/999/unpublish");
      const res = await unpublishTrack(req, { params: Promise.resolve({ id: "999" }) });
      expect(res.status).toBe(404);
    });

    it("returns 400 for invalid ID", async () => {
      const req = createRequest("/api/admin/tracks/abc/unpublish");
      const res = await unpublishTrack(req, { params: Promise.resolve({ id: "abc" }) });
      expect(res.status).toBe(400);
    });

    it("returns 401 for unauthenticated users", async () => {
      mockAdminResult = {
        session: null,
        error: Response.json({ error: "Unauthorized" }, { status: 401 }),
      };
      const req = createRequest("/api/admin/tracks/1/unpublish");
      const res = await unpublishTrack(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(401);
    });
  });
});
