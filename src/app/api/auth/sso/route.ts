import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  createSession,
  createSessionCookie,
} from "@/lib/auth-middleware";

const SSO_EMAIL = "demo@factory.ai";
const SSO_NAME = "demo";

export async function POST(_request: Request): Promise<Response> {
  // Find or create demo user
  let user = db
    .select()
    .from(users)
    .where(eq(users.email, SSO_EMAIL))
    .get();

  if (!user) {
    db.insert(users).values({ name: SSO_NAME, email: SSO_EMAIL }).run();
    user = db
      .select()
      .from(users)
      .where(eq(users.email, SSO_EMAIL))
      .get()!;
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
