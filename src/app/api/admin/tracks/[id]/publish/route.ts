import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth-middleware";
import { db } from "@/db";
import { tracks } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * POST /api/admin/tracks/[id]/publish
 *
 * Publish a track (change status from 'draft' to 'published').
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

  if (track.status === "published") {
    return Response.json({
      id: track.id,
      slug: track.slug,
      title: track.title,
      status: "published",
      message: "Track is already published.",
    });
  }

  const updated = db
    .update(tracks)
    .set({
      status: "published",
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
