import { db } from "@/db";
import { progress, lessons, tracks } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "@/lib/auth-middleware";

/**
 * Build the user's progress grouped by track slug.
 * Only includes lessons that exist in published tracks with published status.
 */
function getUserProgress(userId: number): Record<
  string,
  Array<{ lessonId: number; slug: string; title: string; completedAt: string }>
> {
  const rows = db
    .select({
      lessonId: lessons.id,
      lessonSlug: lessons.slug,
      lessonTitle: lessons.title,
      trackSlug: tracks.slug,
      completedAt: progress.completedAt,
    })
    .from(progress)
    .innerJoin(lessons, eq(progress.lessonId, lessons.id))
    .innerJoin(tracks, eq(lessons.trackId, tracks.id))
    .where(
      and(
        eq(progress.userId, userId),
        eq(lessons.status, "published"),
        eq(tracks.status, "published")
      )
    )
    .all();

  const grouped: Record<
    string,
    Array<{ lessonId: number; slug: string; title: string; completedAt: string }>
  > = {};

  for (const row of rows) {
    if (!grouped[row.trackSlug]) {
      grouped[row.trackSlug] = [];
    }
    grouped[row.trackSlug].push({
      lessonId: row.lessonId,
      slug: row.lessonSlug,
      title: row.lessonTitle,
      completedAt: row.completedAt,
    });
  }

  return grouped;
}

/**
 * GET /api/progress
 * Returns the authenticated user's completed lessons grouped by track slug.
 */
export async function GET(_request: Request): Promise<Response> {
  const authResult = await requireAuth();
  if (authResult.error) {
    return authResult.error;
  }

  const userProgress = getUserProgress(authResult.session.user.id);

  return Response.json({ progress: userProgress });
}

/**
 * POST /api/progress
 * Marks a lesson as complete. Accepts either { lessonId } or { trackSlug, lessonSlug }.
 * Returns 409 if already complete. Returns updated progress.
 */
export async function POST(request: Request): Promise<Response> {
  const authResult = await requireAuth();
  if (authResult.error) {
    return authResult.error;
  }

  let body: { lessonId?: number; trackSlug?: string; lessonSlug?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }

  const userId = authResult.session.user.id;
  let lessonId: number | undefined;

  if (body.lessonId !== undefined) {
    // Look up by lessonId — verify it exists and is published
    const lesson = db
      .select({ id: lessons.id })
      .from(lessons)
      .innerJoin(tracks, eq(lessons.trackId, tracks.id))
      .where(
        and(
          eq(lessons.id, body.lessonId),
          eq(lessons.status, "published"),
          eq(tracks.status, "published")
        )
      )
      .get();

    if (!lesson) {
      return Response.json(
        { error: "Lesson not found" },
        { status: 404 }
      );
    }
    lessonId = lesson.id;
  } else if (body.trackSlug && body.lessonSlug) {
    // Look up by trackSlug + lessonSlug
    const track = db
      .select({ id: tracks.id })
      .from(tracks)
      .where(and(eq(tracks.slug, body.trackSlug), eq(tracks.status, "published")))
      .get();

    if (!track) {
      return Response.json(
        { error: "Lesson not found" },
        { status: 404 }
      );
    }

    const lesson = db
      .select({ id: lessons.id })
      .from(lessons)
      .where(
        and(
          eq(lessons.trackId, track.id),
          eq(lessons.slug, body.lessonSlug),
          eq(lessons.status, "published")
        )
      )
      .get();

    if (!lesson) {
      return Response.json(
        { error: "Lesson not found" },
        { status: 404 }
      );
    }
    lessonId = lesson.id;
  } else {
    return Response.json(
      { error: "Request must include lessonId or both trackSlug and lessonSlug" },
      { status: 400 }
    );
  }

  // Check if already complete
  const existing = db
    .select({ id: progress.id })
    .from(progress)
    .where(and(eq(progress.userId, userId), eq(progress.lessonId, lessonId)))
    .get();

  if (existing) {
    return Response.json(
      { error: "Lesson already completed" },
      { status: 409 }
    );
  }

  // Insert completion
  db.insert(progress).values({ userId, lessonId }).run();

  // Return updated progress
  const userProgress = getUserProgress(userId);

  return Response.json({ progress: userProgress });
}
