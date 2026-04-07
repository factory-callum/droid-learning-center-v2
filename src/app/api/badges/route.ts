import { db } from "@/db";
import { progress, lessons, tracks } from "@/db/schema";
import { eq, and, count } from "drizzle-orm";
import { requireAuth } from "@/lib/auth-middleware";

/**
 * GET /api/badges
 * Computes badge states based on user's progress vs published lessons.
 * Returns { trackBadges: {trackSlug: boolean}, droidWhisperer: boolean, totalCompleted, totalLessons }
 */
export async function GET(_request: Request): Promise<Response> {
  const authResult = await requireAuth();
  if (authResult.error) {
    return authResult.error;
  }

  const userId = authResult.session.user.id;

  // Get all published tracks
  const publishedTracks = db
    .select({
      id: tracks.id,
      slug: tracks.slug,
    })
    .from(tracks)
    .where(eq(tracks.status, "published"))
    .orderBy(tracks.order)
    .all();

  const trackBadges: Record<string, boolean> = {};
  let totalCompleted = 0;
  let totalLessons = 0;

  for (const track of publishedTracks) {
    // Count published lessons in this track
    const lessonCount = db
      .select({ count: count() })
      .from(lessons)
      .where(
        and(eq(lessons.trackId, track.id), eq(lessons.status, "published"))
      )
      .get();

    const trackLessonCount = lessonCount?.count ?? 0;

    // Count completed published lessons in this track for this user
    const completedCount = db
      .select({ count: count() })
      .from(progress)
      .innerJoin(lessons, eq(progress.lessonId, lessons.id))
      .where(
        and(
          eq(progress.userId, userId),
          eq(lessons.trackId, track.id),
          eq(lessons.status, "published")
        )
      )
      .get();

    const trackCompletedCount = completedCount?.count ?? 0;

    trackBadges[track.slug] =
      trackLessonCount > 0 && trackCompletedCount >= trackLessonCount;

    totalCompleted += trackCompletedCount;
    totalLessons += trackLessonCount;
  }

  // Droid Whisperer = all track badges earned
  const droidWhisperer =
    publishedTracks.length > 0 &&
    Object.values(trackBadges).every((earned) => earned);

  return Response.json({
    trackBadges,
    droidWhisperer,
    totalCompleted,
    totalLessons,
  });
}
