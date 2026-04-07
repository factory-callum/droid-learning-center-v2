import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/db/schema";

const { users, tracks, lessons, progress } = schema;

/**
 * Creates an in-memory SQLite database with the same schema as production.
 */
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

// Mock the db module
vi.mock("@/db", () => ({
  get db() {
    return testDb;
  },
}));

// Mock next/headers cookies
let mockCookieStore: Record<string, string> = {};
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) => {
      const value = mockCookieStore[name];
      return value ? { name, value } : undefined;
    },
    set: vi.fn(),
    delete: vi.fn(),
  })),
}));

// Import after mocks
import { GET as progressGET, POST as progressPOST } from "../route";
import { DELETE as progressDELETE } from "../[lessonId]/route";
import { createSession } from "@/lib/auth-middleware";

/** Seed test data: 2 tracks, 4 published lessons, 1 draft lesson */
function seedTestData() {
  // Insert a regular user
  testDb
    .insert(users)
    .values({ name: "Alice", email: "alice@example.com", isAdmin: false })
    .run();

  // Insert tracks
  testDb
    .insert(tracks)
    .values([
      {
        slug: "first-session",
        title: "First Session",
        description: "Getting started",
        requiresAuth: false,
        order: 1,
        status: "published",
      },
      {
        slug: "project-setup",
        title: "Project Setup",
        description: "Setting up your project",
        requiresAuth: false,
        order: 2,
        status: "published",
      },
    ])
    .run();

  const allTracks = testDb.select().from(tracks).all();
  const firstSessionId = allTracks.find((t) => t.slug === "first-session")!.id;
  const projectSetupId = allTracks.find((t) => t.slug === "project-setup")!.id;

  // Insert lessons for first-session
  testDb
    .insert(lessons)
    .values([
      {
        slug: "installing-droid",
        title: "Installing Droid",
        trackId: firstSessionId,
        description: "How to install Droid",
        duration: 4,
        order: 1,
        content: JSON.stringify([{ type: "paragraph", text: "Install." }]),
        status: "published",
      },
      {
        slug: "ui-tour",
        title: "UI Tour",
        trackId: firstSessionId,
        description: "Explore the UI",
        duration: 4,
        order: 2,
        content: JSON.stringify([{ type: "paragraph", text: "Tour." }]),
        status: "published",
      },
      {
        slug: "draft-lesson",
        title: "Draft Lesson",
        trackId: firstSessionId,
        description: "A draft",
        duration: 3,
        order: 3,
        content: JSON.stringify([{ type: "paragraph", text: "Draft." }]),
        status: "draft",
      },
    ])
    .run();

  // Insert lessons for project-setup
  testDb
    .insert(lessons)
    .values([
      {
        slug: "agents-md",
        title: "AGENTS.md",
        trackId: projectSetupId,
        description: "AGENTS.md",
        duration: 4,
        order: 1,
        content: JSON.stringify([{ type: "paragraph", text: "Agents." }]),
        status: "published",
      },
      {
        slug: "choosing-models",
        title: "Choosing Models",
        trackId: projectSetupId,
        description: "Models",
        duration: 4,
        order: 2,
        content: JSON.stringify([{ type: "paragraph", text: "Models." }]),
        status: "published",
      },
    ])
    .run();

  return {
    firstSessionId,
    projectSetupId,
  };
}

/** Helper to create an authenticated session for user and set cookie */
function authenticateUser(userId: number) {
  const token = createSession(userId);
  mockCookieStore["session"] = token;
  return token;
}

// ============================================================================
// GET /api/progress
// ============================================================================

describe("GET /api/progress", () => {
  beforeEach(() => {
    const result = createTestDb();
    testDb = result.db;
    testSqlite = result.sqlite;
    mockCookieStore = {};
  });

  afterEach(() => {
    testSqlite.close();
  });

  it("returns 401 for unauthenticated requests", async () => {
    const request = new Request("http://localhost:3100/api/progress");
    const response = await progressGET(request);
    expect(response.status).toBe(401);

    const body = await response.json();
    expect(body.error).toBe("Unauthorized");
  });

  it("returns empty progress for new user", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    const request = new Request("http://localhost:3100/api/progress");
    const response = await progressGET(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.progress).toBeDefined();
    expect(Object.keys(body.progress)).toHaveLength(0);
  });

  it("returns progress grouped by track slug", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    // Mark 2 lessons complete
    const allLessons = testDb.select().from(lessons).all();
    const installingDroid = allLessons.find(
      (l) => l.slug === "installing-droid"
    )!;
    const agentsMd = allLessons.find((l) => l.slug === "agents-md")!;

    testDb
      .insert(progress)
      .values([
        { userId: user.id, lessonId: installingDroid.id },
        { userId: user.id, lessonId: agentsMd.id },
      ])
      .run();

    const request = new Request("http://localhost:3100/api/progress");
    const response = await progressGET(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.progress["first-session"]).toBeDefined();
    expect(body.progress["first-session"]).toContainEqual(
      expect.objectContaining({ slug: "installing-droid" })
    );
    expect(body.progress["project-setup"]).toBeDefined();
    expect(body.progress["project-setup"]).toContainEqual(
      expect.objectContaining({ slug: "agents-md" })
    );
  });

  it("does not include other users' progress", async () => {
    seedTestData();

    // Create a second user
    testDb
      .insert(users)
      .values({ name: "Bob", email: "bob@example.com", isAdmin: false })
      .run();
    const allUsers = testDb.select().from(users).all();
    const alice = allUsers.find((u) => u.email === "alice@example.com")!;
    const bob = allUsers.find((u) => u.email === "bob@example.com")!;

    const allLessons = testDb.select().from(lessons).all();
    const installingDroid = allLessons.find(
      (l) => l.slug === "installing-droid"
    )!;

    // Bob has progress, Alice does not
    testDb
      .insert(progress)
      .values({ userId: bob.id, lessonId: installingDroid.id })
      .run();

    // Authenticate as Alice
    authenticateUser(alice.id);

    const request = new Request("http://localhost:3100/api/progress");
    const response = await progressGET(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(Object.keys(body.progress)).toHaveLength(0);
  });
});

// ============================================================================
// POST /api/progress
// ============================================================================

describe("POST /api/progress", () => {
  beforeEach(() => {
    const result = createTestDb();
    testDb = result.db;
    testSqlite = result.sqlite;
    mockCookieStore = {};
  });

  afterEach(() => {
    testSqlite.close();
  });

  it("returns 401 for unauthenticated requests", async () => {
    const request = new Request("http://localhost:3100/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId: 1 }),
    });
    const response = await progressPOST(request);
    expect(response.status).toBe(401);
  });

  it("marks lesson complete by lessonId", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    const allLessons = testDb.select().from(lessons).all();
    const installingDroid = allLessons.find(
      (l) => l.slug === "installing-droid"
    )!;

    const request = new Request("http://localhost:3100/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId: installingDroid.id }),
    });
    const response = await progressPOST(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.progress["first-session"]).toContainEqual(
      expect.objectContaining({ slug: "installing-droid" })
    );
  });

  it("marks lesson complete by trackSlug and lessonSlug", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    const request = new Request("http://localhost:3100/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        trackSlug: "first-session",
        lessonSlug: "installing-droid",
      }),
    });
    const response = await progressPOST(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.progress["first-session"]).toContainEqual(
      expect.objectContaining({ slug: "installing-droid" })
    );
  });

  it("returns 409 if lesson is already completed", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    const allLessons = testDb.select().from(lessons).all();
    const installingDroid = allLessons.find(
      (l) => l.slug === "installing-droid"
    )!;

    // First mark complete
    testDb
      .insert(progress)
      .values({ userId: user.id, lessonId: installingDroid.id })
      .run();

    const request = new Request("http://localhost:3100/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId: installingDroid.id }),
    });
    const response = await progressPOST(request);
    expect(response.status).toBe(409);

    const body = await response.json();
    expect(body.error).toBeTruthy();
  });

  it("returns 400 for missing body params", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    const request = new Request("http://localhost:3100/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const response = await progressPOST(request);
    expect(response.status).toBe(400);
  });

  it("returns 404 for nonexistent lessonId", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    const request = new Request("http://localhost:3100/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId: 99999 }),
    });
    const response = await progressPOST(request);
    expect(response.status).toBe(404);
  });

  it("returns 404 for nonexistent trackSlug/lessonSlug", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    const request = new Request("http://localhost:3100/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        trackSlug: "nonexistent",
        lessonSlug: "nonexistent",
      }),
    });
    const response = await progressPOST(request);
    expect(response.status).toBe(404);
  });

  it("returns 400 for invalid JSON body", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    const request = new Request("http://localhost:3100/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not json",
    });
    const response = await progressPOST(request);
    expect(response.status).toBe(400);
  });

  it("returns updated progress with all completed lessons", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    const allLessons = testDb.select().from(lessons).all();
    const installingDroid = allLessons.find(
      (l) => l.slug === "installing-droid"
    )!;
    const uiTour = allLessons.find((l) => l.slug === "ui-tour")!;

    // Mark first lesson complete
    testDb
      .insert(progress)
      .values({ userId: user.id, lessonId: installingDroid.id })
      .run();

    // Mark second lesson complete via API
    const request = new Request("http://localhost:3100/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId: uiTour.id }),
    });
    const response = await progressPOST(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    // Should have both lessons in first-session track
    expect(body.progress["first-session"]).toHaveLength(2);
  });
});

// ============================================================================
// DELETE /api/progress/[lessonId]
// ============================================================================

describe("DELETE /api/progress/[lessonId]", () => {
  beforeEach(() => {
    const result = createTestDb();
    testDb = result.db;
    testSqlite = result.sqlite;
    mockCookieStore = {};
  });

  afterEach(() => {
    testSqlite.close();
  });

  it("returns 401 for unauthenticated requests", async () => {
    const request = new Request("http://localhost:3100/api/progress/1", {
      method: "DELETE",
    });
    const response = await progressDELETE(request, {
      params: Promise.resolve({ lessonId: "1" }),
    });
    expect(response.status).toBe(401);
  });

  it("removes lesson completion and returns updated progress", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    const allLessons = testDb.select().from(lessons).all();
    const installingDroid = allLessons.find(
      (l) => l.slug === "installing-droid"
    )!;

    // Mark complete first
    testDb
      .insert(progress)
      .values({ userId: user.id, lessonId: installingDroid.id })
      .run();

    const request = new Request(
      `http://localhost:3100/api/progress/${installingDroid.id}`,
      { method: "DELETE" }
    );
    const response = await progressDELETE(request, {
      params: Promise.resolve({ lessonId: String(installingDroid.id) }),
    });
    expect(response.status).toBe(200);

    const body = await response.json();
    // Progress should be empty after removal
    expect(Object.keys(body.progress)).toHaveLength(0);

    // Verify DB entry is gone
    const remaining = testDb.select().from(progress).all();
    expect(remaining).toHaveLength(0);
  });

  it("returns 404 for lesson not in user's progress", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    const allLessons = testDb.select().from(lessons).all();
    const installingDroid = allLessons.find(
      (l) => l.slug === "installing-droid"
    )!;

    const request = new Request(
      `http://localhost:3100/api/progress/${installingDroid.id}`,
      { method: "DELETE" }
    );
    const response = await progressDELETE(request, {
      params: Promise.resolve({ lessonId: String(installingDroid.id) }),
    });
    expect(response.status).toBe(404);
  });

  it("returns 400 for invalid lessonId parameter", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    const request = new Request(
      "http://localhost:3100/api/progress/not-a-number",
      { method: "DELETE" }
    );
    const response = await progressDELETE(request, {
      params: Promise.resolve({ lessonId: "not-a-number" }),
    });
    expect(response.status).toBe(400);
  });

  it("returns 400 for malformed numeric lessonId like '1abc' (strict validation)", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    // parseInt('1abc') returns 1 — this must NOT be accepted
    const request = new Request(
      "http://localhost:3100/api/progress/1abc",
      { method: "DELETE" }
    );
    const response = await progressDELETE(request, {
      params: Promise.resolve({ lessonId: "1abc" }),
    });
    expect(response.status).toBe(400);

    const body = await response.json();
    expect(body.error).toBe("Invalid lesson ID");
  });

  it("does not affect other users' progress", async () => {
    seedTestData();

    // Create second user
    testDb
      .insert(users)
      .values({ name: "Bob", email: "bob@example.com", isAdmin: false })
      .run();
    const allUsers = testDb.select().from(users).all();
    const alice = allUsers.find((u) => u.email === "alice@example.com")!;
    const bob = allUsers.find((u) => u.email === "bob@example.com")!;

    const allLessons = testDb.select().from(lessons).all();
    const installingDroid = allLessons.find(
      (l) => l.slug === "installing-droid"
    )!;

    // Both users have same lesson complete
    testDb
      .insert(progress)
      .values([
        { userId: alice.id, lessonId: installingDroid.id },
        { userId: bob.id, lessonId: installingDroid.id },
      ])
      .run();

    // Authenticate as Alice and delete
    authenticateUser(alice.id);

    const request = new Request(
      `http://localhost:3100/api/progress/${installingDroid.id}`,
      { method: "DELETE" }
    );
    const response = await progressDELETE(request, {
      params: Promise.resolve({ lessonId: String(installingDroid.id) }),
    });
    expect(response.status).toBe(200);

    // Bob's progress should still exist
    const remaining = testDb.select().from(progress).all();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].userId).toBe(bob.id);
  });
});
