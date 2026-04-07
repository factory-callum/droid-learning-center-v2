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

import { GET as GET_LIST, POST } from "../lessons/route";
import { GET as GET_BY_ID, PUT, DELETE } from "../lessons/[id]/route";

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

describe("Lesson CRUD API", () => {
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
      INSERT INTO users (name, email, is_admin) VALUES ('User', 'user@example.com', 0);
      INSERT INTO tracks (slug, title, description, "order", status) VALUES
        ('track-1', 'Track 1', 'Desc 1', 1, 'published'),
        ('track-2', 'Track 2', 'Desc 2', 2, 'published');
    `);
  });

  afterEach(() => {
    testSqlite.close();
  });

  describe("GET /api/admin/lessons (list)", () => {
    it("returns 401 for unauthenticated users", async () => {
      mockAdminResult = {
        session: null,
        error: Response.json({ error: "Unauthorized" }, { status: 401 }),
      };
      const res = await GET_LIST();
      expect(res.status).toBe(401);
    });

    it("returns lessons with track info", async () => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
          ('lesson-1', 'Lesson 1', 1, 1, 'published'),
          ('lesson-2', 'Lesson 2', 1, 2, 'draft'),
          ('lesson-3', 'Lesson 3', 2, 1, 'published');
      `);

      const res = await GET_LIST();
      const data = await res.json();

      expect(data.lessons).toHaveLength(3);
      expect(data.lessons[0].trackTitle).toBe("Track 1");
      expect(data.lessons[2].trackTitle).toBe("Track 2");
    });
  });

  describe("POST /api/admin/lessons (create with duplicate slug check)", () => {
    it("rejects duplicate slug within the same track", async () => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
          ('existing-slug', 'Existing', 1, 1, 'published');
      `);

      const req = createJsonRequest("/api/admin/lessons", "POST", {
        title: "New Lesson",
        slug: "existing-slug",
        trackId: 1,
        content: [],
      });
      const res = await POST(req);
      expect(res.status).toBe(409);
      const data = await res.json();
      expect(data.error).toContain("slug already exists");
    });

    it("allows same slug in different tracks", async () => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
          ('common-slug', 'Existing', 1, 1, 'published');
      `);

      const req = createJsonRequest("/api/admin/lessons", "POST", {
        title: "New Lesson",
        slug: "common-slug",
        trackId: 2,
        content: [],
      });
      const res = await POST(req);
      expect(res.status).toBe(201);
    });
  });

  describe("GET /api/admin/lessons/[id]", () => {
    beforeEach(() => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, description, duration, "order", content, status) VALUES
          ('test-lesson', 'Test Lesson', 1, 'A test lesson', 5, 1, '[{"type":"paragraph","text":"Hello"}]', 'published');
        INSERT INTO lesson_quizzes (lesson_id, question, options, correct_index, explanation, "order") VALUES
          (1, 'What is 1+1?', '["1","2","3"]', 1, 'Basic math', 1);
      `);
    });

    it("returns lesson with content and quizzes", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "GET");
      const res = await GET_BY_ID(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();

      expect(data.title).toBe("Test Lesson");
      expect(data.content).toEqual([{ type: "paragraph", text: "Hello" }]);
      expect(data.quizzes).toHaveLength(1);
      expect(data.quizzes[0].question).toBe("What is 1+1?");
      expect(data.quizzes[0].options).toEqual(["1", "2", "3"]);
      expect(data.quizzes[0].correctIndex).toBe(1);
      expect(data.track).toEqual({ id: 1, slug: "track-1", title: "Track 1" });
    });

    it("returns 404 for non-existent lesson", async () => {
      const req = createJsonRequest("/api/admin/lessons/999", "GET");
      const res = await GET_BY_ID(req, { params: Promise.resolve({ id: "999" }) });
      expect(res.status).toBe(404);
    });

    it("returns 400 for invalid ID", async () => {
      const req = createJsonRequest("/api/admin/lessons/abc", "GET");
      const res = await GET_BY_ID(req, { params: Promise.resolve({ id: "abc" }) });
      expect(res.status).toBe(400);
    });
  });

  describe("PUT /api/admin/lessons/[id]", () => {
    beforeEach(() => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, description, duration, "order", content, status) VALUES
          ('test-lesson', 'Test Lesson', 1, 'Original', 5, 1, '[]', 'published');
      `);
    });

    it("updates lesson title", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        title: "Updated Title",
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.title).toBe("Updated Title");
    });

    it("updates lesson slug", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        slug: "new-slug",
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.slug).toBe("new-slug");
    });

    it("updates lesson order", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        order: 5,
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.order).toBe(5);
    });

    it("updates track assignment", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        trackId: 2,
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.trackId).toBe(2);
    });

    it("rejects duplicate slug within target track", async () => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
          ('conflict-slug', 'Conflict', 1, 2, 'published');
      `);

      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        slug: "conflict-slug",
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(409);
    });

    it("allows same slug in different track", async () => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
          ('test-lesson', 'Conflict', 2, 1, 'published');
      `);

      // Move lesson 1 to track 2 with different slug
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        trackId: 2,
        slug: "different-slug",
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
    });

    it("does not reset user progress when editing published lesson", async () => {
      // Add progress for this lesson
      testSqlite.exec(`
        INSERT INTO progress (user_id, lesson_id) VALUES (2, 1);
      `);

      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        title: "Updated Title",
        description: "Updated description",
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);

      // Verify progress is still there
      const progressRow = testSqlite.prepare(
        "SELECT COUNT(*) as c FROM progress WHERE lesson_id = 1 AND user_id = 2"
      ).get() as { c: number };
      expect(progressRow.c).toBe(1);
    });

    it("returns 404 for non-existent lesson", async () => {
      const req = createJsonRequest("/api/admin/lessons/999", "PUT", {
        title: "Updated",
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "999" }) });
      expect(res.status).toBe(404);
    });

    it("returns 404 for non-existent target track", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        trackId: 999,
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(404);
    });

    it("returns 400 for invalid title", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        title: "",
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(400);
    });
  });

  describe("DELETE /api/admin/lessons/[id]", () => {
    beforeEach(() => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
          ('test-lesson', 'Test Lesson', 1, 1, 'published');
      `);
    });

    it("deletes a lesson", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "DELETE");
      const res = await DELETE(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.deleted).toBe(true);
      expect(data.title).toBe("Test Lesson");

      // Verify lesson is gone
      const count = testSqlite.prepare("SELECT COUNT(*) as c FROM lessons").get() as { c: number };
      expect(count.c).toBe(0);
    });

    it("cascades to quizzes", async () => {
      testSqlite.exec(`
        INSERT INTO lesson_quizzes (lesson_id, question, options, correct_index, "order") VALUES
          (1, 'Q?', '["a","b"]', 0, 1);
      `);

      const req = createJsonRequest("/api/admin/lessons/1", "DELETE");
      await DELETE(req, { params: Promise.resolve({ id: "1" }) });

      const count = testSqlite.prepare("SELECT COUNT(*) as c FROM lesson_quizzes").get() as { c: number };
      expect(count.c).toBe(0);
    });

    it("cascades to progress", async () => {
      testSqlite.exec(`
        INSERT INTO progress (user_id, lesson_id) VALUES (2, 1);
      `);

      const req = createJsonRequest("/api/admin/lessons/1", "DELETE");
      await DELETE(req, { params: Promise.resolve({ id: "1" }) });

      const count = testSqlite.prepare("SELECT COUNT(*) as c FROM progress").get() as { c: number };
      expect(count.c).toBe(0);
    });

    it("returns 404 for non-existent lesson", async () => {
      const req = createJsonRequest("/api/admin/lessons/999", "DELETE");
      const res = await DELETE(req, { params: Promise.resolve({ id: "999" }) });
      expect(res.status).toBe(404);
    });

    it("returns 400 for invalid ID", async () => {
      const req = createJsonRequest("/api/admin/lessons/abc", "DELETE");
      const res = await DELETE(req, { params: Promise.resolve({ id: "abc" }) });
      expect(res.status).toBe(400);
    });
  });

  describe("POST /api/admin/lessons (explicit order field)", () => {
    it("uses explicit order when provided", async () => {
      const req = createJsonRequest("/api/admin/lessons", "POST", {
        title: "Ordered Lesson",
        slug: "ordered-lesson",
        trackId: 1,
        content: [],
        order: 42,
      });
      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.order).toBe(42);
    });

    it("auto-assigns order when not provided", async () => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, "order", status) VALUES
          ('existing', 'Existing', 1, 3, 'published');
      `);

      const req = createJsonRequest("/api/admin/lessons", "POST", {
        title: "Auto Order",
        slug: "auto-order",
        trackId: 1,
        content: [],
      });
      const res = await POST(req);
      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.order).toBe(4); // next after 3
    });

    it("rejects invalid order (zero)", async () => {
      const req = createJsonRequest("/api/admin/lessons", "POST", {
        title: "Bad Order",
        slug: "bad-order",
        trackId: 1,
        content: [],
        order: 0,
      });
      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toContain("Order");
    });

    it("rejects invalid order (negative)", async () => {
      const req = createJsonRequest("/api/admin/lessons", "POST", {
        title: "Bad Order",
        slug: "bad-order",
        trackId: 1,
        content: [],
        order: -1,
      });
      const res = await POST(req);
      expect(res.status).toBe(400);
    });
  });

  describe("PUT /api/admin/lessons/[id] (content update)", () => {
    beforeEach(() => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, description, duration, "order", content, status) VALUES
          ('content-lesson', 'Content Lesson', 1, 'Has content', 5, 1, '[{"type":"paragraph","text":"Old content"}]', 'published');
      `);
    });

    it("updates lesson content", async () => {
      const newContent = [{ type: "paragraph", text: "New content" }];
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        content: newContent,
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);

      // Verify content was saved
      const getReq = createJsonRequest("/api/admin/lessons/1", "GET");
      const getRes = await GET_BY_ID(getReq, { params: Promise.resolve({ id: "1" }) });
      const data = await getRes.json();
      expect(data.content).toEqual(newContent);
    });
  });

  describe("PUT /api/admin/lessons/[id] (quiz validation before metadata)", () => {
    beforeEach(() => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, description, duration, "order", content, status) VALUES
          ('quiz-lesson', 'Quiz Lesson', 1, 'Original desc', 5, 1, '[]', 'published');
      `);
    });

    it("does not update metadata when quiz validation fails", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        title: "Should Not Change",
        quizzes: [
          {
            question: "", // Invalid: empty question
            options: ["a", "b"],
            correctIndex: 0,
            explanation: "test",
          },
        ],
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(400);

      // Verify title was NOT changed
      const row = testSqlite.prepare("SELECT title FROM lessons WHERE id = 1").get() as { title: string };
      expect(row.title).toBe("Quiz Lesson"); // Original title preserved
    });

    it("does not update metadata when quiz options are invalid", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        description: "Should Not Change",
        quizzes: [
          {
            question: "Valid question?",
            options: [], // Invalid: empty options
            correctIndex: 0,
            explanation: "test",
          },
        ],
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(400);

      // Verify description was NOT changed
      const row = testSqlite.prepare("SELECT description FROM lessons WHERE id = 1").get() as { description: string };
      expect(row.description).toBe("Original desc");
    });

    it("does not update metadata when quiz correctIndex is out of bounds", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        title: "Should Not Change",
        quizzes: [
          {
            question: "Valid question?",
            options: ["a", "b"],
            correctIndex: 5, // Invalid: out of bounds
            explanation: "test",
          },
        ],
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(400);

      // Verify title was NOT changed
      const row = testSqlite.prepare("SELECT title FROM lessons WHERE id = 1").get() as { title: string };
      expect(row.title).toBe("Quiz Lesson");
    });
  });

  describe("PUT /api/admin/lessons/[id] (content-wipe regression)", () => {
    beforeEach(() => {
      testSqlite.exec(`
        INSERT INTO lessons (slug, title, track_id, description, duration, "order", content, status) VALUES
          ('rich-lesson', 'Rich Lesson', 1, 'Has rich content', 5, 1, '[{"type":"paragraph","text":"Important content that must not be lost"}]', 'published');
      `);
    });

    it("does NOT wipe content when content field is missing from payload", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        title: "Updated Title Only",
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);

      // Verify content is still intact
      const row = testSqlite.prepare("SELECT content FROM lessons WHERE id = 1").get() as { content: string };
      const parsed = JSON.parse(row.content);
      expect(parsed).toEqual([{ type: "paragraph", text: "Important content that must not be lost" }]);
    });

    it("does NOT wipe content when only metadata fields are updated", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        title: "New Title",
        description: "New description",
        duration: 10,
        order: 3,
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);

      // Verify content preserved
      const row = testSqlite.prepare("SELECT content FROM lessons WHERE id = 1").get() as { content: string };
      const parsed = JSON.parse(row.content);
      expect(parsed).toEqual([{ type: "paragraph", text: "Important content that must not be lost" }]);
    });

    it("preserves content when payload sends empty object", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {});
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);

      const row = testSqlite.prepare("SELECT content FROM lessons WHERE id = 1").get() as { content: string };
      const parsed = JSON.parse(row.content);
      expect(parsed).toEqual([{ type: "paragraph", text: "Important content that must not be lost" }]);
    });

    it("DOES update content when content field is explicitly provided", async () => {
      const newContent = [{ type: "paragraph", text: "Replacement content" }];
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        content: newContent,
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);

      const row = testSqlite.prepare("SELECT content FROM lessons WHERE id = 1").get() as { content: string };
      const parsed = JSON.parse(row.content);
      expect(parsed).toEqual(newContent);
    });

    it("DOES update content to empty array when explicitly sent", async () => {
      const req = createJsonRequest("/api/admin/lessons/1", "PUT", {
        content: [],
      });
      const res = await PUT(req, { params: Promise.resolve({ id: "1" }) });
      expect(res.status).toBe(200);

      const row = testSqlite.prepare("SELECT content FROM lessons WHERE id = 1").get() as { content: string };
      expect(row.content).toBe("[]");
    });
  });
});
