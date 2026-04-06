import { cookies } from "next/headers";
import { deleteSession, clearSessionCookie } from "@/lib/auth-middleware";

const SESSION_COOKIE_NAME = "session";

export async function POST(_request: Request): Promise<Response> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    deleteSession(token);
  }

  const cookie = clearSessionCookie();

  return Response.json(
    { success: true },
    {
      status: 200,
      headers: { "Set-Cookie": cookie },
    }
  );
}
