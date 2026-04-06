import { db } from "@/db";
import { tracks, lessons } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getSession } from "@/lib/auth-middleware";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
): Promise<Response> {
  const { slug } = await params;
  const url = new URL(request.url);
  const includeDrafts = url.searchParams.get("includeDrafts") === "true";

  // Check if user is admin for draft content
  let isAdmin = false;
  if (includeDrafts) {
    const session = await getSession();
    isAdmin = session?.user.isAdmin === true;
  }

  const showDrafts = includeDrafts && isAdmin;

  // Find the track
  const trackCondition = showDrafts
    ? eq(tracks.slug, slug)
    : and(eq(tracks.slug, slug), eq(tracks.status, "published"));

  const track = db.select().from(tracks).where(trackCondition).get();

  if (!track) {
    return Response.json({ error: "Track not found" }, { status: 404 });
  }

  // Get lessons for this track
  const lessonCondition = showDrafts
    ? eq(lessons.trackId, track.id)
    : and(eq(lessons.trackId, track.id), eq(lessons.status, "published"));

  const trackLessons = db
    .select({
      id: lessons.id,
      slug: lessons.slug,
      title: lessons.title,
      description: lessons.description,
      duration: lessons.duration,
      order: lessons.order,
      status: lessons.status,
    })
    .from(lessons)
    .where(lessonCondition)
    .orderBy(lessons.order)
    .all();

  return Response.json({
    track: {
      id: track.id,
      slug: track.slug,
      title: track.title,
      description: track.description,
      requiresAuth: track.requiresAuth,
      order: track.order,
      status: track.status,
      lessons: trackLessons,
    },
  });
}
