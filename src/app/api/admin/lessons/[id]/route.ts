import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth-middleware";
import { db } from "@/db";
import { lessons, lessonQuizzes, tracks } from "@/db/schema";
import { eq, and, ne } from "drizzle-orm";
import type { ContentBlock } from "@/types";

interface UpdateLessonBody {
  title?: string;
  slug?: string;
  trackId?: number;
  description?: string;
  duration?: number;
  order?: number;
  content?: ContentBlock[];
  quizzes?: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

/**
 * GET /api/admin/lessons/[id]
 *
 * Get a single lesson by ID with full content. Requires admin auth.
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
    return Response.json({ error: "Invalid lesson ID." }, { status: 400 });
  }

  const lesson = db
    .select()
    .from(lessons)
    .where(eq(lessons.id, parseInt(id, 10)))
    .get();

  if (!lesson) {
    return Response.json({ error: "Lesson not found." }, { status: 404 });
  }

  // Get quizzes
  const quizzes = db
    .select()
    .from(lessonQuizzes)
    .where(eq(lessonQuizzes.lessonId, lesson.id))
    .orderBy(lessonQuizzes.order)
    .all();

  // Get track info
  const track = db
    .select({ id: tracks.id, slug: tracks.slug, title: tracks.title })
    .from(tracks)
    .where(eq(tracks.id, lesson.trackId))
    .get();

  let parsedContent: ContentBlock[] = [];
  try {
    parsedContent = JSON.parse(lesson.content || "[]");
  } catch {
    parsedContent = [];
  }

  return Response.json({
    id: lesson.id,
    slug: lesson.slug,
    title: lesson.title,
    trackId: lesson.trackId,
    track: track ? { id: track.id, slug: track.slug, title: track.title } : null,
    description: lesson.description,
    duration: lesson.duration,
    order: lesson.order,
    status: lesson.status,
    content: parsedContent,
    quizzes: quizzes.map((q) => ({
      id: q.id,
      question: q.question,
      options: (() => {
        try {
          return JSON.parse(q.options);
        } catch {
          return [];
        }
      })(),
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      order: q.order,
    })),
    createdAt: lesson.createdAt,
    updatedAt: lesson.updatedAt,
  });
}

/**
 * PUT /api/admin/lessons/[id]
 *
 * Update a lesson's metadata and content. Requires admin auth.
 * Does NOT reset user progress (progress references lessonId, not slug).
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
    return Response.json({ error: "Invalid lesson ID." }, { status: 400 });
  }

  const lessonId = parseInt(id, 10);

  const existing = db
    .select()
    .from(lessons)
    .where(eq(lessons.id, lessonId))
    .get();

  if (!existing) {
    return Response.json({ error: "Lesson not found." }, { status: 404 });
  }

  let body: UpdateLessonBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Validate fields
  if (body.title !== undefined) {
    if (typeof body.title !== "string" || body.title.trim().length === 0) {
      return Response.json({ error: "Title must be a non-empty string." }, { status: 400 });
    }
  }

  if (body.slug !== undefined) {
    if (typeof body.slug !== "string" || body.slug.trim().length === 0) {
      return Response.json({ error: "Slug must be a non-empty string." }, { status: 400 });
    }
  }

  if (body.trackId !== undefined) {
    if (typeof body.trackId !== "number") {
      return Response.json({ error: "Track ID must be a number." }, { status: 400 });
    }
    const track = db
      .select({ id: tracks.id })
      .from(tracks)
      .where(eq(tracks.id, body.trackId))
      .get();
    if (!track) {
      return Response.json({ error: "Track not found." }, { status: 404 });
    }
  }

  if (body.description !== undefined && typeof body.description !== "string") {
    return Response.json({ error: "Description must be a string." }, { status: 400 });
  }

  if (body.duration !== undefined && (typeof body.duration !== "number" || !Number.isFinite(body.duration) || body.duration < 0)) {
    return Response.json({ error: "Duration must be a non-negative number." }, { status: 400 });
  }

  if (body.order !== undefined && (typeof body.order !== "number" || !Number.isFinite(body.order))) {
    return Response.json({ error: "Order must be a number." }, { status: 400 });
  }

  if (body.content !== undefined && !Array.isArray(body.content)) {
    return Response.json({ error: "Content must be an array." }, { status: 400 });
  }

  // Check for duplicate slug within the target track
  const targetTrackId = body.trackId ?? existing.trackId;
  const targetSlug = body.slug?.trim() ?? existing.slug;

  const slugConflict = db
    .select({ id: lessons.id })
    .from(lessons)
    .where(
      and(
        eq(lessons.trackId, targetTrackId),
        eq(lessons.slug, targetSlug),
        ne(lessons.id, lessonId)
      )
    )
    .get();

  if (slugConflict) {
    return Response.json(
      { error: "A lesson with this slug already exists in the target track." },
      { status: 409 }
    );
  }

  // Validate quizzes BEFORE updating metadata to avoid partial updates
  if (body.quizzes !== undefined) {
    if (!Array.isArray(body.quizzes)) {
      return Response.json({ error: "Quizzes must be an array." }, { status: 400 });
    }

    for (let i = 0; i < body.quizzes.length; i++) {
      const quiz = body.quizzes[i];
      if (!quiz || typeof quiz.question !== "string" || !quiz.question.trim()) {
        return Response.json({ error: `Quiz at index ${i} must have a question.` }, { status: 400 });
      }
      if (!Array.isArray(quiz.options) || quiz.options.length === 0) {
        return Response.json({ error: `Quiz at index ${i} must have options.` }, { status: 400 });
      }
      if (typeof quiz.correctIndex !== "number" || quiz.correctIndex < 0 || quiz.correctIndex >= quiz.options.length) {
        return Response.json({ error: `Quiz at index ${i} has invalid correctIndex.` }, { status: 400 });
      }
    }
  }

  // Build update object
  const updateData: Record<string, unknown> = {
    updatedAt: new Date().toISOString(),
  };

  if (body.title !== undefined) updateData.title = body.title.trim();
  if (body.slug !== undefined) updateData.slug = body.slug.trim();
  if (body.trackId !== undefined) updateData.trackId = body.trackId;
  if (body.description !== undefined) updateData.description = body.description.trim();
  if (body.duration !== undefined) updateData.duration = body.duration;
  if (body.order !== undefined) updateData.order = body.order;
  if (body.content !== undefined) updateData.content = JSON.stringify(body.content);

  const updated = db
    .update(lessons)
    .set(updateData)
    .where(eq(lessons.id, lessonId))
    .returning()
    .get();

  // Update quizzes if provided (replace all) — already validated above
  if (body.quizzes !== undefined) {
    db.delete(lessonQuizzes).where(eq(lessonQuizzes.lessonId, lessonId)).run();

    for (let i = 0; i < body.quizzes.length; i++) {
      const quiz = body.quizzes[i];
      db.insert(lessonQuizzes)
        .values({
          lessonId,
          question: quiz.question,
          options: JSON.stringify(quiz.options),
          correctIndex: quiz.correctIndex,
          explanation: quiz.explanation ?? "",
          order: i + 1,
        })
        .run();
    }
  }

  return Response.json({
    id: updated.id,
    slug: updated.slug,
    title: updated.title,
    trackId: updated.trackId,
    description: updated.description,
    duration: updated.duration,
    order: updated.order,
    status: updated.status,
  });
}

/**
 * DELETE /api/admin/lessons/[id]
 *
 * Delete a lesson. Cascades to quizzes and progress via FK.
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

  db.delete(lessons).where(eq(lessons.id, lessonId)).run();

  return Response.json({
    deleted: true,
    lessonId,
    title: lesson.title,
  });
}
