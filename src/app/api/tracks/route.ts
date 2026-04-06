import { db } from "@/db";
import { tracks, lessons } from "@/db/schema";
import { eq, and, count, sum } from "drizzle-orm";
import { getSession } from "@/lib/auth-middleware";

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const includeDrafts = url.searchParams.get("includeDrafts") === "true";

  // Check if user is admin for draft content
  let isAdmin = false;
  if (includeDrafts) {
    const session = await getSession();
    isAdmin = session?.user.isAdmin === true;
  }

  const showDrafts = includeDrafts && isAdmin;

  // Query published tracks (or all if admin + includeDrafts)
  const trackCondition = showDrafts
    ? undefined
    : eq(tracks.status, "published");

  const allTracks = db
    .select()
    .from(tracks)
    .where(trackCondition)
    .orderBy(tracks.order)
    .all();

  // For each track, compute lesson count and total duration (published lessons only, or all if showDrafts)
  const tracksWithCounts = allTracks.map((track) => {
    const lessonCondition = showDrafts
      ? eq(lessons.trackId, track.id)
      : and(eq(lessons.trackId, track.id), eq(lessons.status, "published"));

    const lessonStats = db
      .select({
        lessonCount: count(),
        totalDuration: sum(lessons.duration),
      })
      .from(lessons)
      .where(lessonCondition)
      .get();

    return {
      id: track.id,
      slug: track.slug,
      title: track.title,
      description: track.description,
      requiresAuth: track.requiresAuth,
      order: track.order,
      status: track.status,
      lessonCount: lessonStats?.lessonCount ?? 0,
      duration: Number(lessonStats?.totalDuration ?? 0),
    };
  });

  return Response.json({ tracks: tracksWithCounts });
}
