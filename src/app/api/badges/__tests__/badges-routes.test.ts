import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { and, eq } from "drizzle-orm";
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
import { GET as badgesGET } from "../route";
import { createSession } from "@/lib/auth-middleware";

/**
 * Seed 3 tracks with known lesson counts for badge testing:
 *  - first-session: 2 published lessons
 *  - project-setup: 2 published lessons
 *  - daily-workflow: 1 published lesson
 * Total: 5 published lessons across 3 published tracks.
 */
function seedTestData() {
  testDb
    .insert(users)
    .values({ name: "Alice", email: "alice@example.com", isAdmin: false })
    .run();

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
      {
        slug: "daily-workflow",
        title: "Daily Workflow",
        description: "Your daily workflow",
        requiresAuth: true,
        order: 3,
        status: "published",
      },
      {
        slug: "draft-track",
        title: "Draft Track",
        description: "Not published",
        requiresAuth: false,
        order: 4,
        status: "draft",
      },
    ])
    .run();

  const allTracks = testDb.select().from(tracks).all();
  const firstSessionId = allTracks.find((t) => t.slug === "first-session")!.id;
  const projectSetupId = allTracks.find((t) => t.slug === "project-setup")!.id;
  const dailyWorkflowId = allTracks.find(
    (t) => t.slug === "daily-workflow"
  )!.id;
  const draftTrackId = allTracks.find((t) => t.slug === "draft-track")!.id;

  testDb
    .insert(lessons)
    .values([
      {
        slug: "installing-droid",
        title: "Installing Droid",
        trackId: firstSessionId,
        duration: 4,
        order: 1,
        status: "published",
      },
      {
        slug: "ui-tour",
        title: "UI Tour",
        trackId: firstSessionId,
        duration: 4,
        order: 2,
        status: "published",
      },
      {
        slug: "agents-md",
        title: "AGENTS.md",
        trackId: projectSetupId,
        duration: 4,
        order: 1,
        status: "published",
      },
      {
        slug: "choosing-models",
        title: "Choosing Models",
        trackId: projectSetupId,
        duration: 4,
        order: 2,
        status: "published",
      },
      {
        slug: "effective-prompting",
        title: "Effective Prompting",
        trackId: dailyWorkflowId,
        duration: 4,
        order: 1,
        status: "published",
      },
      // Draft lesson - should NOT count toward badges
      {
        slug: "draft-lesson",
        title: "Draft Lesson",
        trackId: firstSessionId,
        duration: 3,
        order: 3,
        status: "draft",
      },
      // Lesson in draft track - should NOT count at all
      {
        slug: "draft-track-lesson",
        title: "Draft Track Lesson",
        trackId: draftTrackId,
        duration: 5,
        order: 1,
        status: "published",
      },
    ])
    .run();
}

function authenticateUser(userId: number) {
  const token = createSession(userId);
  mockCookieStore["session"] = token;
  return token;
}

/** Helper to mark multiple lessons complete for a user */
function markLessonsComplete(userId: number, lessonIds: number[]) {
  for (const lessonId of lessonIds) {
    testDb.insert(progress).values({ userId, lessonId }).run();
  }
}

// ============================================================================
// GET /api/badges
// ============================================================================

describe("GET /api/badges", () => {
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
    const request = new Request("http://localhost:3100/api/badges");
    const response = await badgesGET(request);
    expect(response.status).toBe(401);

    const body = await response.json();
    expect(body.error).toBe("Unauthorized");
  });

  it("returns all badges locked with zero progress", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    const request = new Request("http://localhost:3100/api/badges");
    const response = await badgesGET(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.trackBadges["first-session"]).toBe(false);
    expect(body.trackBadges["project-setup"]).toBe(false);
    expect(body.trackBadges["daily-workflow"]).toBe(false);
    expect(body.droidWhisperer).toBe(false);
    expect(body.totalCompleted).toBe(0);
    expect(body.totalLessons).toBe(5); // only published lessons in published tracks
  });

  it("unlocks badge for a completed track", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    // Complete all lessons in first-session (2 published)
    const allLessons = testDb.select().from(lessons).all();
    const firstSessionLessons = allLessons.filter(
      (l) =>
        l.slug === "installing-droid" || l.slug === "ui-tour"
    );
    markLessonsComplete(
      user.id,
      firstSessionLessons.map((l) => l.id)
    );

    const request = new Request("http://localhost:3100/api/badges");
    const response = await badgesGET(request);
    const body = await response.json();

    expect(body.trackBadges["first-session"]).toBe(true);
    expect(body.trackBadges["project-setup"]).toBe(false);
    expect(body.trackBadges["daily-workflow"]).toBe(false);
    expect(body.droidWhisperer).toBe(false);
    expect(body.totalCompleted).toBe(2);
  });

  it("unlocks Droid Whisperer when all track badges are earned", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    // Complete ALL published lessons in all published tracks
    const allLessons = testDb.select().from(lessons).all();
    const publishedLessonIds = allLessons
      .filter(
        (l) =>
          l.status === "published" &&
          l.slug !== "draft-track-lesson" // in draft track
      )
      .map((l) => l.id);

    markLessonsComplete(user.id, publishedLessonIds);

    const request = new Request("http://localhost:3100/api/badges");
    const response = await badgesGET(request);
    const body = await response.json();

    expect(body.trackBadges["first-session"]).toBe(true);
    expect(body.trackBadges["project-setup"]).toBe(true);
    expect(body.trackBadges["daily-workflow"]).toBe(true);
    expect(body.droidWhisperer).toBe(true);
    expect(body.totalCompleted).toBe(5);
    expect(body.totalLessons).toBe(5);
  });

  it("reverts badge when a lesson is uncompleted", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    // Complete all published lessons
    const allLessons = testDb.select().from(lessons).all();
    const publishedLessons = allLessons.filter(
      (l) =>
        l.status === "published" && l.slug !== "draft-track-lesson"
    );
    markLessonsComplete(
      user.id,
      publishedLessons.map((l) => l.id)
    );

    // Now remove one lesson from first-session
    const installingDroid = allLessons.find(
      (l) => l.slug === "installing-droid"
    )!;
    testDb
      .delete(progress)
      .where(
        and(
          eq(progress.userId, user.id),
          eq(progress.lessonId, installingDroid.id)
        )
      )
      .run();

    const request = new Request("http://localhost:3100/api/badges");
    const response = await badgesGET(request);
    const body = await response.json();

    expect(body.trackBadges["first-session"]).toBe(false); // badge reverted
    expect(body.trackBadges["project-setup"]).toBe(true); // still complete
    expect(body.trackBadges["daily-workflow"]).toBe(true); // still complete
    expect(body.droidWhisperer).toBe(false); // also reverted
    expect(body.totalCompleted).toBe(4);
  });

  it("does not include draft tracks in badge computation", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    const request = new Request("http://localhost:3100/api/badges");
    const response = await badgesGET(request);
    const body = await response.json();

    // draft-track should NOT appear in trackBadges
    expect(body.trackBadges["draft-track"]).toBeUndefined();
    // Only 3 published tracks
    expect(Object.keys(body.trackBadges)).toHaveLength(3);
  });

  it("does not count draft lessons toward track total", async () => {
    seedTestData();
    const user = testDb.select().from(users).all()[0];
    authenticateUser(user.id);

    // Complete all published first-session lessons (2 published, 1 draft)
    const allLessons = testDb.select().from(lessons).all();
    const firstSessionPublished = allLessons.filter(
      (l) =>
        (l.slug === "installing-droid" || l.slug === "ui-tour")
    );
    markLessonsComplete(
      user.id,
      firstSessionPublished.map((l) => l.id)
    );

    const request = new Request("http://localhost:3100/api/badges");
    const response = await badgesGET(request);
    const body = await response.json();

    // First session badge should be earned (2/2 published)
    expect(body.trackBadges["first-session"]).toBe(true);
  });
});
