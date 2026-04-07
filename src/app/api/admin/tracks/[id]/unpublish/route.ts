import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth-middleware";
import { db } from "@/db";
import { tracks, lessons, progress } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";

/**
 * POST /api/admin/tracks/[id]/unpublish
 *
 * Unpublish a track (change status from 'published' to 'draft').
 * Also cleans up all progress entries for lessons in this track so that
 * badge states recompute correctly.
 * Requires admin auth.
 */
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdmin();
  if (authResult.error) {
    return authResult.error;
  }

  const { id } = await params;

  if (!/^\d+$/.test(id)) {
    return Response.json({ error: "Invalid track ID." }, { status: 400 });
  }

  const trackId = parseInt(id, 10);

  const track = db
    .select()
    .from(tracks)
    .where(eq(tracks.id, trackId))
    .get();

  if (!track) {
    return Response.json({ error: "Track not found." }, { status: 404 });
  }

  if (track.status === "draft") {
    return Response.json({
      id: track.id,
      slug: track.slug,
      title: track.title,
      status: "draft",
      message: "Track is already a draft.",
    });
  }

  // Clean up progress entries for all lessons in this track.
  // When a track is unpublished, its lessons are no longer visible and
  // progress data should be removed so badge states recompute correctly.
  const trackLessons = db
    .select({ id: lessons.id })
    .from(lessons)
    .where(eq(lessons.trackId, trackId))
    .all();

  if (trackLessons.length > 0) {
    const lessonIds = trackLessons.map((l) => l.id);
    db.delete(progress).where(inArray(progress.lessonId, lessonIds)).run();
  }

  const updated = db
    .update(tracks)
    .set({
      status: "draft",
      updatedAt: new Date().toISOString(),
    })
    .where(eq(tracks.id, trackId))
    .returning()
    .get();

  return Response.json({
    id: updated.id,
    slug: updated.slug,
    title: updated.title,
    status: updated.status,
  });
}
