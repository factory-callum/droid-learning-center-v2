import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getAllLessonPaths,
  getTrack,
  getTrackLessons,
  getLesson,
} from "@/content/tracks";
import { getLessonContent } from "@/lib/lessons";
import { LessonPageClient } from "./LessonPageClient";

interface LessonPageProps {
  params: Promise<{
    track: string;
    lesson: string;
  }>;
}

/**
 * Generate static params for all 27 lesson pages.
 */
export async function generateStaticParams(): Promise<
  Array<{ track: string; lesson: string }>
> {
  return getAllLessonPaths();
}

/**
 * Generate metadata (page title) per lesson.
 */
export async function generateMetadata({
  params,
}: LessonPageProps): Promise<Metadata> {
  const { track: trackSlug, lesson: lessonSlug } = await params;
  const lesson = getLesson(trackSlug, lessonSlug);
  const track = getTrack(trackSlug);

  if (!lesson || !track) {
    return { title: "Not Found — Droid Learning Center" };
  }

  return {
    title: `${lesson.title} — ${track.title} — Droid Learning Center`,
    description: lesson.description,
  };
}

/**
 * Lesson page — Server Component.
 * Loads MDX content and wraps in LessonView with sidebar.
 * Gated tracks (3-5) are protected by LoginGate.
 */
export default async function LessonPage({ params }: LessonPageProps) {
  const { track: trackSlug, lesson: lessonSlug } = await params;

  const track = getTrack(trackSlug);
  const lesson = getLesson(trackSlug, lessonSlug);
  const trackLessons = getTrackLessons(trackSlug);

  if (!track || !lesson || trackLessons.length === 0) {
    notFound();
  }

  // Load MDX content
  const Content = await getLessonContent(trackSlug, lessonSlug);

  return (
    <LessonPageClient
      track={track}
      lesson={lesson}
      trackLessons={trackLessons}
      hasContent={Content !== null}
    >
      {Content ? (
        <Content />
      ) : (
        <div className="rounded-md border border-dashed border-neutral-700 bg-dark-base-secondary p-8 text-center">
          <p className="font-mono text-sm text-neutral-400">
            Lesson content is coming soon. Check back later!
          </p>
        </div>
      )}
    </LessonPageClient>
  );
}
