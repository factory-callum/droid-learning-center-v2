import { describe, it, expect, beforeEach, afterEach } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { eq } from "drizzle-orm";
import * as schema from "../schema";

const { users, sessions, tracks, lessons, lessonQuizzes, progress } = schema;

function createTestDb() {
  const sqlite = new Database(":memory:");
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });

  // Create tables via raw SQL matching our schema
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

describe("database schema", () => {
  let db: ReturnType<typeof createTestDb>["db"];
  let sqlite: Database.Database;

  beforeEach(() => {
    const result = createTestDb();
    db = result.db;
    sqlite = result.sqlite;
  });

  afterEach(() => {
    sqlite.close();
  });

  describe("users table", () => {
    it("creates a user with default isAdmin=false", () => {
      db.insert(users)
        .values({ name: "Alice", email: "alice@example.com" })
        .run();

      const result = db.select().from(users).all();
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe("Alice");
      expect(result[0].email).toBe("alice@example.com");
      expect(result[0].isAdmin).toBe(false);
      expect(result[0].passwordHash).toBeNull();
      expect(result[0].createdAt).toBeTruthy();
    });

    it("creates an admin user with isAdmin=true", () => {
      db.insert(users)
        .values({ name: "Admin", email: "admin@factory.ai", isAdmin: true })
        .run();

      const result = db
        .select()
        .from(users)
        .where(eq(users.email, "admin@factory.ai"))
        .all();
      expect(result[0].isAdmin).toBe(true);
    });

    it("enforces unique email constraint", () => {
      db.insert(users)
        .values({ name: "Alice", email: "alice@example.com" })
        .run();

      expect(() => {
        db.insert(users)
          .values({ name: "Alice2", email: "alice@example.com" })
          .run();
      }).toThrow();
    });

    it("allows nullable passwordHash", () => {
      db.insert(users)
        .values({
          name: "Bob",
          email: "bob@example.com",
          passwordHash: "hashed_pw",
        })
        .run();

      const result = db
        .select()
        .from(users)
        .where(eq(users.email, "bob@example.com"))
        .all();
      expect(result[0].passwordHash).toBe("hashed_pw");
    });
  });

  describe("sessions table", () => {
    it("creates a session linked to a user", () => {
      db.insert(users)
        .values({ name: "Alice", email: "alice@example.com" })
        .run();
      const user = db.select().from(users).all()[0];

      db.insert(sessions)
        .values({
          id: "test-token-123",
          userId: user.id,
          expiresAt: "2025-12-31T23:59:59Z",
        })
        .run();

      const result = db.select().from(sessions).all();
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("test-token-123");
      expect(result[0].userId).toBe(user.id);
      expect(result[0].expiresAt).toBe("2025-12-31T23:59:59Z");
    });

    it("cascades deletion when user is deleted", () => {
      db.insert(users)
        .values({ name: "Alice", email: "alice@example.com" })
        .run();
      const user = db.select().from(users).all()[0];

      db.insert(sessions)
        .values({
          id: "token-1",
          userId: user.id,
          expiresAt: "2025-12-31T23:59:59Z",
        })
        .run();

      db.delete(users).where(eq(users.id, user.id)).run();
      const result = db.select().from(sessions).all();
      expect(result).toHaveLength(0);
    });
  });

  describe("tracks table", () => {
    it("creates a track with all fields", () => {
      db.insert(tracks)
        .values({
          slug: "first-session",
          title: "First Session",
          description: "Getting started with Droid",
          requiresAuth: false,
          order: 1,
          status: "published",
        })
        .run();

      const result = db.select().from(tracks).all();
      expect(result).toHaveLength(1);
      expect(result[0].slug).toBe("first-session");
      expect(result[0].title).toBe("First Session");
      expect(result[0].requiresAuth).toBe(false);
      expect(result[0].order).toBe(1);
      expect(result[0].status).toBe("published");
      expect(result[0].createdAt).toBeTruthy();
      expect(result[0].updatedAt).toBeTruthy();
    });

    it("defaults status to draft", () => {
      db.insert(tracks)
        .values({
          slug: "test-track",
          title: "Test",
          description: "Test desc",
          order: 1,
        })
        .run();

      const result = db.select().from(tracks).all();
      expect(result[0].status).toBe("draft");
    });

    it("enforces unique slug constraint", () => {
      db.insert(tracks)
        .values({
          slug: "first-session",
          title: "First Session",
          description: "Desc",
          order: 1,
        })
        .run();

      expect(() => {
        db.insert(tracks)
          .values({
            slug: "first-session",
            title: "Duplicate",
            description: "Desc",
            order: 2,
          })
          .run();
      }).toThrow();
    });
  });

  describe("lessons table", () => {
    it("creates a lesson linked to a track", () => {
      db.insert(tracks)
        .values({
          slug: "first-session",
          title: "First Session",
          description: "Desc",
          order: 1,
        })
        .run();
      const track = db.select().from(tracks).all()[0];

      db.insert(lessons)
        .values({
          slug: "installing-droid",
          title: "Installing Droid",
          trackId: track.id,
          description: "How to install Droid",
          duration: 4,
          order: 1,
          content: '[]',
          status: "published",
        })
        .run();

      const result = db.select().from(lessons).all();
      expect(result).toHaveLength(1);
      expect(result[0].slug).toBe("installing-droid");
      expect(result[0].trackId).toBe(track.id);
      expect(result[0].duration).toBe(4);
      expect(result[0].status).toBe("published");
    });

    it("cascades deletion when track is deleted", () => {
      db.insert(tracks)
        .values({
          slug: "test-track",
          title: "Test",
          description: "Desc",
          order: 1,
        })
        .run();
      const track = db.select().from(tracks).all()[0];

      db.insert(lessons)
        .values({
          slug: "lesson-1",
          title: "Lesson 1",
          trackId: track.id,
          order: 1,
        })
        .run();

      db.delete(tracks).where(eq(tracks.id, track.id)).run();
      const result = db.select().from(lessons).all();
      expect(result).toHaveLength(0);
    });
  });

  describe("lesson_quizzes table", () => {
    it("creates a quiz linked to a lesson", () => {
      db.insert(tracks)
        .values({
          slug: "test-track",
          title: "Test",
          description: "Desc",
          order: 1,
        })
        .run();
      const track = db.select().from(tracks).all()[0];

      db.insert(lessons)
        .values({
          slug: "lesson-1",
          title: "Lesson 1",
          trackId: track.id,
          order: 1,
        })
        .run();
      const lesson = db.select().from(lessons).all()[0];

      db.insert(lessonQuizzes)
        .values({
          lessonId: lesson.id,
          question: "What is Droid?",
          options: JSON.stringify(["An AI agent", "A robot", "A phone", "A game"]),
          correctIndex: 0,
          explanation: "Droid is an AI coding agent by Factory.",
          order: 1,
        })
        .run();

      const result = db.select().from(lessonQuizzes).all();
      expect(result).toHaveLength(1);
      expect(result[0].question).toBe("What is Droid?");
      expect(JSON.parse(result[0].options)).toEqual([
        "An AI agent",
        "A robot",
        "A phone",
        "A game",
      ]);
      expect(result[0].correctIndex).toBe(0);
      expect(result[0].explanation).toBe(
        "Droid is an AI coding agent by Factory."
      );
    });

    it("cascades deletion when lesson is deleted", () => {
      db.insert(tracks)
        .values({
          slug: "test-track",
          title: "Test",
          description: "Desc",
          order: 1,
        })
        .run();
      const track = db.select().from(tracks).all()[0];

      db.insert(lessons)
        .values({
          slug: "lesson-1",
          title: "Lesson 1",
          trackId: track.id,
          order: 1,
        })
        .run();
      const lesson = db.select().from(lessons).all()[0];

      db.insert(lessonQuizzes)
        .values({
          lessonId: lesson.id,
          question: "Q?",
          options: "[]",
          correctIndex: 0,
          order: 1,
        })
        .run();

      db.delete(lessons).where(eq(lessons.id, lesson.id)).run();
      const result = db.select().from(lessonQuizzes).all();
      expect(result).toHaveLength(0);
    });
  });

  describe("progress table", () => {
    it("records lesson completion for a user", () => {
      db.insert(users)
        .values({ name: "Alice", email: "alice@example.com" })
        .run();
      const user = db.select().from(users).all()[0];

      db.insert(tracks)
        .values({
          slug: "test-track",
          title: "Test",
          description: "Desc",
          order: 1,
        })
        .run();
      const track = db.select().from(tracks).all()[0];

      db.insert(lessons)
        .values({
          slug: "lesson-1",
          title: "Lesson 1",
          trackId: track.id,
          order: 1,
        })
        .run();
      const lesson = db.select().from(lessons).all()[0];

      db.insert(progress)
        .values({ userId: user.id, lessonId: lesson.id })
        .run();

      const result = db.select().from(progress).all();
      expect(result).toHaveLength(1);
      expect(result[0].userId).toBe(user.id);
      expect(result[0].lessonId).toBe(lesson.id);
      expect(result[0].completedAt).toBeTruthy();
    });

    it("enforces unique constraint on userId + lessonId", () => {
      db.insert(users)
        .values({ name: "Alice", email: "alice@example.com" })
        .run();
      const user = db.select().from(users).all()[0];

      db.insert(tracks)
        .values({
          slug: "test-track",
          title: "Test",
          description: "Desc",
          order: 1,
        })
        .run();
      const track = db.select().from(tracks).all()[0];

      db.insert(lessons)
        .values({
          slug: "lesson-1",
          title: "Lesson 1",
          trackId: track.id,
          order: 1,
        })
        .run();
      const lesson = db.select().from(lessons).all()[0];

      db.insert(progress)
        .values({ userId: user.id, lessonId: lesson.id })
        .run();

      expect(() => {
        db.insert(progress)
          .values({ userId: user.id, lessonId: lesson.id })
          .run();
      }).toThrow();
    });

    it("cascades deletion when user is deleted", () => {
      db.insert(users)
        .values({ name: "Alice", email: "alice@example.com" })
        .run();
      const user = db.select().from(users).all()[0];

      db.insert(tracks)
        .values({
          slug: "test-track",
          title: "Test",
          description: "Desc",
          order: 1,
        })
        .run();
      const track = db.select().from(tracks).all()[0];

      db.insert(lessons)
        .values({
          slug: "lesson-1",
          title: "Lesson 1",
          trackId: track.id,
          order: 1,
        })
        .run();
      const lesson = db.select().from(lessons).all()[0];

      db.insert(progress)
        .values({ userId: user.id, lessonId: lesson.id })
        .run();

      db.delete(users).where(eq(users.id, user.id)).run();
      const result = db.select().from(progress).all();
      expect(result).toHaveLength(0);
    });

    it("cascades deletion when lesson is deleted", () => {
      db.insert(users)
        .values({ name: "Alice", email: "alice@example.com" })
        .run();
      const user = db.select().from(users).all()[0];

      db.insert(tracks)
        .values({
          slug: "test-track",
          title: "Test",
          description: "Desc",
          order: 1,
        })
        .run();
      const track = db.select().from(tracks).all()[0];

      db.insert(lessons)
        .values({
          slug: "lesson-1",
          title: "Lesson 1",
          trackId: track.id,
          order: 1,
        })
        .run();
      const lesson = db.select().from(lessons).all()[0];

      db.insert(progress)
        .values({ userId: user.id, lessonId: lesson.id })
        .run();

      db.delete(lessons).where(eq(lessons.id, lesson.id)).run();
      const result = db.select().from(progress).all();
      expect(result).toHaveLength(0);
    });
  });

  describe("barrel export", () => {
    it("exports all 6 table schemas", () => {
      expect(schema.users).toBeDefined();
      expect(schema.sessions).toBeDefined();
      expect(schema.tracks).toBeDefined();
      expect(schema.lessons).toBeDefined();
      expect(schema.lessonQuizzes).toBeDefined();
      expect(schema.progress).toBeDefined();
    });
  });
});
