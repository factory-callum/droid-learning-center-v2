import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getLessonBySlug,
  getAllTracksWithLessons,
} from "@/lib/content-service";
import { ContentRenderer } from "@/components/ContentRenderer";
import { LessonPageClient } from "./LessonPageClient";

/** Use dynamic rendering since content is served from the database. */
export const dynamic = "force-dynamic";

interface LessonPageProps {
  params: Promise<{
    track: string;
    lesson: string;
  }>;
}

/**
 * Generate metadata (page title) per lesson.
 */
export async function generateMetadata({
  params,
}: LessonPageProps): Promise<Metadata> {
  const { track: trackSlug, lesson: lessonSlug } = await params;
  const lessonData = getLessonBySlug(trackSlug, lessonSlug);

  if (!lessonData) {
    return { title: "Not Found — Droid Learning Center" };
  }

  return {
    title: `${lessonData.title} — ${lessonData.track.title} — Droid Learning Center`,
    description: lessonData.description,
  };
}

/**
 * Lesson page — Server Component.
 * Fetches lesson data from the database and renders structured JSON content.
 * Gated tracks (3-5) are protected by LoginGate via LessonPageClient.
 */
export default async function LessonPage({ params }: LessonPageProps) {
  const { track: trackSlug, lesson: lessonSlug } = await params;

  const lessonData = getLessonBySlug(trackSlug, lessonSlug);

  if (!lessonData) {
    notFound();
  }

  // Get all tracks with lessons for sidebar navigation
  const sidebarTracks = getAllTracksWithLessons();

  // Find the first lesson slug for breadcrumb link
  const currentTrackSidebar = sidebarTracks.find(
    (t) => t.slug === trackSlug,
  );
  const firstLessonSlug = currentTrackSidebar?.lessons[0]?.slug ?? lessonSlug;

  return (
    <LessonPageClient
      track={{
        slug: lessonData.track.slug,
        title: lessonData.track.title,
        requiresAuth: lessonData.track.requiresAuth,
      }}
      lesson={{
        slug: lessonData.slug,
        title: lessonData.title,
        order: lessonData.order,
        duration: lessonData.duration,
      }}
      firstLessonSlug={firstLessonSlug}
      prevLesson={lessonData.prevLesson}
      nextLesson={lessonData.nextLesson}
      sidebarTracks={sidebarTracks}
    >
      {lessonData.content.length > 0 ? (
        <ContentRenderer content={lessonData.content} />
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
