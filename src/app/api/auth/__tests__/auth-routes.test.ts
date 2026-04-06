import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/db/schema";

const { users, sessions } = schema;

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

// Import route handlers and middleware after mocks
import { POST as loginPOST } from "../login/route";
import { POST as ssoPOST } from "../sso/route";
import { POST as logoutPOST } from "../logout/route";
import { GET as meGET } from "../me/route";
import {
  getSession,
  requireAuth,
  requireAdmin,
  createSession,
  deleteSession,
  createSessionCookie,
  clearSessionCookie,
  sanitizeReturnUrl,
} from "@/lib/auth-middleware";

describe("auth middleware helpers", () => {
  beforeEach(() => {
    const result = createTestDb();
    testDb = result.db;
    testSqlite = result.sqlite;
    mockCookieStore = {};
  });

  afterEach(() => {
    testSqlite.close();
  });

  describe("sanitizeReturnUrl", () => {
    it("returns / for null", () => {
      expect(sanitizeReturnUrl(null)).toBe("/");
    });

    it("returns / for undefined", () => {
      expect(sanitizeReturnUrl(undefined)).toBe("/");
    });

    it("returns / for empty string", () => {
      expect(sanitizeReturnUrl("")).toBe("/");
    });

    it("allows relative paths starting with /", () => {
      expect(sanitizeReturnUrl("/tracks/first-session")).toBe(
        "/tracks/first-session"
      );
    });

    it("rejects absolute URLs", () => {
      expect(sanitizeReturnUrl("https://evil.com")).toBe("/");
    });

    it("rejects protocol-relative URLs", () => {
      expect(sanitizeReturnUrl("//evil.com")).toBe("/");
    });

    it("rejects URLs with other schemes", () => {
      expect(sanitizeReturnUrl("javascript:alert(1)")).toBe("/");
    });

    it("allows paths with query strings", () => {
      expect(sanitizeReturnUrl("/profile?tab=badges")).toBe(
        "/profile?tab=badges"
      );
    });
  });

  describe("createSession", () => {
    it("creates a session token for a user", () => {
      testDb
        .insert(users)
        .values({ name: "Alice", email: "alice@example.com" })
        .run();
      const user = testDb.select().from(users).all()[0];

      const token = createSession(user.id);
      expect(token).toBeTruthy();
      expect(typeof token).toBe("string");

      const session = testDb.select().from(sessions).all()[0];
      expect(session.id).toBe(token);
      expect(session.userId).toBe(user.id);
      expect(new Date(session.expiresAt).getTime()).toBeGreaterThan(Date.now());
    });
  });

  describe("deleteSession", () => {
    it("removes a session from the database", () => {
      testDb
        .insert(users)
        .values({ name: "Alice", email: "alice@example.com" })
        .run();
      const user = testDb.select().from(users).all()[0];

      const token = createSession(user.id);
      expect(testDb.select().from(sessions).all()).toHaveLength(1);

      deleteSession(token);
      expect(testDb.select().from(sessions).all()).toHaveLength(0);
    });
  });

  describe("createSessionCookie", () => {
    it("returns a valid cookie string with HttpOnly", () => {
      const cookie = createSessionCookie("test-token");
      expect(cookie).toContain("session=test-token");
      expect(cookie).toContain("HttpOnly");
      expect(cookie).toContain("Path=/");
      expect(cookie).toContain("SameSite=Lax");
      expect(cookie).toContain("Max-Age=");
    });
  });

  describe("clearSessionCookie", () => {
    it("returns a cookie string that clears the session", () => {
      const cookie = clearSessionCookie();
      expect(cookie).toContain("session=");
      expect(cookie).toContain("Max-Age=0");
      expect(cookie).toContain("HttpOnly");
    });
  });

  describe("getSession", () => {
    it("returns null when no cookie is set", async () => {
      const session = await getSession();
      expect(session).toBeNull();
    });

    it("returns null for an invalid token", async () => {
      mockCookieStore["session"] = "invalid-token";
      const session = await getSession();
      expect(session).toBeNull();
    });

    it("returns session data for a valid token", async () => {
      testDb
        .insert(users)
        .values({ name: "Alice", email: "alice@example.com" })
        .run();
      const user = testDb.select().from(users).all()[0];

      const token = createSession(user.id);
      mockCookieStore["session"] = token;

      const session = await getSession();
      expect(session).not.toBeNull();
      expect(session!.user.email).toBe("alice@example.com");
      expect(session!.user.name).toBe("Alice");
      expect(session!.user.isAdmin).toBe(false);
      expect(session!.sessionId).toBe(token);
    });

    it("returns null for an expired session", async () => {
      testDb
        .insert(users)
        .values({ name: "Alice", email: "alice@example.com" })
        .run();
      const user = testDb.select().from(users).all()[0];

      // Insert an already-expired session
      const token = crypto.randomUUID();
      const expiredAt = new Date(Date.now() - 1000).toISOString();
      testDb
        .insert(sessions)
        .values({ id: token, userId: user.id, expiresAt: expiredAt })
        .run();

      mockCookieStore["session"] = token;
      const session = await getSession();
      expect(session).toBeNull();
    });
  });

  describe("requireAuth", () => {
    it("returns 401 when no session exists", async () => {
      const result = await requireAuth();
      expect(result.error).not.toBeNull();
      const json = await result.error!.json();
      expect(result.error!.status).toBe(401);
      expect(json.error).toBe("Unauthorized");
    });

    it("returns session data when authenticated", async () => {
      testDb
        .insert(users)
        .values({ name: "Alice", email: "alice@example.com" })
        .run();
      const user = testDb.select().from(users).all()[0];

      const token = createSession(user.id);
      mockCookieStore["session"] = token;

      const result = await requireAuth();
      expect(result.error).toBeNull();
      expect(result.session!.user.email).toBe("alice@example.com");
    });
  });

  describe("requireAdmin", () => {
    it("returns 401 when no session exists", async () => {
      const result = await requireAdmin();
      expect(result.error).not.toBeNull();
      expect(result.error!.status).toBe(401);
    });

    it("returns 403 for non-admin users", async () => {
      testDb
        .insert(users)
        .values({ name: "Alice", email: "alice@example.com", isAdmin: false })
        .run();
      const user = testDb.select().from(users).all()[0];

      const token = createSession(user.id);
      mockCookieStore["session"] = token;

      const result = await requireAdmin();
      expect(result.error).not.toBeNull();
      expect(result.error!.status).toBe(403);
      const json = await result.error!.json();
      expect(json.error).toBe("Forbidden");
    });

    it("returns session data for admin users", async () => {
      testDb
        .insert(users)
        .values({ name: "Admin", email: "admin@factory.ai", isAdmin: true })
        .run();
      const user = testDb.select().from(users).all()[0];

      const token = createSession(user.id);
      mockCookieStore["session"] = token;

      const result = await requireAdmin();
      expect(result.error).toBeNull();
      expect(result.session!.user.isAdmin).toBe(true);
    });
  });
});

describe("POST /api/auth/login", () => {
  beforeEach(() => {
    const result = createTestDb();
    testDb = result.db;
    testSqlite = result.sqlite;
    mockCookieStore = {};
  });

  afterEach(() => {
    testSqlite.close();
  });

  it("creates a new user and session for unknown email", async () => {
    const request = new Request("http://localhost:3100/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "newuser@example.com" }),
    });

    const response = await loginPOST(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.user.email).toBe("newuser@example.com");
    expect(body.user.name).toBe("newuser");

    // Verify user was created in DB
    const dbUsers = testDb.select().from(users).all();
    expect(dbUsers).toHaveLength(1);
    expect(dbUsers[0].email).toBe("newuser@example.com");

    // Verify session was created
    const dbSessions = testDb.select().from(sessions).all();
    expect(dbSessions).toHaveLength(1);

    // Verify Set-Cookie header
    const setCookie = response.headers.get("Set-Cookie");
    expect(setCookie).toBeTruthy();
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("session=");
  });

  it("returns existing user for known email", async () => {
    testDb
      .insert(users)
      .values({ name: "Existing", email: "existing@example.com" })
      .run();

    const request = new Request("http://localhost:3100/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "existing@example.com" }),
    });

    const response = await loginPOST(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.user.email).toBe("existing@example.com");
    expect(body.user.name).toBe("Existing");

    // Should not create a duplicate user
    const dbUsers = testDb.select().from(users).all();
    expect(dbUsers).toHaveLength(1);
  });

  it("returns 400 for missing email", async () => {
    const request = new Request("http://localhost:3100/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    const response = await loginPOST(request);
    expect(response.status).toBe(400);

    const body = await response.json();
    expect(body.error).toBeTruthy();
  });

  it("returns 400 for invalid email format", async () => {
    const request = new Request("http://localhost:3100/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "notanemail" }),
    });

    const response = await loginPOST(request);
    expect(response.status).toBe(400);
  });

  it("returns user with isAdmin field", async () => {
    testDb
      .insert(users)
      .values({ name: "Admin", email: "admin@factory.ai", isAdmin: true })
      .run();

    const request = new Request("http://localhost:3100/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@factory.ai" }),
    });

    const response = await loginPOST(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.user.isAdmin).toBe(true);
  });
});

describe("POST /api/auth/sso", () => {
  beforeEach(() => {
    const result = createTestDb();
    testDb = result.db;
    testSqlite = result.sqlite;
    mockCookieStore = {};
  });

  afterEach(() => {
    testSqlite.close();
  });

  it("creates demo user if not exists and returns session", async () => {
    const request = new Request("http://localhost:3100/api/auth/sso", {
      method: "POST",
    });

    const response = await ssoPOST(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.user.email).toBe("demo@factory.ai");
    expect(body.user.name).toBe("demo");

    // Verify Set-Cookie header
    const setCookie = response.headers.get("Set-Cookie");
    expect(setCookie).toBeTruthy();
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("session=");
  });

  it("finds existing demo user on subsequent calls", async () => {
    testDb
      .insert(users)
      .values({ name: "demo", email: "demo@factory.ai" })
      .run();

    const request = new Request("http://localhost:3100/api/auth/sso", {
      method: "POST",
    });

    const response = await ssoPOST(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.user.email).toBe("demo@factory.ai");

    // Should not create duplicate
    const dbUsers = testDb.select().from(users).all();
    expect(dbUsers).toHaveLength(1);
  });
});

describe("POST /api/auth/logout", () => {
  beforeEach(() => {
    const result = createTestDb();
    testDb = result.db;
    testSqlite = result.sqlite;
    mockCookieStore = {};
  });

  afterEach(() => {
    testSqlite.close();
  });

  it("destroys session and clears cookie", async () => {
    testDb
      .insert(users)
      .values({ name: "Alice", email: "alice@example.com" })
      .run();
    const user = testDb.select().from(users).all()[0];

    const token = createSession(user.id);
    mockCookieStore["session"] = token;

    const request = new Request("http://localhost:3100/api/auth/logout", {
      method: "POST",
    });

    const response = await logoutPOST(request);
    expect(response.status).toBe(200);

    // Verify session was deleted from DB
    const dbSessions = testDb.select().from(sessions).all();
    expect(dbSessions).toHaveLength(0);

    // Verify Set-Cookie clears the session
    const setCookie = response.headers.get("Set-Cookie");
    expect(setCookie).toContain("Max-Age=0");
  });

  it("returns 200 even when no session exists", async () => {
    const request = new Request("http://localhost:3100/api/auth/logout", {
      method: "POST",
    });

    const response = await logoutPOST(request);
    expect(response.status).toBe(200);
  });
});

describe("GET /api/auth/me", () => {
  beforeEach(() => {
    const result = createTestDb();
    testDb = result.db;
    testSqlite = result.sqlite;
    mockCookieStore = {};
  });

  afterEach(() => {
    testSqlite.close();
  });

  it("returns 401 without a session cookie", async () => {
    const request = new Request("http://localhost:3100/api/auth/me");

    const response = await meGET(request);
    expect(response.status).toBe(401);

    const body = await response.json();
    expect(body.error).toBe("Unauthorized");
  });

  it("returns 401 with an invalid session token", async () => {
    mockCookieStore["session"] = "invalid-token";

    const request = new Request("http://localhost:3100/api/auth/me");

    const response = await meGET(request);
    expect(response.status).toBe(401);
  });

  it("returns 401 with an expired session", async () => {
    testDb
      .insert(users)
      .values({ name: "Alice", email: "alice@example.com" })
      .run();
    const user = testDb.select().from(users).all()[0];

    const token = crypto.randomUUID();
    const expired = new Date(Date.now() - 1000).toISOString();
    testDb
      .insert(sessions)
      .values({ id: token, userId: user.id, expiresAt: expired })
      .run();

    mockCookieStore["session"] = token;

    const request = new Request("http://localhost:3100/api/auth/me");

    const response = await meGET(request);
    expect(response.status).toBe(401);
  });

  it("returns user data with a valid session", async () => {
    testDb
      .insert(users)
      .values({ name: "Alice", email: "alice@example.com" })
      .run();
    const user = testDb.select().from(users).all()[0];

    const token = createSession(user.id);
    mockCookieStore["session"] = token;

    const request = new Request("http://localhost:3100/api/auth/me");

    const response = await meGET(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.user.email).toBe("alice@example.com");
    expect(body.user.name).toBe("Alice");
    expect(body.user.isAdmin).toBe(false);
  });

  it("returns user data with isAdmin for admin users", async () => {
    testDb
      .insert(users)
      .values({ name: "Admin", email: "admin@factory.ai", isAdmin: true })
      .run();
    const user = testDb.select().from(users).all()[0];

    const token = createSession(user.id);
    mockCookieStore["session"] = token;

    const request = new Request("http://localhost:3100/api/auth/me");

    const response = await meGET(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.user.isAdmin).toBe(true);
    expect(body.user.email).toBe("admin@factory.ai");
  });
});
