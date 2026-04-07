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

interface CreateTrackBody {
  title: string;
  description?: string;
  requiresAuth?: boolean;
  order?: number;
}

/**
 * GET /api/admin/tracks
 *
 * Lists all tracks with lesson counts for admin. Requires admin auth.
 */
export async function GET() {
  const authResult = await requireAdmin();
  if (authResult.error) {
    return authResult.error;
  }

  const allTracks = db
    .select()
    .from(tracks)
    .orderBy(tracks.order)
    .all();

  const tracksWithCounts = allTracks.map((track) => {
    const lessonCount = db
      .select({ total: sql<number>`COUNT(*)` })
      .from(lessons)
      .where(eq(lessons.trackId, track.id))
      .get();

    return {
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
    };
  });

  return Response.json({ tracks: tracksWithCounts });
}

/**
 * POST /api/admin/tracks
 *
 * Creates a new track. Requires admin auth.
 */
export async function POST(request: NextRequest) {
  const authResult = await requireAdmin();
  if (authResult.error) {
    return authResult.error;
  }

  let body: CreateTrackBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Validate required fields
  if (
    !body.title ||
    typeof body.title !== "string" ||
    body.title.trim().length === 0
  ) {
    return Response.json({ error: "Title is required." }, { status: 400 });
  }

  if (
    body.description !== undefined &&
    typeof body.description !== "string"
  ) {
    return Response.json(
      { error: "Description must be a string." },
      { status: 400 }
    );
  }

  if (
    body.requiresAuth !== undefined &&
    typeof body.requiresAuth !== "boolean"
  ) {
    return Response.json(
      { error: "requiresAuth must be a boolean." },
      { status: 400 }
    );
  }

  if (
    body.order !== undefined &&
    (typeof body.order !== "number" || !Number.isFinite(body.order))
  ) {
    return Response.json(
      { error: "Order must be a number." },
      { status: 400 }
    );
  }

  const slug = slugify(body.title.trim());

  if (!slug) {
    return Response.json(
      { error: "Title must produce a valid slug." },
      { status: 400 }
    );
  }

  // Check for duplicate slug
  const existing = db
    .select({ id: tracks.id })
    .from(tracks)
    .where(eq(tracks.slug, slug))
    .get();

  if (existing) {
    return Response.json(
      { error: "A track with this slug already exists." },
      { status: 409 }
    );
  }

  // Get the next order number if not provided
  let order = body.order;
  if (order === undefined) {
    const maxOrder = db
      .select({ maxOrder: sql<number>`COALESCE(MAX("order"), 0)` })
      .from(tracks)
      .get();
    order = (maxOrder?.maxOrder ?? 0) + 1;
  }

  const result = db
    .insert(tracks)
    .values({
      slug,
      title: body.title.trim(),
      description: body.description?.trim() ?? "",
      requiresAuth: body.requiresAuth ?? false,
      order,
      status: "draft",
    })
    .returning()
    .get();

  return Response.json(
    {
      id: result.id,
      slug: result.slug,
      title: result.title,
      description: result.description,
      requiresAuth: result.requiresAuth,
      order: result.order,
      status: result.status,
    },
    { status: 201 }
  );
}
