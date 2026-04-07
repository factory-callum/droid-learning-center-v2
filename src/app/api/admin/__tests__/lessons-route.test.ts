/**
 * @vitest-environment node
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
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

vi.mock("@/db", () => ({
  get db() {
    return testDb;
  },
}));

// Mock requireAdmin
let mockAdminResult: { session: { user: { id: number; name: string; email: string; isAdmin: boolean }; sessionId: string }; error: null } | { session: null; error: Response };

vi.mock("@/lib/auth-middleware", () => ({
  requireAdmin: vi.fn(async () => mockAdminResult),
}));

// Mock next/headers
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
    set: vi.fn(),
    delete: vi.fn(),
  })),
}));

import { POST } from "../lessons/route";
import { NextRequest } from "next/server";

function createJsonRequest(body: Record<string, unknown>): NextRequest {
  return new NextRequest("http://localhost:3100/api/admin/lessons", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/admin/lessons", () => {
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

    // Insert an admin user and a track
    testSqlite.exec(`
      INSERT INTO users (name, email, is_admin) VALUES ('Admin', 'admin@factory.ai', 1);
      INSERT INTO tracks (slug, title, description, "order", status) 
        VALUES ('test-track', 'Test Track', 'A test track', 1, 'published');
    `);
  });

  afterEach(() => {
    testSqlite.close();
  });

  it("returns 401 for unauthenticated users", async () => {
    mockAdminResult = {
      session: null,
      error: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };

    const req = createJsonRequest({
      title: "Test",
      slug: "test",
      trackId: 1,
      content: [],
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 403 for non-admin users", async () => {
    mockAdminResult = {
      session: null,
      error: Response.json({ error: "Forbidden" }, { status: 403 }),
    };

    const req = createJsonRequest({
      title: "Test",
      slug: "test",
      trackId: 1,
      content: [],
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it("returns 400 for missing title", async () => {
    const req = createJsonRequest({
      slug: "test",
      trackId: 1,
      content: [],
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("Title");
  });

  it("returns 400 for missing slug", async () => {
    const req = createJsonRequest({
      title: "Test",
      trackId: 1,
      content: [],
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("Slug");
  });

  it("returns 400 for missing trackId", async () => {
    const req = createJsonRequest({
      title: "Test",
      slug: "test",
      content: [],
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("Track ID");
  });

  it("returns 404 for non-existent track", async () => {
    const req = createJsonRequest({
      title: "Test",
      slug: "test",
      trackId: 999,
      content: [],
    });
    const res = await POST(req);
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toContain("Track not found");
  });

  it("creates a draft lesson successfully", async () => {
    const req = createJsonRequest({
      title: "My New Lesson",
      slug: "my-new-lesson",
      trackId: 1,
      description: "A great lesson",
      duration: 5,
      content: [{ type: "paragraph", text: "Hello" }],
    });
    const res = await POST(req);

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.id).toBeDefined();
    expect(body.title).toBe("My New Lesson");
    expect(body.slug).toBe("my-new-lesson");
    expect(body.status).toBe("draft");
    expect(body.trackId).toBe(1);
  });

  it("creates a lesson with quizzes", async () => {
    const req = createJsonRequest({
      title: "Quiz Lesson",
      slug: "quiz-lesson",
      trackId: 1,
      content: [{ type: "paragraph", text: "Content" }],
      quizzes: [
        {
          question: "What is 1+1?",
          options: ["1", "2", "3", "4"],
          correctIndex: 1,
          explanation: "Basic arithmetic",
        },
      ],
    });
    const res = await POST(req);

    expect(res.status).toBe(201);
    const body = await res.json();

    // Verify quiz was inserted
    const quizRows = testSqlite.prepare(
      "SELECT * FROM lesson_quizzes WHERE lesson_id = ?"
    ).all(body.id) as Array<{ question: string; correct_index: number }>;

    expect(quizRows).toHaveLength(1);
    expect(quizRows[0].question).toBe("What is 1+1?");
    expect(quizRows[0].correct_index).toBe(1);
  });

  it("returns 400 for non-string description", async () => {
    const req = createJsonRequest({
      title: "Test",
      slug: "test",
      trackId: 1,
      content: [],
      description: 123,
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("Description");
  });

  it("returns 400 for negative duration", async () => {
    const req = createJsonRequest({
      title: "Test",
      slug: "test",
      trackId: 1,
      content: [],
      duration: -5,
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("Duration");
  });

  it("returns 400 for non-number duration", async () => {
    const req = createJsonRequest({
      title: "Test",
      slug: "test",
      trackId: 1,
      content: [],
      duration: "five",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("Duration");
  });

  it("returns 400 for non-array quizzes", async () => {
    const req = createJsonRequest({
      title: "Test",
      slug: "test",
      trackId: 1,
      content: [],
      quizzes: "not-an-array",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("Quizzes");
  });

  it("returns 400 for quiz with missing question", async () => {
    const req = createJsonRequest({
      title: "Test",
      slug: "test",
      trackId: 1,
      content: [],
      quizzes: [{ options: ["a", "b"], correctIndex: 0, explanation: "" }],
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("question");
  });

  it("returns 400 for quiz with empty options", async () => {
    const req = createJsonRequest({
      title: "Test",
      slug: "test",
      trackId: 1,
      content: [],
      quizzes: [{ question: "Q?", options: [], correctIndex: 0, explanation: "" }],
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("options");
  });

  it("returns 400 for quiz with out-of-range correctIndex", async () => {
    const req = createJsonRequest({
      title: "Test",
      slug: "test",
      trackId: 1,
      content: [],
      quizzes: [{ question: "Q?", options: ["a", "b"], correctIndex: 5, explanation: "" }],
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("correctIndex");
  });

  it("auto-assigns next order number", async () => {
    // Create first lesson
    const req1 = createJsonRequest({
      title: "First",
      slug: "first",
      trackId: 1,
      content: [],
    });
    const res1 = await POST(req1);
    const body1 = await res1.json();
    expect(body1.order).toBe(1);

    // Create second lesson
    const req2 = createJsonRequest({
      title: "Second",
      slug: "second",
      trackId: 1,
      content: [],
    });
    const res2 = await POST(req2);
    const body2 = await res2.json();
    expect(body2.order).toBe(2);
  });
});
