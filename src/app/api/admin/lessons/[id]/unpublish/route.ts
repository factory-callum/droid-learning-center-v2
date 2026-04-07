import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth-middleware";
import { db } from "@/db";
import { lessons } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * POST /api/admin/lessons/[id]/unpublish
 *
 * Unpublish a lesson (change status from 'published' to 'draft').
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
    return Response.json({ error: "Invalid lesson ID." }, { status: 400 });
  }

  const lessonId = parseInt(id, 10);

  const lesson = db
    .select()
    .from(lessons)
    .where(eq(lessons.id, lessonId))
    .get();

  if (!lesson) {
    return Response.json({ error: "Lesson not found." }, { status: 404 });
  }

  if (lesson.status === "draft") {
    return Response.json({
      id: lesson.id,
      slug: lesson.slug,
      title: lesson.title,
      status: "draft",
      message: "Lesson is already a draft.",
    });
  }

  const updated = db
    .update(lessons)
    .set({
      status: "draft",
      updatedAt: new Date().toISOString(),
    })
    .where(eq(lessons.id, lessonId))
    .returning()
    .get();

  return Response.json({
    id: updated.id,
    slug: updated.slug,
    title: updated.title,
    status: updated.status,
  });
}
