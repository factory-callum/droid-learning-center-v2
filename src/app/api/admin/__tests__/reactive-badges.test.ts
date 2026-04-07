/**
 * @vitest-environment node
 *
 * Tests for reactive badge/progress updates when content is published or removed.
 *
 * Scenarios tested:
 *  1. Publishing new lesson in completed track → badge reverts (6/6 → 6/7)
 *  2. Droid Whisperer reverts when any track badge reverts
 *  3. Unpublishing a completed lesson → progress entries cleaned up, badge recomputes
 *  4. Deleting a lesson → progress cascade-deleted
 *  5. User completes new lesson → badge re-earns
 *  6. Multiple users affected by publish/unpublish
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { eq, and, count } from "drizzle-orm";
import * as schema from "@/db/schema";
import { NextRequest } from "next/server";

const { users, tracks, lessons, progress } = schema;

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

// Mock auth — will be set to admin for publish/unpublish calls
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

// Mock requireAuth — will be set per-user for badge/progress calls
let mockAuthResult: {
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
  requireAuth: vi.fn(async () => mockAuthResult),
  createSession: vi.fn(() => "test-session-token"),
}));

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

// Import route handlers after mocks
import { POST as publishLesson } from "../lessons/[id]/publish/route";
import { POST as unpublishLesson } from "../lessons/[id]/unpublish/route";
import { POST as unpublishTrack } from "../tracks/[id]/unpublish/route";
import { GET as badgesGET } from "../../badges/route";

function createRequest(url: string, method = "POST"): NextRequest {
  return new NextRequest(`http://localhost:3100${url}`, {
    method,
    headers: { "Content-Type": "application/json" },
  });
}

function markLessonsComplete(userId: number, lessonIds: number[]) {
  for (const lessonId of lessonIds) {
    testDb.insert(progress).values({ userId, lessonId }).run();
  }
}

function setAdminAuth() {
  mockAdminResult = {
    session: {
      user: { id: 1, name: "Admin", email: "admin@factory.ai", isAdmin: true },
      sessionId: "admin-session",
    },
    error: null,
  };
}

function setUserAuth(userId: number) {
  mockAuthResult = {
    session: {
      user: { id: userId, name: "User", email: "user@example.com", isAdmin: false },
      sessionId: "user-session",
    },
    error: null,
  };
}

/**
 * Seed a scenario with 3 published tracks (2+2+1 lessons = 5 total published)
 * to match the existing badge test setup, plus an admin user.
 */
function seedThreeTrackScenario() {
  testDb.insert(users).values([
    { name: "Admin", email: "admin@factory.ai", isAdmin: true },
    { name: "Alice", email: "alice@example.com", isAdmin: false },
    { name: "Bob", email: "bob@example.com", isAdmin: false },
  ]).run();

  testDb.insert(tracks).values([
    { slug: "first-session", title: "First Session", description: "Getting started", requiresAuth: false, order: 1, status: "published" },
    { slug: "project-setup", title: "Project Setup", description: "Setting up", requiresAuth: false, order: 2, status: "published" },
    { slug: "daily-workflow", title: "Daily Workflow", description: "Daily workflow", requiresAuth: true, order: 3, status: "published" },
  ]).run();

  const allTracks = testDb.select().from(tracks).all();
  const t1 = allTracks.find((t) => t.slug === "first-session")!.id;
  const t2 = allTracks.find((t) => t.slug === "project-setup")!.id;
  const t3 = allTracks.find((t) => t.slug === "daily-workflow")!.id;

  testDb.insert(lessons).values([
    { slug: "installing-droid", title: "Installing Droid", trackId: t1, duration: 4, order: 1, status: "published" },
    { slug: "ui-tour", title: "UI Tour", trackId: t1, duration: 4, order: 2, status: "published" },
    { slug: "agents-md", title: "AGENTS.md", trackId: t2, duration: 4, order: 1, status: "published" },
    { slug: "choosing-models", title: "Choosing Models", trackId: t2, duration: 4, order: 2, status: "published" },
    { slug: "effective-prompting", title: "Effective Prompting", trackId: t3, duration: 4, order: 1, status: "published" },
  ]).run();

  return {
    trackIds: { t1, t2, t3 },
    lessonIds: testDb.select().from(lessons).all(),
  };
}

describe("Reactive badges on publish/unpublish", () => {
  beforeEach(() => {
    const result = createTestDb();
    testDb = result.db;
    testSqlite = result.sqlite;
    mockCookieStore = {};
  });

  afterEach(() => {
    testSqlite.close();
  });

  // -------------------------------------------------------------------------
  // Publishing a new lesson in a completed track → badge reverts
  // -------------------------------------------------------------------------
  describe("Publishing new lesson reverts badge", () => {
    it("user's badge reverts from earned to unearned when new lesson published in completed track", async () => {
      const { trackIds, lessonIds } = seedThreeTrackScenario();
      const alice = testDb.select().from(users).where(eq(users.email, "alice@example.com")).get()!;

      // Alice completes all 5 published lessons → all badges earned
      const publishedLessons = lessonIds.filter((l) => l.status === "published");
      markLessonsComplete(alice.id, publishedLessons.map((l) => l.id));

      // Verify badges are all earned before publish
      setUserAuth(alice.id);
      const beforeRes = await badgesGET(new Request("http://localhost:3100/api/badges"));
      const beforeData = await beforeRes.json();
      expect(beforeData.trackBadges["first-session"]).toBe(true);
      expect(beforeData.droidWhisperer).toBe(true);
      expect(beforeData.totalCompleted).toBe(5);
      expect(beforeData.totalLessons).toBe(5);

      // Admin publishes a new lesson in first-session track
      testDb.insert(lessons).values({
        slug: "new-lesson",
        title: "New Lesson",
        trackId: trackIds.t1,
        duration: 5,
        order: 3,
        status: "draft",
      }).run();
      const newLesson = testDb.select().from(lessons).where(eq(lessons.slug, "new-lesson")).get()!;

      setAdminAuth();
      const publishRes = await publishLesson(
        createRequest(`/api/admin/lessons/${newLesson.id}/publish`),
        { params: Promise.resolve({ id: String(newLesson.id) }) },
      );
      expect(publishRes.status).toBe(200);
      const publishData = await publishRes.json();
      expect(publishData.status).toBe("published");

      // Now check Alice's badges — first-session badge should be reverted
      setUserAuth(alice.id);
      const afterRes = await badgesGET(new Request("http://localhost:3100/api/badges"));
      const afterData = await afterRes.json();
      expect(afterData.trackBadges["first-session"]).toBe(false); // 2/3, not 2/2
      expect(afterData.droidWhisperer).toBe(false); // also reverted
      expect(afterData.totalCompleted).toBe(5); // still completed 5
      expect(afterData.totalLessons).toBe(6); // but total is now 6
    });

    it("progress count shows X/(X+1) after publishing", async () => {
      const { trackIds, lessonIds } = seedThreeTrackScenario();
      const alice = testDb.select().from(users).where(eq(users.email, "alice@example.com")).get()!;

      // Alice completes first-session lessons (2/2)
      const firstSessionLessons = lessonIds.filter(
        (l) => l.slug === "installing-droid" || l.slug === "ui-tour"
      );
      markLessonsComplete(alice.id, firstSessionLessons.map((l) => l.id));

      // Before: total first-session published = 2, completed = 2
      setUserAuth(alice.id);
      const beforeRes = await badgesGET(new Request("http://localhost:3100/api/badges"));
      const beforeData = await beforeRes.json();
      expect(beforeData.trackBadges["first-session"]).toBe(true);

      // Publish new lesson in first-session
      testDb.insert(lessons).values({
        slug: "keyboard-shortcuts",
        title: "Keyboard Shortcuts",
        trackId: trackIds.t1,
        duration: 3,
        order: 3,
        status: "draft",
      }).run();
      const newLesson = testDb.select().from(lessons).where(eq(lessons.slug, "keyboard-shortcuts")).get()!;

      setAdminAuth();
      await publishLesson(
        createRequest(`/api/admin/lessons/${newLesson.id}/publish`),
        { params: Promise.resolve({ id: String(newLesson.id) }) },
      );

      // After: total = 3, completed = 2 → 2/3, badge not earned
      setUserAuth(alice.id);
      const afterRes = await badgesGET(new Request("http://localhost:3100/api/badges"));
      const afterData = await afterRes.json();
      expect(afterData.trackBadges["first-session"]).toBe(false);
      expect(afterData.totalCompleted).toBe(2);
      // total should have increased: project-setup(2) + first-session(3) + daily-workflow(1) = 6
      expect(afterData.totalLessons).toBe(6);
    });

    it("multiple users' badges revert when new lesson is published", async () => {
      const { trackIds, lessonIds } = seedThreeTrackScenario();
      const alice = testDb.select().from(users).where(eq(users.email, "alice@example.com")).get()!;
      const bob = testDb.select().from(users).where(eq(users.email, "bob@example.com")).get()!;

      // Both complete first-session track
      const firstSessionLessons = lessonIds.filter(
        (l) => l.slug === "installing-droid" || l.slug === "ui-tour"
      );
      markLessonsComplete(alice.id, firstSessionLessons.map((l) => l.id));
      markLessonsComplete(bob.id, firstSessionLessons.map((l) => l.id));

      // Publish new lesson
      testDb.insert(lessons).values({
        slug: "new-lesson",
        title: "New Lesson",
        trackId: trackIds.t1,
        duration: 5,
        order: 3,
        status: "draft",
      }).run();
      const newLesson = testDb.select().from(lessons).where(eq(lessons.slug, "new-lesson")).get()!;
      setAdminAuth();
      await publishLesson(
        createRequest(`/api/admin/lessons/${newLesson.id}/publish`),
        { params: Promise.resolve({ id: String(newLesson.id) }) },
      );

      // Both users' badges should be reverted
      setUserAuth(alice.id);
      const aliceRes = await badgesGET(new Request("http://localhost:3100/api/badges"));
      const aliceData = await aliceRes.json();
      expect(aliceData.trackBadges["first-session"]).toBe(false);

      setUserAuth(bob.id);
      const bobRes = await badgesGET(new Request("http://localhost:3100/api/badges"));
      const bobData = await bobRes.json();
      expect(bobData.trackBadges["first-session"]).toBe(false);
    });
  });

  // -------------------------------------------------------------------------
  // Unpublishing a completed lesson → progress cleanup + badge recompute
  // -------------------------------------------------------------------------
  describe("Unpublishing a completed lesson cleans up progress", () => {
    it("unpublishing a lesson removes progress entries for that lesson", async () => {
      const { lessonIds } = seedThreeTrackScenario();
      const alice = testDb.select().from(users).where(eq(users.email, "alice@example.com")).get()!;

      // Alice completes first-session lessons
      const installingDroid = lessonIds.find((l) => l.slug === "installing-droid")!;
      const uiTour = lessonIds.find((l) => l.slug === "ui-tour")!;
      markLessonsComplete(alice.id, [installingDroid.id, uiTour.id]);

      // Verify 2 progress entries exist
      const beforeCount = testDb
        .select({ count: count() })
        .from(progress)
        .where(eq(progress.userId, alice.id))
        .get();
      expect(beforeCount?.count).toBe(2);

      // Admin unpublishes "installing-droid"
      setAdminAuth();
      const res = await unpublishLesson(
        createRequest(`/api/admin/lessons/${installingDroid.id}/unpublish`),
        { params: Promise.resolve({ id: String(installingDroid.id) }) },
      );
      expect(res.status).toBe(200);

      // Progress entry for the unpublished lesson should be removed
      const afterCount = testDb
        .select({ count: count() })
        .from(progress)
        .where(and(eq(progress.userId, alice.id), eq(progress.lessonId, installingDroid.id)))
        .get();
      expect(afterCount?.count).toBe(0);

      // The other progress entry should remain
      const remainingCount = testDb
        .select({ count: count() })
        .from(progress)
        .where(eq(progress.userId, alice.id))
        .get();
      expect(remainingCount?.count).toBe(1);
    });

    it("unpublishing cleans up progress for multiple users", async () => {
      const { lessonIds } = seedThreeTrackScenario();
      const alice = testDb.select().from(users).where(eq(users.email, "alice@example.com")).get()!;
      const bob = testDb.select().from(users).where(eq(users.email, "bob@example.com")).get()!;

      const installingDroid = lessonIds.find((l) => l.slug === "installing-droid")!;
      markLessonsComplete(alice.id, [installingDroid.id]);
      markLessonsComplete(bob.id, [installingDroid.id]);

      // Both have progress entries
      const beforeCount = testDb
        .select({ count: count() })
        .from(progress)
        .where(eq(progress.lessonId, installingDroid.id))
        .get();
      expect(beforeCount?.count).toBe(2);

      // Unpublish
      setAdminAuth();
      await unpublishLesson(
        createRequest(`/api/admin/lessons/${installingDroid.id}/unpublish`),
        { params: Promise.resolve({ id: String(installingDroid.id) }) },
      );

      // Both progress entries should be removed
      const afterCount = testDb
        .select({ count: count() })
        .from(progress)
        .where(eq(progress.lessonId, installingDroid.id))
        .get();
      expect(afterCount?.count).toBe(0);
    });

    it("badge recomputes correctly after unpublishing a completed lesson", async () => {
      const { lessonIds } = seedThreeTrackScenario();
      const alice = testDb.select().from(users).where(eq(users.email, "alice@example.com")).get()!;

      // Alice completes all 5 published lessons
      const publishedLessons = lessonIds.filter((l) => l.status === "published");
      markLessonsComplete(alice.id, publishedLessons.map((l) => l.id));

      // Verify all badges earned
      setUserAuth(alice.id);
      const beforeRes = await badgesGET(new Request("http://localhost:3100/api/badges"));
      const beforeData = await beforeRes.json();
      expect(beforeData.trackBadges["first-session"]).toBe(true);
      expect(beforeData.droidWhisperer).toBe(true);

      // Unpublish one lesson from first-session
      const installingDroid = lessonIds.find((l) => l.slug === "installing-droid")!;
      setAdminAuth();
      await unpublishLesson(
        createRequest(`/api/admin/lessons/${installingDroid.id}/unpublish`),
        { params: Promise.resolve({ id: String(installingDroid.id) }) },
      );

      // Badge should still be earned (1/1 remaining published in first-session)
      // since unpublish removed progress AND the lesson from the total
      setUserAuth(alice.id);
      const afterRes = await badgesGET(new Request("http://localhost:3100/api/badges"));
      const afterData = await afterRes.json();
      // first-session now has 1 published lesson, user completed 1 (ui-tour)
      // Progress for installing-droid was cleaned up
      expect(afterData.trackBadges["first-session"]).toBe(true);
      expect(afterData.totalLessons).toBe(4); // was 5, now 4
      expect(afterData.totalCompleted).toBe(4); // was 5, installing-droid progress cleaned
    });
  });

  // -------------------------------------------------------------------------
  // User re-earns badge after completing new lesson
  // -------------------------------------------------------------------------
  describe("User completes new lesson → badge re-earns", () => {
    it("badge re-earns when user completes the newly published lesson", async () => {
      const { trackIds, lessonIds } = seedThreeTrackScenario();
      const alice = testDb.select().from(users).where(eq(users.email, "alice@example.com")).get()!;

      // Alice completes all first-session lessons (2/2)
      const firstSessionLessons = lessonIds.filter(
        (l) => l.slug === "installing-droid" || l.slug === "ui-tour"
      );
      markLessonsComplete(alice.id, firstSessionLessons.map((l) => l.id));

      // Verify badge earned
      setUserAuth(alice.id);
      let res = await badgesGET(new Request("http://localhost:3100/api/badges"));
      let data = await res.json();
      expect(data.trackBadges["first-session"]).toBe(true);

      // Publish new lesson → badge reverts
      testDb.insert(lessons).values({
        slug: "new-lesson",
        title: "New Lesson",
        trackId: trackIds.t1,
        duration: 5,
        order: 3,
        status: "draft",
      }).run();
      const newLesson = testDb.select().from(lessons).where(eq(lessons.slug, "new-lesson")).get()!;
      setAdminAuth();
      await publishLesson(
        createRequest(`/api/admin/lessons/${newLesson.id}/publish`),
        { params: Promise.resolve({ id: String(newLesson.id) }) },
      );

      setUserAuth(alice.id);
      res = await badgesGET(new Request("http://localhost:3100/api/badges"));
      data = await res.json();
      expect(data.trackBadges["first-session"]).toBe(false); // 2/3

      // Alice completes the new lesson → badge re-earned (3/3)
      markLessonsComplete(alice.id, [newLesson.id]);

      res = await badgesGET(new Request("http://localhost:3100/api/badges"));
      data = await res.json();
      expect(data.trackBadges["first-session"]).toBe(true); // 3/3
    });

    it("Droid Whisperer re-earns when all tracks completed again", async () => {
      const { trackIds, lessonIds } = seedThreeTrackScenario();
      const alice = testDb.select().from(users).where(eq(users.email, "alice@example.com")).get()!;

      // Complete all 5 lessons
      const publishedLessons = lessonIds.filter((l) => l.status === "published");
      markLessonsComplete(alice.id, publishedLessons.map((l) => l.id));

      // Verify Droid Whisperer earned
      setUserAuth(alice.id);
      let res = await badgesGET(new Request("http://localhost:3100/api/badges"));
      let data = await res.json();
      expect(data.droidWhisperer).toBe(true);

      // Publish new lesson → Droid Whisperer reverts
      testDb.insert(lessons).values({
        slug: "new-lesson",
        title: "New Lesson",
        trackId: trackIds.t1,
        duration: 5,
        order: 3,
        status: "draft",
      }).run();
      const newLesson = testDb.select().from(lessons).where(eq(lessons.slug, "new-lesson")).get()!;
      setAdminAuth();
      await publishLesson(
        createRequest(`/api/admin/lessons/${newLesson.id}/publish`),
        { params: Promise.resolve({ id: String(newLesson.id) }) },
      );

      setUserAuth(alice.id);
      res = await badgesGET(new Request("http://localhost:3100/api/badges"));
      data = await res.json();
      expect(data.droidWhisperer).toBe(false);

      // Complete new lesson → Droid Whisperer re-earns
      markLessonsComplete(alice.id, [newLesson.id]);
      res = await badgesGET(new Request("http://localhost:3100/api/badges"));
      data = await res.json();
      expect(data.droidWhisperer).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  // Lesson deletion cascades progress
  // -------------------------------------------------------------------------
  describe("Lesson deletion cascades progress", () => {
    it("deleting a lesson cascade-deletes its progress entries", () => {
      seedThreeTrackScenario();
      const alice = testDb.select().from(users).where(eq(users.email, "alice@example.com")).get()!;
      const installingDroid = testDb.select().from(lessons).where(eq(lessons.slug, "installing-droid")).get()!;

      markLessonsComplete(alice.id, [installingDroid.id]);

      // Verify progress exists
      const before = testDb
        .select({ count: count() })
        .from(progress)
        .where(eq(progress.lessonId, installingDroid.id))
        .get();
      expect(before?.count).toBe(1);

      // Delete the lesson directly
      testDb.delete(lessons).where(eq(lessons.id, installingDroid.id)).run();

      // Progress should be cascade-deleted
      const after = testDb
        .select({ count: count() })
        .from(progress)
        .where(eq(progress.lessonId, installingDroid.id))
        .get();
      expect(after?.count).toBe(0);
    });
  });

  // -------------------------------------------------------------------------
  // Unpublishing a lesson that no user has completed
  // -------------------------------------------------------------------------
  describe("Edge cases", () => {
    it("unpublishing a lesson with no progress entries works without error", async () => {
      seedThreeTrackScenario();
      const lesson = testDb.select().from(lessons).where(eq(lessons.slug, "installing-droid")).get()!;

      setAdminAuth();
      const res = await unpublishLesson(
        createRequest(`/api/admin/lessons/${lesson.id}/unpublish`),
        { params: Promise.resolve({ id: String(lesson.id) }) },
      );
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe("draft");
    });

    it("publishing a lesson that was unpublished and had progress cleaned does not restore progress", async () => {
      const { lessonIds } = seedThreeTrackScenario();
      const alice = testDb.select().from(users).where(eq(users.email, "alice@example.com")).get()!;

      const installingDroid = lessonIds.find((l) => l.slug === "installing-droid")!;
      markLessonsComplete(alice.id, [installingDroid.id]);

      // Unpublish → cleans up progress
      setAdminAuth();
      await unpublishLesson(
        createRequest(`/api/admin/lessons/${installingDroid.id}/unpublish`),
        { params: Promise.resolve({ id: String(installingDroid.id) }) },
      );

      // Verify progress cleaned
      const cleaned = testDb
        .select({ count: count() })
        .from(progress)
        .where(and(eq(progress.userId, alice.id), eq(progress.lessonId, installingDroid.id)))
        .get();
      expect(cleaned?.count).toBe(0);

      // Re-publish
      await publishLesson(
        createRequest(`/api/admin/lessons/${installingDroid.id}/publish`),
        { params: Promise.resolve({ id: String(installingDroid.id) }) },
      );

      // Progress should still be 0 — user needs to re-complete
      const afterRepublish = testDb
        .select({ count: count() })
        .from(progress)
        .where(and(eq(progress.userId, alice.id), eq(progress.lessonId, installingDroid.id)))
        .get();
      expect(afterRepublish?.count).toBe(0);
    });

    it("unpublishing a track cleans up progress for all its lessons", async () => {
      const { trackIds, lessonIds } = seedThreeTrackScenario();
      const alice = testDb.select().from(users).where(eq(users.email, "alice@example.com")).get()!;

      // Alice completes first-session lessons (2 lessons)
      const firstSessionLessons = lessonIds.filter(
        (l) => l.slug === "installing-droid" || l.slug === "ui-tour"
      );
      markLessonsComplete(alice.id, firstSessionLessons.map((l) => l.id));

      // Verify progress entries exist
      const beforeCount = testDb
        .select({ count: count() })
        .from(progress)
        .where(eq(progress.userId, alice.id))
        .get();
      expect(beforeCount?.count).toBe(2);

      // Unpublish the entire first-session track
      setAdminAuth();
      const res = await unpublishTrack(
        createRequest(`/api/admin/tracks/${trackIds.t1}/unpublish`),
        { params: Promise.resolve({ id: String(trackIds.t1) }) },
      );
      expect(res.status).toBe(200);

      // All progress entries for first-session lessons should be removed
      const afterCount = testDb
        .select({ count: count() })
        .from(progress)
        .where(eq(progress.userId, alice.id))
        .get();
      expect(afterCount?.count).toBe(0);
    });
  });
});
