import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { eq, and, gt } from "drizzle-orm";
import { cookies } from "next/headers";

const SESSION_COOKIE_NAME = "session";
const SESSION_EXPIRY_DAYS = 7;

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  isAdmin: boolean;
}

export interface SessionData {
  user: SessionUser;
  sessionId: string;
}

/**
 * Get the current session from the cookie, if valid and not expired.
 * Returns null if no session, invalid, or expired.
 */
export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  const now = new Date().toISOString();

  const result = db
    .select({
      sessionId: sessions.id,
      userId: users.id,
      name: users.name,
      email: users.email,
      isAdmin: users.isAdmin,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, token), gt(sessions.expiresAt, now)))
    .get();

  if (!result) {
    return null;
  }

  return {
    user: {
      id: result.userId,
      name: result.name,
      email: result.email,
      isAdmin: result.isAdmin,
    },
    sessionId: result.sessionId,
  };
}

/**
 * Require authentication. Returns session data or a 401 Response.
 */
export async function requireAuth(): Promise<
  | { session: SessionData; error: null }
  | { session: null; error: Response }
> {
  const session = await getSession();

  if (!session) {
    return {
      session: null,
      error: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return { session, error: null };
}

/**
 * Require admin access. Returns session data or a 401/403 Response.
 */
export async function requireAdmin(): Promise<
  | { session: SessionData; error: null }
  | { session: null; error: Response }
> {
  const authResult = await requireAuth();
  if (authResult.error) {
    return authResult;
  }

  if (!authResult.session.user.isAdmin) {
    return {
      session: null,
      error: Response.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { session: authResult.session, error: null };
}

/**
 * Create a new session for a user. Returns the session token.
 */
export function createSession(userId: number): string {
  const token = crypto.randomUUID();
  const expiresAt = new Date(
    Date.now() + SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  db.insert(sessions).values({ id: token, userId, expiresAt }).run();

  return token;
}

/**
 * Delete a session by token.
 */
export function deleteSession(token: string): void {
  db.delete(sessions).where(eq(sessions.id, token)).run();
}

/**
 * Create a Set-Cookie header for the session.
 */
export function createSessionCookie(token: string): string {
  const maxAge = SESSION_EXPIRY_DAYS * 24 * 60 * 60;
  return `${SESSION_COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}`;
}

/**
 * Create a Set-Cookie header that clears the session cookie.
 */
export function clearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`;
}

/**
 * Sanitize a returnUrl to prevent open redirect attacks.
 * Only allows relative paths starting with /.
 */
export function sanitizeReturnUrl(returnUrl: string | null | undefined): string {
  if (!returnUrl) {
    return "/";
  }

  // Must start with / and not start with // (protocol-relative URL)
  if (returnUrl.startsWith("/") && !returnUrl.startsWith("//")) {
    return returnUrl;
  }

  return "/";
}
