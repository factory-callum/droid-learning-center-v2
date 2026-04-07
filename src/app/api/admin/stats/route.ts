import { requireAdmin } from "@/lib/auth-middleware";
import { db } from "@/db";
import { tracks, lessons } from "@/db/schema";
import { eq, count } from "drizzle-orm";

/**
 * GET /api/admin/stats
 *
 * Returns dashboard statistics (total tracks, total lessons, published/draft counts)
 * plus all tracks with their lessons for the admin overview.
 *
 * Requires admin authentication (401 unauthenticated, 403 non-admin).
 */
export async function GET() {
  const authResult = await requireAdmin();
  if (authResult.error) {
    return authResult.error;
  }

  // Count all tracks (regardless of status)
  const totalTrackCount = db
    .select({ total: count() })
    .from(tracks)
    .get();

  // Count all lessons
  const totalLessonCount = db
    .select({ total: count() })
    .from(lessons)
    .get();

  // Count published lessons
  const publishedLessonCount = db
    .select({ total: count() })
    .from(lessons)
    .where(eq(lessons.status, "published"))
    .get();

  // Count draft lessons
  const draftLessonCount = db
    .select({ total: count() })
    .from(lessons)
    .where(eq(lessons.status, "draft"))
    .get();

  // Get all tracks with their lessons (ordered)
  const allTracks = db
    .select()
    .from(tracks)
    .orderBy(tracks.order)
    .all();

  const tracksWithLessons = allTracks.map((track) => {
    const trackLessons = db
      .select({
        id: lessons.id,
        slug: lessons.slug,
        title: lessons.title,
        status: lessons.status,
        order: lessons.order,
        duration: lessons.duration,
      })
      .from(lessons)
      .where(eq(lessons.trackId, track.id))
      .orderBy(lessons.order)
      .all();

    return {
      id: track.id,
      slug: track.slug,
      title: track.title,
      status: track.status,
      lessonCount: trackLessons.length,
      lessons: trackLessons,
    };
  });

  return Response.json({
    totalTracks: totalTrackCount?.total ?? 0,
    totalLessons: totalLessonCount?.total ?? 0,
    publishedLessons: publishedLessonCount?.total ?? 0,
    draftLessons: draftLessonCount?.total ?? 0,
    tracks: tracksWithLessons,
  });
}
