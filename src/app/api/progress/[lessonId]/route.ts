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
 * DELETE /api/progress/[lessonId]
 * Marks a lesson as incomplete by removing it from the user's progress.
 * Returns updated progress.
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ lessonId: string }> }
): Promise<Response> {
  const authResult = await requireAuth();
  if (authResult.error) {
    return authResult.error;
  }

  const { lessonId: lessonIdStr } = await params;

  // Strict numeric validation — parseInt('1abc') returns 1 which could
  // match the wrong row. Only allow pure digit strings.
  if (!/^\d+$/.test(lessonIdStr)) {
    return Response.json(
      { error: "Invalid lesson ID" },
      { status: 400 }
    );
  }

  const lessonId = parseInt(lessonIdStr, 10);

  const userId = authResult.session.user.id;

  // Check if this progress entry exists
  const existing = db
    .select({ id: progress.id })
    .from(progress)
    .where(and(eq(progress.userId, userId), eq(progress.lessonId, lessonId)))
    .get();

  if (!existing) {
    return Response.json(
      { error: "Progress entry not found" },
      { status: 404 }
    );
  }

  // Delete the progress entry
  db.delete(progress)
    .where(and(eq(progress.userId, userId), eq(progress.lessonId, lessonId)))
    .run();

  // Return updated progress
  const userProgress = getUserProgress(userId);

  return Response.json({ progress: userProgress });
}
