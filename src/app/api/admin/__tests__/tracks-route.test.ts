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

import { GET, POST } from "../tracks/route";
import { GET as GET_BY_ID, PUT, DELETE } from "../tracks/[id]/route";

function createJsonRequest(
  url: string,
  method: string,
  body?: Record<string, unknown>
): NextRequest {
  return new NextRequest(`http://localhost:3100${url}`, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

describe("Track CRUD API", () => {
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

    testSqlite.exec(`INSERT INTO users (name, email, is_admin) VALUES ('Admin', 'admin@factory.ai', 1);`);
  });

  afterEach(() => {
    testSqlite.close();
  });

  describe("GET /api/admin/tracks", () => {
    it("returns 401 for unauthenticated users", async () => {
      mockAdminResult = {
        session: null,
        error: Response.json({ error: "Unauthorized" }, { status: 401 }),
      };
      const res = await GET();
      expect(res.status).toBe(401);
    });

    it("returns empty array when no tracks exist", async () => {
      const res = await GET();
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.tracks).toEqual([]);
    });

    it("returns tracks with lesson counts", async () => {
      testSqlite.exec(`
        INSERT INTO tracks (slug, title, description, "order", status) VALUES
          ('track-1', 'Track 1', 'Desc 1', 1, 'published'),
          ('track-2', 'Track 2', 'Desc 2', 2, 'draft');
        INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
          ('lesson-1', 'Lesson 1', 1, 1, 'published'),
          ('lesson-2', 'Lesson 2', 1, 2, 'draft');
      `);

      const res = await GET();
      const data = await res.json();

      expect(data.tracks).toHaveLength(2);
      expect(data.tracks[0].title).toBe("Track 1");
      expect(data.tracks[0].lessonCount).toBe(2);
      expect(data.tracks[1].title).toBe("Track 2");
      expect(data.tracks[1].lessonCount).toBe(0);
    });
  });

  describe("POST /api/admin/tracks", () => {
    it("creates a track with valid data", async () => {
      const req = createJsonRequest("/api/admin/tracks", "POST", {
        title: "My New Track",
        description: "A great track",
        requiresAuth: true,
      });
      const res = await POST(req);

      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.title).toBe("My New Track");
      expect(data.slug).toBe("my-new-track");
      expect(data.requiresAuth).toBe(true);
      expect(data.status).toBe("draft");
    });

    it("returns 400 for missing title", async () => {
      const req = createJsonRequest("/api/admin/tracks", "POST", {
        description: "No title",
      });
      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toContain("Title");
    });

    it("returns 400 for empty title", async () => {
      const req = createJsonRequest("/api/admin/tracks", "POST", {
        title: "   ",
      });
      const res = await POST(req);
      expect(res.status).toBe(400);
    });

    it("returns 409 for duplicate slug", async () => {
      testSqlite.exec(`
        INSERT INTO tracks (slug, title, description, "order", status) VALUES
          ('my-track', 'My Track', 'Desc', 1, 'published');
      `);

      const req = createJsonRequest("/api/admin/tracks", "POST", {
        title: "My Track",
      });
      const res = await POST(req);
      expect(res.status).toBe(409);
      const data = await res.json();
      expect(data.error).toContain("slug already exists");
    });

    it("auto-generates slug from title", async () => {
      const req = createJsonRequest("/api/admin/tracks", "POST", {
        title: "Advanced  React & TypeScript",
      });
      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.slug).toBe("advanced-react-typescript");
    });

    it("auto-assigns order when not provided", async () => {
      testSqlite.exec(`
        INSERT INTO tracks (slug, title, description, "order", status) VALUES
          ('existing', 'Existing', 'Desc', 3, 'published');
      `);

      const req = createJsonRequest("/api/admin/tracks", "POST", {
        title: "New Track",
      });
      const res = await POST(req);
      const data = await res.json();
      expect(data.order).toBe(4);
    });

    it("uses provided order when specified", async () => {
      const req = createJsonRequest("/api/admin/tracks", "POST", {
        title: "Ordered Track",
        order: 10,
      });
      const res = await POST(req);
      const data = await res.json();
      expect(data.order).toBe(10);
    });
  });

  describe("GET /api/admin/tracks/[id]", () => {
    it("returns track by ID", async () => {
      testSqlite.exec(`
        INSERT INTO tracks (slug, title, description, "order", status) VALUES
          ('test', 'Test Track', 'Desc', 1, 'published');
      `);

      const req = createJsonRequest("/api/admin/tracks/1", "GET");
      const res = await GET_BY_ID(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.title).toBe("Test Track");
      expect(data.lessonCount).toBe(0);
    });

    it("returns 404 for non-existent track", async () => {
      const req = createJsonRequest("/api/admin/tracks/999", "GET");
      const res = await GET_BY_ID(req, { params: Promise.resolve({ id: "999" }) });
      expect(res.status).toBe(404);
    });

    it("returns 400 for invalid ID", async () => {
      const req = createJsonRequest("/api/admin/tracks/abc", "GET");
      const res = await GET_BY_ID(req, { params: Promise.resolve({ id: "abc" }) });
      expect(res.status).toBe(400);
    });
  });

  describe("PUT /api/admin/tracks/[id]", () => {
    beforeEach(() => {
      testSqlite.exec(`
        INSERT INTO tracks (slug, title, description, "order", status) VALUES
          ('test-track', 'Test Track', 'Original desc', 1, 'published');
      `);
    });

    it("updates track title and regenerates slug", async () => {
      const req = createJsonRequest("/api/admin/tracks/1", "PUT", {
        title: "Updated Track",
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.title).toBe("Updated Track");
      expect(data.slug).toBe("updated-track");
    });

    it("updates description", async () => {
      const req = createJsonRequest("/api/admin/tracks/1", "PUT", {
        description: "New description",
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.description).toBe("New description");
    });

    it("updates requiresAuth", async () => {
      const req = createJsonRequest("/api/admin/tracks/1", "PUT", {
        requiresAuth: true,
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.requiresAuth).toBe(true);
    });

    it("updates order", async () => {
      const req = createJsonRequest("/api/admin/tracks/1", "PUT", {
        order: 5,
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.order).toBe(5);
    });

    it("returns 404 for non-existent track", async () => {
      const req = createJsonRequest("/api/admin/tracks/999", "PUT", {
        title: "Updated",
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "999" }) });
      expect(res.status).toBe(404);
    });

    it("returns 409 for slug collision on title change", async () => {
      testSqlite.exec(`
        INSERT INTO tracks (slug, title, description, "order", status) VALUES
          ('other-track', 'Other Track', 'Desc', 2, 'published');
      `);

      const req = createJsonRequest("/api/admin/tracks/1", "PUT", {
        title: "Other Track",
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(409);
    });

    it("allows updating title to same slug (no collision with self)", async () => {
      const req = createJsonRequest("/api/admin/tracks/1", "PUT", {
        title: "Test Track",
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
    });
  });

  describe("DELETE /api/admin/tracks/[id]", () => {
    it("deletes an empty track", async () => {
      testSqlite.exec(`
        INSERT INTO tracks (slug, title, description, "order", status) VALUES
          ('test', 'Test Track', 'Desc', 1, 'published');
      `);

      const req = createJsonRequest("/api/admin/tracks/1", "DELETE");
      const res = await DELETE(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.deleted).toBe(true);
      expect(data.lessonsDeleted).toBe(0);
    });

    it("cascades delete to lessons", async () => {
      testSqlite.exec(`
        INSERT INTO tracks (slug, title, description, "order", status) VALUES
          ('test', 'Test Track', 'Desc', 1, 'published');
        INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
          ('lesson-1', 'Lesson 1', 1, 1, 'published'),
          ('lesson-2', 'Lesson 2', 1, 2, 'published');
      `);

      const req = createJsonRequest("/api/admin/tracks/1", "DELETE");
      const res = await DELETE(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.lessonsDeleted).toBe(2);

      // Verify lessons are actually deleted
      const remainingLessons = testSqlite.prepare("SELECT COUNT(*) as c FROM lessons").get() as { c: number };
      expect(remainingLessons.c).toBe(0);
    });

    it("returns 404 for non-existent track", async () => {
      const req = createJsonRequest("/api/admin/tracks/999", "DELETE");
      const res = await DELETE(req, { params: Promise.resolve({ id: "999" }) });
      expect(res.status).toBe(404);
    });

    it("returns 400 for invalid ID", async () => {
      const req = createJsonRequest("/api/admin/tracks/abc", "DELETE");
      const res = await DELETE(req, { params: Promise.resolve({ id: "abc" }) });
      expect(res.status).toBe(400);
    });
  });
});
