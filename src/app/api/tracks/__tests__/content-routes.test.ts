import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/db/schema";

const { users, tracks, lessons, lessonQuizzes } = schema;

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

// We need to mock the db module and next/headers before importing route handlers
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

// Import route handlers after mocks
import { GET as tracksGET } from "../route";
import { GET as trackBySlugGET } from "../../tracks/[slug]/route";
import { GET as lessonGET } from "../../lessons/[trackSlug]/[lessonSlug]/route";
import { GET as statsGET } from "../../stats/route";
import { createSession } from "@/lib/auth-middleware";

/**
 * Helper to seed test data.
 */
function seedTestData() {
  // Insert tracks
  testDb
    .insert(tracks)
    .values([
      {
        slug: "first-session",
        title: "First Session",
        description: "Getting started with Droid",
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
        description: "Your daily development workflow",
        requiresAuth: true,
        order: 3,
        status: "published",
      },
      {
        slug: "draft-track",
        title: "Draft Track",
        description: "This is a draft track",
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
        content: JSON.stringify([
          { type: "paragraph", text: "Welcome to the lesson." },
          { type: "heading", level: 2, text: "Installation" },
          { type: "code", language: "bash", code: "npm install droid" },
        ]),
        status: "published",
      },
      {
        slug: "login-and-ui-tour",
        title: "Login & UI Tour",
        trackId: firstSessionId,
        description: "Learn the UI",
        duration: 4,
        order: 2,
        content: JSON.stringify([{ type: "paragraph", text: "UI tour." }]),
        status: "published",
      },
      {
        slug: "draft-lesson",
        title: "Draft Lesson",
        trackId: firstSessionId,
        description: "A draft lesson",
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
        description: "Understanding AGENTS.md",
        duration: 4,
        order: 1,
        content: JSON.stringify([
          { type: "paragraph", text: "AGENTS.md intro." },
        ]),
        status: "published",
      },
    ])
    .run();

  // Insert a lesson in daily-workflow
  testDb
    .insert(lessons)
    .values([
      {
        slug: "effective-prompting",
        title: "Effective Prompting",
        trackId: dailyWorkflowId,
        description: "Learn prompting",
        duration: 4,
        order: 1,
        content: JSON.stringify([
          { type: "paragraph", text: "Prompting lesson." },
        ]),
        status: "published",
      },
    ])
    .run();

  // Insert a draft lesson in draft track
  testDb
    .insert(lessons)
    .values([
      {
        slug: "draft-track-lesson",
        title: "Draft Track Lesson",
        trackId: draftTrackId,
        description: "Lesson in draft track",
        duration: 5,
        order: 1,
        content: JSON.stringify([{ type: "paragraph", text: "Draft track." }]),
        status: "published",
      },
    ])
    .run();

  // Insert quizzes for installing-droid
  const allLessons = testDb.select().from(lessons).all();
  const installingDroidId = allLessons.find(
    (l) => l.slug === "installing-droid"
  )!.id;

  testDb
    .insert(lessonQuizzes)
    .values([
      {
        lessonId: installingDroidId,
        question: "What command installs Droid?",
        options: JSON.stringify([
          "npm install droid",
          "pip install droid",
          "brew install droid",
        ]),
        correctIndex: 0,
        explanation: "npm install droid is correct.",
        order: 1,
      },
      {
        lessonId: installingDroidId,
        question: "Which package manager?",
        options: JSON.stringify(["npm", "pip", "cargo"]),
        correctIndex: 0,
        explanation: "npm is the package manager.",
        order: 2,
      },
    ])
    .run();
}

// ============================================================================
// GET /api/tracks
// ============================================================================

describe("GET /api/tracks", () => {
  beforeEach(() => {
    const result = createTestDb();
    testDb = result.db;
    testSqlite = result.sqlite;
    mockCookieStore = {};
  });

  afterEach(() => {
    testSqlite.close();
  });

  it("returns published tracks with lesson counts ordered by track.order", async () => {
    seedTestData();

    const request = new Request("http://localhost:3100/api/tracks");
    const response = await tracksGET(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.tracks).toHaveLength(3); // draft-track excluded
    expect(body.tracks[0].slug).toBe("first-session");
    expect(body.tracks[0].title).toBe("First Session");
    expect(body.tracks[0].lessonCount).toBe(2); // draft lesson excluded
    expect(body.tracks[1].slug).toBe("project-setup");
    expect(body.tracks[1].lessonCount).toBe(1);
    expect(body.tracks[2].slug).toBe("daily-workflow");
    expect(body.tracks[2].lessonCount).toBe(1);
  });

  it("returns empty array when no published tracks exist", async () => {
    const request = new Request("http://localhost:3100/api/tracks");
    const response = await tracksGET(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.tracks).toHaveLength(0);
  });

  it("includes draft tracks when admin requests with includeDrafts=true", async () => {
    seedTestData();

    // Create admin user + session
    testDb
      .insert(users)
      .values({ name: "Admin", email: "admin@factory.ai", isAdmin: true })
      .run();
    const user = testDb.select().from(users).all()[0];
    const token = createSession(user.id);
    mockCookieStore["session"] = token;

    const request = new Request(
      "http://localhost:3100/api/tracks?includeDrafts=true"
    );
    const response = await tracksGET(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.tracks).toHaveLength(4); // includes draft-track
    const draftTrack = body.tracks.find(
      (t: { slug: string }) => t.slug === "draft-track"
    );
    expect(draftTrack).toBeTruthy();
  });

  it("excludes draft tracks for non-admin even with includeDrafts=true", async () => {
    seedTestData();

    // Create regular user + session
    testDb
      .insert(users)
      .values({ name: "Alice", email: "alice@example.com", isAdmin: false })
      .run();
    const user = testDb.select().from(users).all()[0];
    const token = createSession(user.id);
    mockCookieStore["session"] = token;

    const request = new Request(
      "http://localhost:3100/api/tracks?includeDrafts=true"
    );
    const response = await tracksGET(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.tracks).toHaveLength(3); // no draft tracks
  });

  it("includes track duration and description", async () => {
    seedTestData();

    const request = new Request("http://localhost:3100/api/tracks");
    const response = await tracksGET(request);
    const body = await response.json();

    expect(body.tracks[0].description).toBe("Getting started with Droid");
    expect(body.tracks[0].duration).toBeDefined();
    expect(typeof body.tracks[0].duration).toBe("number");
  });
});

// ============================================================================
// GET /api/tracks/[slug]
// ============================================================================

describe("GET /api/tracks/[slug]", () => {
  beforeEach(() => {
    const result = createTestDb();
    testDb = result.db;
    testSqlite = result.sqlite;
    mockCookieStore = {};
  });

  afterEach(() => {
    testSqlite.close();
  });

  it("returns track with published lessons ordered by lesson.order", async () => {
    seedTestData();

    const request = new Request(
      "http://localhost:3100/api/tracks/first-session"
    );
    const response = await trackBySlugGET(request, {
      params: Promise.resolve({ slug: "first-session" }),
    });
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.track.slug).toBe("first-session");
    expect(body.track.title).toBe("First Session");
    expect(body.track.lessons).toHaveLength(2); // draft excluded
    expect(body.track.lessons[0].slug).toBe("installing-droid");
    expect(body.track.lessons[0].order).toBe(1);
    expect(body.track.lessons[1].slug).toBe("login-and-ui-tour");
    expect(body.track.lessons[1].order).toBe(2);
  });

  it("returns 404 for nonexistent track", async () => {
    seedTestData();

    const request = new Request(
      "http://localhost:3100/api/tracks/nonexistent"
    );
    const response = await trackBySlugGET(request, {
      params: Promise.resolve({ slug: "nonexistent" }),
    });
    expect(response.status).toBe(404);

    const body = await response.json();
    expect(body.error).toBeTruthy();
  });

  it("returns 404 for draft track (public user)", async () => {
    seedTestData();

    const request = new Request(
      "http://localhost:3100/api/tracks/draft-track"
    );
    const response = await trackBySlugGET(request, {
      params: Promise.resolve({ slug: "draft-track" }),
    });
    expect(response.status).toBe(404);
  });

  it("returns draft track for admin with includeDrafts=true", async () => {
    seedTestData();

    testDb
      .insert(users)
      .values({ name: "Admin", email: "admin@factory.ai", isAdmin: true })
      .run();
    const user = testDb.select().from(users).all()[0];
    const token = createSession(user.id);
    mockCookieStore["session"] = token;

    const request = new Request(
      "http://localhost:3100/api/tracks/draft-track?includeDrafts=true"
    );
    const response = await trackBySlugGET(request, {
      params: Promise.resolve({ slug: "draft-track" }),
    });
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.track.slug).toBe("draft-track");
  });

  it("lessons include id, slug, title, description, duration, order", async () => {
    seedTestData();

    const request = new Request(
      "http://localhost:3100/api/tracks/first-session"
    );
    const response = await trackBySlugGET(request, {
      params: Promise.resolve({ slug: "first-session" }),
    });
    const body = await response.json();
    const lesson = body.track.lessons[0];

    expect(lesson.id).toBeDefined();
    expect(lesson.slug).toBe("installing-droid");
    expect(lesson.title).toBe("Installing Droid");
    expect(lesson.duration).toBe(4);
    expect(lesson.order).toBe(1);
  });
});

// ============================================================================
// GET /api/lessons/[trackSlug]/[lessonSlug]
// ============================================================================

describe("GET /api/lessons/[trackSlug]/[lessonSlug]", () => {
  beforeEach(() => {
    const result = createTestDb();
    testDb = result.db;
    testSqlite = result.sqlite;
    mockCookieStore = {};
  });

  afterEach(() => {
    testSqlite.close();
  });

  it("returns lesson with content JSON and quizzes", async () => {
    seedTestData();

    const request = new Request(
      "http://localhost:3100/api/lessons/first-session/installing-droid"
    );
    const response = await lessonGET(request, {
      params: Promise.resolve({
        trackSlug: "first-session",
        lessonSlug: "installing-droid",
      }),
    });
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.lesson.title).toBe("Installing Droid");
    expect(body.lesson.slug).toBe("installing-droid");

    // Content is JSON
    const content = body.lesson.content;
    expect(Array.isArray(content)).toBe(true);
    expect(content[0].type).toBe("paragraph");

    // Quizzes
    expect(body.lesson.quizzes).toHaveLength(2);
    expect(body.lesson.quizzes[0].question).toBe(
      "What command installs Droid?"
    );
    expect(body.lesson.quizzes[0].order).toBe(1);
    expect(body.lesson.quizzes[1].order).toBe(2);
  });

  it("returns track info with the lesson", async () => {
    seedTestData();

    const request = new Request(
      "http://localhost:3100/api/lessons/first-session/installing-droid"
    );
    const response = await lessonGET(request, {
      params: Promise.resolve({
        trackSlug: "first-session",
        lessonSlug: "installing-droid",
      }),
    });
    const body = await response.json();

    expect(body.lesson.track).toBeDefined();
    expect(body.lesson.track.slug).toBe("first-session");
    expect(body.lesson.track.title).toBe("First Session");
  });

  it("includes prev/next lesson slugs for navigation", async () => {
    seedTestData();

    // First lesson — no prev, has next
    const request1 = new Request(
      "http://localhost:3100/api/lessons/first-session/installing-droid"
    );
    const response1 = await lessonGET(request1, {
      params: Promise.resolve({
        trackSlug: "first-session",
        lessonSlug: "installing-droid",
      }),
    });
    const body1 = await response1.json();
    expect(body1.lesson.prevLesson).toBeNull();
    expect(body1.lesson.nextLesson).toBeDefined();
    expect(body1.lesson.nextLesson.slug).toBe("login-and-ui-tour");

    // Last published lesson — has prev, no next (draft excluded)
    const request2 = new Request(
      "http://localhost:3100/api/lessons/first-session/login-and-ui-tour"
    );
    const response2 = await lessonGET(request2, {
      params: Promise.resolve({
        trackSlug: "first-session",
        lessonSlug: "login-and-ui-tour",
      }),
    });
    const body2 = await response2.json();
    expect(body2.lesson.prevLesson).toBeDefined();
    expect(body2.lesson.prevLesson.slug).toBe("installing-droid");
    expect(body2.lesson.nextLesson).toBeNull();
  });

  it("returns 404 for nonexistent lesson", async () => {
    seedTestData();

    const request = new Request(
      "http://localhost:3100/api/lessons/first-session/nonexistent"
    );
    const response = await lessonGET(request, {
      params: Promise.resolve({
        trackSlug: "first-session",
        lessonSlug: "nonexistent",
      }),
    });
    expect(response.status).toBe(404);
  });

  it("returns 404 for nonexistent track", async () => {
    seedTestData();

    const request = new Request(
      "http://localhost:3100/api/lessons/nonexistent/installing-droid"
    );
    const response = await lessonGET(request, {
      params: Promise.resolve({
        trackSlug: "nonexistent",
        lessonSlug: "installing-droid",
      }),
    });
    expect(response.status).toBe(404);
  });

  it("returns 404 for draft lesson (public user)", async () => {
    seedTestData();

    const request = new Request(
      "http://localhost:3100/api/lessons/first-session/draft-lesson"
    );
    const response = await lessonGET(request, {
      params: Promise.resolve({
        trackSlug: "first-session",
        lessonSlug: "draft-lesson",
      }),
    });
    expect(response.status).toBe(404);
  });

  it("returns draft lesson for admin with includeDrafts=true", async () => {
    seedTestData();

    testDb
      .insert(users)
      .values({ name: "Admin", email: "admin@factory.ai", isAdmin: true })
      .run();
    const user = testDb.select().from(users).all()[0];
    const token = createSession(user.id);
    mockCookieStore["session"] = token;

    const request = new Request(
      "http://localhost:3100/api/lessons/first-session/draft-lesson?includeDrafts=true"
    );
    const response = await lessonGET(request, {
      params: Promise.resolve({
        trackSlug: "first-session",
        lessonSlug: "draft-lesson",
      }),
    });
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.lesson.slug).toBe("draft-lesson");
  });

  it("quiz options are parsed JSON arrays", async () => {
    seedTestData();

    const request = new Request(
      "http://localhost:3100/api/lessons/first-session/installing-droid"
    );
    const response = await lessonGET(request, {
      params: Promise.resolve({
        trackSlug: "first-session",
        lessonSlug: "installing-droid",
      }),
    });
    const body = await response.json();

    const quiz = body.lesson.quizzes[0];
    expect(Array.isArray(quiz.options)).toBe(true);
    expect(quiz.options).toEqual([
      "npm install droid",
      "pip install droid",
      "brew install droid",
    ]);
    expect(quiz.correctIndex).toBe(0);
    expect(quiz.explanation).toBe("npm install droid is correct.");
  });

  it("returns empty array for malformed quiz options JSON (no 500)", async () => {
    seedTestData();

    // Insert a quiz with malformed options JSON
    const allLessons = testDb.select().from(lessons).all();
    const loginLesson = allLessons.find(
      (l) => l.slug === "login-and-ui-tour"
    )!;

    testDb
      .insert(lessonQuizzes)
      .values({
        lessonId: loginLesson.id,
        question: "Broken quiz?",
        options: "not valid json{[",
        correctIndex: 0,
        explanation: "Should not crash.",
        order: 1,
      })
      .run();

    const request = new Request(
      "http://localhost:3100/api/lessons/first-session/login-and-ui-tour"
    );
    const response = await lessonGET(request, {
      params: Promise.resolve({
        trackSlug: "first-session",
        lessonSlug: "login-and-ui-tour",
      }),
    });

    // Must not crash — should return 200
    expect(response.status).toBe(200);

    const body = await response.json();
    const quiz = body.lesson.quizzes[0];
    expect(quiz.question).toBe("Broken quiz?");
    // Malformed options should default to empty array
    expect(quiz.options).toEqual([]);
  });
});

// ============================================================================
// GET /api/stats
// ============================================================================

describe("GET /api/stats", () => {
  beforeEach(() => {
    const result = createTestDb();
    testDb = result.db;
    testSqlite = result.sqlite;
    mockCookieStore = {};
  });

  afterEach(() => {
    testSqlite.close();
  });

  it("returns correct counts for published content", async () => {
    seedTestData();

    const request = new Request("http://localhost:3100/api/stats");
    const response = await statsGET(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.totalTracks).toBe(3); // draft track excluded
    expect(body.totalLessons).toBe(4); // draft lesson excluded
    expect(body.totalDurationMinutes).toBe(16); // 4+4+4+4=16 (only published lessons)
  });

  it("returns zeros when no content exists", async () => {
    const request = new Request("http://localhost:3100/api/stats");
    const response = await statsGET(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.totalTracks).toBe(0);
    expect(body.totalLessons).toBe(0);
    expect(body.totalDurationMinutes).toBe(0);
  });
});
