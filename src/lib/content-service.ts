import { db } from "@/db";
import { tracks, lessons, lessonQuizzes } from "@/db/schema";
import { eq, and, count, sum, asc } from "drizzle-orm";
import type {
  ApiTrack,
  ApiLessonFull,
  SidebarTrack,
  ContentBlock,
  ContentStats,
} from "@/types";

/**
 * Server-side content service — queries the database directly.
 *
 * Used by server components to fetch content data without going
 * through the API routes. All functions return published content only.
 */

/**
 * Merges quiz data from the lesson_quizzes table into the content blocks
 * if the content JSON does not already contain quiz blocks. This ensures
 * uploaded lessons (which may have stored quizzes only in the table) still
 * render quizzes inline at the correct positions.
 *
 * If quiz blocks already exist in content, they are left as-is.
 * If content has no quiz blocks but the quizzes array is non-empty,
 * quiz blocks are appended to the content array.
 */
function mergeQuizzesIntoContent(
  content: ContentBlock[],
  quizzes: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>
): ContentBlock[] {
  // If content already has quiz blocks, no merge needed
  const hasQuizBlocks = content.some((b) => b.type === "quiz");
  if (hasQuizBlocks || quizzes.length === 0) {
    return content;
  }

  // Append quiz blocks from the lesson_quizzes table
  const quizBlocks: ContentBlock[] = quizzes.map((q) => ({
    type: "quiz" as const,
    question: q.question,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
  }));

  return [...content, ...quizBlocks];
}

// ---------------------------------------------------------------------------
// Tracks
// ---------------------------------------------------------------------------

/**
 * Returns all published tracks with computed lesson counts, durations,
 * and first lesson slugs. Ordered by track.order.
 */
export function getAllTracks(): ApiTrack[] {
  const allTracks = db
    .select()
    .from(tracks)
    .where(eq(tracks.status, "published"))
    .orderBy(asc(tracks.order))
    .all();

  return allTracks.map((track) => {
    const lessonStats = db
      .select({
        lessonCount: count(),
        totalDuration: sum(lessons.duration),
      })
      .from(lessons)
      .where(
        and(eq(lessons.trackId, track.id), eq(lessons.status, "published"))
      )
      .get();

    const firstLesson = db
      .select({ slug: lessons.slug })
      .from(lessons)
      .where(
        and(eq(lessons.trackId, track.id), eq(lessons.status, "published"))
      )
      .orderBy(asc(lessons.order))
      .limit(1)
      .get();

    return {
      id: track.id,
      slug: track.slug,
      title: track.title,
      description: track.description,
      requiresAuth: track.requiresAuth,
      order: track.order,
      lessonCount: lessonStats?.lessonCount ?? 0,
      duration: Number(lessonStats?.totalDuration ?? 0),
      firstLessonSlug: firstLesson?.slug ?? "",
    };
  });
}

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------

/**
 * Returns aggregate stats for the landing page hero section.
 */
export function getStats(): ContentStats {
  const trackStats = db
    .select({ total: count() })
    .from(tracks)
    .where(eq(tracks.status, "published"))
    .get();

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

  return {
    totalTracks: trackStats?.total ?? 0,
    totalLessons: lessonStats?.total ?? 0,
    totalDurationMinutes: Number(lessonStats?.totalDuration ?? 0),
  };
}

// ---------------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------------

/**
 * Returns all published tracks with their published lessons for sidebar navigation.
 * Ordered by track.order, lessons by lesson.order.
 */
export function getAllTracksWithLessons(): SidebarTrack[] {
  const allTracks = db
    .select()
    .from(tracks)
    .where(eq(tracks.status, "published"))
    .orderBy(asc(tracks.order))
    .all();

  return allTracks.map((track) => {
    const trackLessons = db
      .select({
        slug: lessons.slug,
        title: lessons.title,
        order: lessons.order,
      })
      .from(lessons)
      .where(
        and(eq(lessons.trackId, track.id), eq(lessons.status, "published"))
      )
      .orderBy(asc(lessons.order))
      .all();

    return {
      slug: track.slug,
      title: track.title,
      lessons: trackLessons,
    };
  });
}

// ---------------------------------------------------------------------------
// Lesson
// ---------------------------------------------------------------------------

/**
 * Returns a full lesson by track and lesson slug, including content blocks,
 * quizzes, track info, and prev/next navigation.
 *
 * Returns null if the track or lesson is not found or not published.
 */
export function getLessonBySlug(
  trackSlug: string,
  lessonSlug: string
): ApiLessonFull | null {
  // Find the published track
  const track = db
    .select()
    .from(tracks)
    .where(and(eq(tracks.slug, trackSlug), eq(tracks.status, "published")))
    .get();

  if (!track) return null;

  // Find the published lesson
  const lesson = db
    .select()
    .from(lessons)
    .where(
      and(
        eq(lessons.trackId, track.id),
        eq(lessons.slug, lessonSlug),
        eq(lessons.status, "published")
      )
    )
    .get();

  if (!lesson) return null;

  // Get quizzes
  const quizzes = db
    .select()
    .from(lessonQuizzes)
    .where(eq(lessonQuizzes.lessonId, lesson.id))
    .orderBy(asc(lessonQuizzes.order))
    .all()
    .map((q) => {
      let parsedOptions: string[];
      try {
        parsedOptions = JSON.parse(q.options) as string[];
      } catch {
        parsedOptions = [];
      }
      return {
        question: q.question,
        options: parsedOptions,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      };
    });

  // Get all published lessons in this track for prev/next
  const allTrackLessons = db
    .select({
      id: lessons.id,
      slug: lessons.slug,
      title: lessons.title,
      order: lessons.order,
    })
    .from(lessons)
    .where(
      and(eq(lessons.trackId, track.id), eq(lessons.status, "published"))
    )
    .orderBy(asc(lessons.order))
    .all();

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
  content = mergeQuizzesIntoContent(content, quizzes);

  return {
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
  };
}

/**
 * Returns a lesson by slug for admin preview. Includes draft content.
 * Used by admin preview to view unpublished lessons.
 *
 * Returns null if the track or lesson is not found.
 */
export function getLessonBySlugAdmin(
  trackSlug: string,
  lessonSlug: string
): ApiLessonFull | null {
  // Find the track (any status)
  const track = db
    .select()
    .from(tracks)
    .where(eq(tracks.slug, trackSlug))
    .get();

  if (!track) return null;

  // Find the lesson (any status)
  const lesson = db
    .select()
    .from(lessons)
    .where(
      and(
        eq(lessons.trackId, track.id),
        eq(lessons.slug, lessonSlug)
      )
    )
    .get();

  if (!lesson) return null;

  // Get quizzes
  const quizzes = db
    .select()
    .from(lessonQuizzes)
    .where(eq(lessonQuizzes.lessonId, lesson.id))
    .orderBy(asc(lessonQuizzes.order))
    .all()
    .map((q) => {
      let parsedOptions: string[];
      try {
        parsedOptions = JSON.parse(q.options) as string[];
      } catch {
        parsedOptions = [];
      }
      return {
        question: q.question,
        options: parsedOptions,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      };
    });

  // Get all lessons in this track (any status for admin) for prev/next
  const allTrackLessons = db
    .select({
      id: lessons.id,
      slug: lessons.slug,
      title: lessons.title,
      order: lessons.order,
    })
    .from(lessons)
    .where(eq(lessons.trackId, track.id))
    .orderBy(asc(lessons.order))
    .all();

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
  content = mergeQuizzesIntoContent(content, quizzes);

  return {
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
  };
}

/**
 * Returns all [trackSlug, lessonSlug] pairs for published lessons.
 * Used by generateStaticParams.
 */
export function getAllLessonPaths(): Array<{
  track: string;
  lesson: string;
}> {
  const allLessons = db
    .select({
      lessonSlug: lessons.slug,
      trackSlug: tracks.slug,
    })
    .from(lessons)
    .innerJoin(tracks, eq(lessons.trackId, tracks.id))
    .where(
      and(eq(lessons.status, "published"), eq(tracks.status, "published"))
    )
    .all();

  return allLessons.map((l) => ({
    track: l.trackSlug,
    lesson: l.lessonSlug,
  }));
}
