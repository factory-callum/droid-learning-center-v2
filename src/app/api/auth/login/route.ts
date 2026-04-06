import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  createSession,
  createSessionCookie,
} from "@/lib/auth-middleware";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request): Promise<Response> {
  let body: { email?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }

  const email = body.email?.trim().toLowerCase();

  if (!email) {
    return Response.json(
      { error: "Email is required" },
      { status: 400 }
    );
  }

  if (!EMAIL_REGEX.test(email)) {
    return Response.json(
      { error: "Invalid email format" },
      { status: 400 }
    );
  }

  // Find or create user
  let user = db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .get();

  if (!user) {
    const name = email.split("@")[0] ?? email;
    db.insert(users).values({ name, email }).run();
    user = db.select().from(users).where(eq(users.email, email)).get()!;
  }

  // Create session
  const token = createSession(user.id);
  const cookie = createSessionCookie(token);

  return Response.json(
    {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        isAdmin: user.isAdmin,
      },
    },
    {
      status: 200,
      headers: { "Set-Cookie": cookie },
    }
  );
}
