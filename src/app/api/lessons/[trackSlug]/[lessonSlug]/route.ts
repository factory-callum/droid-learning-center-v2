import { db } from "@/db";
import { tracks, lessons, lessonQuizzes } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getSession } from "@/lib/auth-middleware";
import type { ContentBlock } from "@/types";

export async function GET(
  request: Request,
  {
    params,
  }: { params: Promise<{ trackSlug: string; lessonSlug: string }> }
): Promise<Response> {
  const { trackSlug, lessonSlug } = await params;
  const url = new URL(request.url);
  const includeDrafts = url.searchParams.get("includeDrafts") === "true";

  // Check if user is admin for draft content
  let isAdmin = false;
  if (includeDrafts) {
    const session = await getSession();
    isAdmin = session?.user.isAdmin === true;
  }

  const showDrafts = includeDrafts && isAdmin;

  // Find the track
  const trackCondition = showDrafts
    ? eq(tracks.slug, trackSlug)
    : and(eq(tracks.slug, trackSlug), eq(tracks.status, "published"));

  const track = db.select().from(tracks).where(trackCondition).get();

  if (!track) {
    return Response.json({ error: "Lesson not found" }, { status: 404 });
  }

  // Find the lesson
  const lessonCondition = showDrafts
    ? and(eq(lessons.trackId, track.id), eq(lessons.slug, lessonSlug))
    : and(
        eq(lessons.trackId, track.id),
        eq(lessons.slug, lessonSlug),
        eq(lessons.status, "published")
      );

  const lesson = db.select().from(lessons).where(lessonCondition).get();

  if (!lesson) {
    return Response.json({ error: "Lesson not found" }, { status: 404 });
  }

  // Get quizzes for this lesson, ordered by order
  const quizzes = db
    .select()
    .from(lessonQuizzes)
    .where(eq(lessonQuizzes.lessonId, lesson.id))
    .orderBy(lessonQuizzes.order)
    .all()
    .map((q) => {
      let parsedOptions: string[];
      try {
        parsedOptions = JSON.parse(q.options);
      } catch {
        parsedOptions = [];
      }
      return {
        id: q.id,
        question: q.question,
        options: parsedOptions,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        order: q.order,
      };
    });

  // Get all published lessons in this track for prev/next computation
  const allLessonsCondition = showDrafts
    ? eq(lessons.trackId, track.id)
    : and(eq(lessons.trackId, track.id), eq(lessons.status, "published"));

  const allTrackLessons = db
    .select({
      id: lessons.id,
      slug: lessons.slug,
      title: lessons.title,
      order: lessons.order,
    })
    .from(lessons)
    .where(allLessonsCondition)
    .orderBy(lessons.order)
    .all();

  // Find current lesson index
  const currentIndex = allTrackLessons.findIndex((l) => l.id === lesson.id);
  const prevLesson =
    currentIndex > 0
      ? {
          slug: allTrackLessons[currentIndex - 1].slug,
          title: allTrackLessons[currentIndex - 1].title,
        }
      : null;
  const nextLesson =
    currentIndex < allTrackLessons.length - 1
      ? {
          slug: allTrackLessons[currentIndex + 1].slug,
          title: allTrackLessons[currentIndex + 1].title,
        }
      : null;

  // Parse content JSON
  let content: ContentBlock[];
  try {
    content = JSON.parse(lesson.content) as ContentBlock[];
  } catch {
    content = [];
  }

  // Merge quizzes into content if not already present (uploaded lessons
  // may have stored quizzes only in the lesson_quizzes table)
  const hasQuizBlocks = content.some(
    (b: ContentBlock) => b.type === "quiz"
  );
  if (!hasQuizBlocks && quizzes.length > 0) {
    const quizBlocks: ContentBlock[] = quizzes.map((q) => ({
      type: "quiz" as const,
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    }));
    content = [...content, ...quizBlocks];
  }

  return Response.json({
    lesson: {
      id: lesson.id,
      slug: lesson.slug,
      title: lesson.title,
      description: lesson.description,
      duration: lesson.duration,
      order: lesson.order,
      status: lesson.status,
      content,
      quizzes,
      track: {
        id: track.id,
        slug: track.slug,
        title: track.title,
        requiresAuth: track.requiresAuth,
      },
      prevLesson,
      nextLesson,
    },
  });
}
