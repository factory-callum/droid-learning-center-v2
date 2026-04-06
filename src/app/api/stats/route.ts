import { db } from "@/db";
import { tracks, lessons } from "@/db/schema";
import { eq, and, count, sum } from "drizzle-orm";

export async function GET(_request: Request): Promise<Response> {
  // Count published tracks
  const trackStats = db
    .select({ total: count() })
    .from(tracks)
    .where(eq(tracks.status, "published"))
    .get();

  // Count published lessons and total duration (only lessons in published tracks)
  const lessonStats = db
    .select({
      total: count(),
      totalDuration: sum(lessons.duration),
    })
    .from(lessons)
    .innerJoin(tracks, eq(lessons.trackId, tracks.id))
    .where(
      and(eq(lessons.status, "published"), eq(tracks.status, "published"))
    )
    .get();

  return Response.json({
    totalTracks: trackStats?.total ?? 0,
    totalLessons: lessonStats?.total ?? 0,
    totalDurationMinutes: Number(lessonStats?.totalDuration ?? 0),
  });
}
