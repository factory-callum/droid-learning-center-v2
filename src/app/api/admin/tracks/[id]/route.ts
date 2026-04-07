import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth-middleware";
import { db } from "@/db";
import { tracks, lessons } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface UpdateTrackBody {
  title?: string;
  description?: string;
  requiresAuth?: boolean;
  order?: number;
}

/**
 * GET /api/admin/tracks/[id]
 *
 * Get a single track by ID. Requires admin auth.
 */
export async function GET(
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

  const track = db
    .select()
    .from(tracks)
    .where(eq(tracks.id, parseInt(id, 10)))
    .get();

  if (!track) {
    return Response.json({ error: "Track not found." }, { status: 404 });
  }

  const lessonCount = db
    .select({ total: sql<number>`COUNT(*)` })
    .from(lessons)
    .where(eq(lessons.trackId, track.id))
    .get();

  return Response.json({
    id: track.id,
    slug: track.slug,
    title: track.title,
    description: track.description,
    requiresAuth: track.requiresAuth,
    order: track.order,
    status: track.status,
    lessonCount: lessonCount?.total ?? 0,
    createdAt: track.createdAt,
    updatedAt: track.updatedAt,
  });
}

/**
 * PUT /api/admin/tracks/[id]
 *
 * Update a track's metadata. Requires admin auth.
 */
export async function PUT(
  request: NextRequest,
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

  // Check track exists
  const existing = db
    .select()
    .from(tracks)
    .where(eq(tracks.id, trackId))
    .get();

  if (!existing) {
    return Response.json({ error: "Track not found." }, { status: 404 });
  }

  let body: UpdateTrackBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Validate fields if provided
  if (body.title !== undefined) {
    if (typeof body.title !== "string" || body.title.trim().length === 0) {
      return Response.json({ error: "Title must be a non-empty string." }, { status: 400 });
    }
  }

  if (body.description !== undefined && typeof body.description !== "string") {
    return Response.json({ error: "Description must be a string." }, { status: 400 });
  }

  if (body.requiresAuth !== undefined && typeof body.requiresAuth !== "boolean") {
    return Response.json({ error: "requiresAuth must be a boolean." }, { status: 400 });
  }

  if (body.order !== undefined && (typeof body.order !== "number" || !Number.isFinite(body.order))) {
    return Response.json({ error: "Order must be a number." }, { status: 400 });
  }

  // If title changed, check for slug collision
  let newSlug = existing.slug;
  if (body.title !== undefined) {
    newSlug = slugify(body.title.trim());
    if (!newSlug) {
      return Response.json({ error: "Title must produce a valid slug." }, { status: 400 });
    }
    if (newSlug !== existing.slug) {
      const slugConflict = db
        .select({ id: tracks.id })
        .from(tracks)
        .where(eq(tracks.slug, newSlug))
        .get();
      if (slugConflict) {
        return Response.json(
          { error: "A track with this slug already exists." },
          { status: 409 }
        );
      }
    }
  }

  const updated = db
    .update(tracks)
    .set({
      ...(body.title !== undefined ? { title: body.title.trim(), slug: newSlug } : {}),
      ...(body.description !== undefined ? { description: body.description.trim() } : {}),
      ...(body.requiresAuth !== undefined ? { requiresAuth: body.requiresAuth } : {}),
      ...(body.order !== undefined ? { order: body.order } : {}),
      updatedAt: new Date().toISOString(),
    })
    .where(eq(tracks.id, trackId))
    .returning()
    .get();

  return Response.json({
    id: updated.id,
    slug: updated.slug,
    title: updated.title,
    description: updated.description,
    requiresAuth: updated.requiresAuth,
    order: updated.order,
    status: updated.status,
  });
}

/**
 * DELETE /api/admin/tracks/[id]
 *
 * Delete a track. Shows lesson count for warning. Cascades to lessons.
 * Requires admin auth.
 */
export async function DELETE(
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

  // Count lessons to include in response (for warning display)
  const lessonCount = db
    .select({ total: sql<number>`COUNT(*)` })
    .from(lessons)
    .where(eq(lessons.trackId, trackId))
    .get();

  // Delete the track (cascades to lessons and their quizzes/progress via FK)
  db.delete(tracks).where(eq(tracks.id, trackId)).run();

  return Response.json({
    deleted: true,
    trackId,
    title: track.title,
    lessonsDeleted: lessonCount?.total ?? 0,
  });
}
