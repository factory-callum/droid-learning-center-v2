import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth-middleware";
import { db } from "@/db";
import { lessons, lessonQuizzes, tracks } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import type { ContentBlock } from "@/types";

interface CreateLessonBody {
  title: string;
  slug: string;
  trackId: number;
  description?: string;
  duration?: number;
  order?: number;
  content: ContentBlock[];
  quizzes?: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

/**
 * GET /api/admin/lessons
 *
 * Lists all lessons with track info for admin. Requires admin auth.
 */
export async function GET() {
  const authResult = await requireAdmin();
  if (authResult.error) {
    return authResult.error;
  }

  const allLessons = db
    .select({
      id: lessons.id,
      slug: lessons.slug,
      title: lessons.title,
      trackId: lessons.trackId,
      description: lessons.description,
      duration: lessons.duration,
      order: lessons.order,
      status: lessons.status,
      createdAt: lessons.createdAt,
      updatedAt: lessons.updatedAt,
      trackSlug: tracks.slug,
      trackTitle: tracks.title,
    })
    .from(lessons)
    .leftJoin(tracks, eq(lessons.trackId, tracks.id))
    .orderBy(tracks.order, lessons.order)
    .all();

  return Response.json({ lessons: allLessons });
}

/**
 * POST /api/admin/lessons
 *
 * Creates a new lesson as a draft. Requires admin auth.
 */
export async function POST(request: NextRequest) {
  const authResult = await requireAdmin();
  if (authResult.error) {
    return authResult.error;
  }

  let body: CreateLessonBody;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  // Validate required fields
  if (!body.title || typeof body.title !== "string" || body.title.trim().length === 0) {
    return Response.json(
      { error: "Title is required." },
      { status: 400 }
    );
  }

  if (!body.slug || typeof body.slug !== "string" || body.slug.trim().length === 0) {
    return Response.json(
      { error: "Slug is required." },
      { status: 400 }
    );
  }

  if (!body.trackId || typeof body.trackId !== "number") {
    return Response.json(
      { error: "Track ID is required." },
      { status: 400 }
    );
  }

  if (!Array.isArray(body.content)) {
    return Response.json(
      { error: "Content must be an array of content blocks." },
      { status: 400 }
    );
  }

  // Validate optional fields
  if (body.description !== undefined && typeof body.description !== "string") {
    return Response.json(
      { error: "Description must be a string." },
      { status: 400 }
    );
  }

  if (body.duration !== undefined && (typeof body.duration !== "number" || !Number.isFinite(body.duration) || body.duration < 0)) {
    return Response.json(
      { error: "Duration must be a non-negative number." },
      { status: 400 }
    );
  }

  if (body.order !== undefined && (typeof body.order !== "number" || !Number.isFinite(body.order) || body.order < 1)) {
    return Response.json(
      { error: "Order must be a positive number." },
      { status: 400 }
    );
  }

  if (body.quizzes !== undefined) {
    if (!Array.isArray(body.quizzes)) {
      return Response.json(
        { error: "Quizzes must be an array." },
        { status: 400 }
      );
    }

    for (let i = 0; i < body.quizzes.length; i++) {
      const quiz = body.quizzes[i];
      if (!quiz || typeof quiz.question !== "string" || !quiz.question.trim()) {
        return Response.json(
          { error: `Quiz at index ${i} must have a question string.` },
          { status: 400 }
        );
      }
      if (!Array.isArray(quiz.options) || quiz.options.length === 0) {
        return Response.json(
          { error: `Quiz at index ${i} must have a non-empty options array.` },
          { status: 400 }
        );
      }
      if (typeof quiz.correctIndex !== "number" || quiz.correctIndex < 0 || quiz.correctIndex >= quiz.options.length) {
        return Response.json(
          { error: `Quiz at index ${i} has an invalid correctIndex.` },
          { status: 400 }
        );
      }
    }
  }

  // Verify track exists
  const track = db
    .select({ id: tracks.id })
    .from(tracks)
    .where(eq(tracks.id, body.trackId))
    .get();

  if (!track) {
    return Response.json(
      { error: "Track not found." },
      { status: 404 }
    );
  }

  // Check for duplicate slug within the same track
  const existingSlug = db
    .select({ id: lessons.id })
    .from(lessons)
    .where(
      and(
        eq(lessons.trackId, body.trackId),
        eq(lessons.slug, body.slug.trim())
      )
    )
    .get();

  if (existingSlug) {
    return Response.json(
      { error: "A lesson with this slug already exists in this track." },
      { status: 409 }
    );
  }

  // Use explicit order if provided, otherwise auto-assign next order
  let nextOrder: number;
  if (body.order !== undefined) {
    nextOrder = body.order;
  } else {
    const maxOrder = db
      .select({ maxOrder: sql<number>`COALESCE(MAX("order"), 0)` })
      .from(lessons)
      .where(eq(lessons.trackId, body.trackId))
      .get();

    nextOrder = (maxOrder?.maxOrder ?? 0) + 1;
  }

  // Create the lesson
  const result = db
    .insert(lessons)
    .values({
      slug: body.slug.trim(),
      title: body.title.trim(),
      trackId: body.trackId,
      description: body.description?.trim() ?? "",
      duration: body.duration ?? 0,
      order: nextOrder,
      content: JSON.stringify(body.content),
      status: "draft",
    })
    .returning({ id: lessons.id })
    .get();

  // Insert quizzes if provided
  if (body.quizzes && body.quizzes.length > 0) {
    for (let i = 0; i < body.quizzes.length; i++) {
      const quiz = body.quizzes[i];
      db.insert(lessonQuizzes)
        .values({
          lessonId: result.id,
          question: quiz.question,
          options: JSON.stringify(quiz.options),
          correctIndex: quiz.correctIndex,
          explanation: quiz.explanation ?? "",
          order: i + 1,
        })
        .run();
    }
  }

  return Response.json(
    {
      id: result.id,
      slug: body.slug.trim(),
      title: body.title.trim(),
      status: "draft",
      trackId: body.trackId,
      order: nextOrder,
    },
    { status: 201 }
  );
}
