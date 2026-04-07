import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getLessonBySlug,
  getLessonBySlugAdmin,
  getAllTracksWithLessons,
} from "@/lib/content-service";
import { getSession } from "@/lib/auth-middleware";
import { highlightCode } from "@/lib/highlight";
import { ContentRenderer } from "@/components/ContentRenderer";
import { LessonPageClient } from "./LessonPageClient";
import type { ContentBlock } from "@/types";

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
 * Supports admin preview of draft lessons.
 */
export async function generateMetadata({
  params,
}: LessonPageProps): Promise<Metadata> {
  const { track: trackSlug, lesson: lessonSlug } = await params;
  let lessonData = getLessonBySlug(trackSlug, lessonSlug);

  if (!lessonData) {
    const session = await getSession();
    if (session?.user.isAdmin) {
      lessonData = getLessonBySlugAdmin(trackSlug, lessonSlug);
    }
  }

  if (!lessonData) {
    return { title: "Not Found — Droid Learning Center" };
  }

  const prefix = lessonData.status === "draft" ? "[Draft] " : "";
  return {
    title: `${prefix}${lessonData.title} — ${lessonData.track.title} — Droid Learning Center`,
    description: lessonData.description,
  };
}

/**
 * Pre-process content blocks: run Shiki highlighting on all code blocks.
 * Recursively processes nested content (e.g. inside expandable blocks).
 */
async function highlightContentBlocks(
  blocks: ContentBlock[]
): Promise<ContentBlock[]> {
  return Promise.all(
    blocks.map(async (block) => {
      if (block.type === "code" && block.code && block.language) {
        const html = await highlightCode(block.code, block.language);
        return html ? { ...block, highlightedHtml: html } : block;
      }
      if (block.type === "expandable" && block.children) {
        const children = await highlightContentBlocks(block.children);
        return { ...block, children };
      }
      return block;
    })
  );
}

/**
 * Lesson page — Server Component.
 * Fetches lesson data from the database and renders structured JSON content.
 * Gated tracks (3-5) are protected by LoginGate via LessonPageClient.
 *
 * Admin users can preview draft content — draft lessons are visible to admins
 * but return 404 for regular users.
 */
export default async function LessonPage({ params }: LessonPageProps) {
  const { track: trackSlug, lesson: lessonSlug } = await params;

  // Try to get published lesson first (for all users)
  let lessonData = getLessonBySlug(trackSlug, lessonSlug);
  let isDraftPreview = false;

  // If not found, check if admin → show draft preview
  if (!lessonData) {
    const session = await getSession();
    if (session?.user.isAdmin) {
      lessonData = getLessonBySlugAdmin(trackSlug, lessonSlug);
      isDraftPreview = lessonData?.status === "draft";
    }
  }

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

  // Pre-process code blocks with Shiki syntax highlighting
  const highlightedContent = await highlightContentBlocks(lessonData.content);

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
      {isDraftPreview && (
        <div className="mb-6 rounded-md border border-amber-500/30 bg-amber-500/10 p-4">
          <p className="text-sm font-medium text-amber-400">
            ⚠ Draft Preview — This lesson is not published and is only visible to admins.
          </p>
        </div>
      )}
      {highlightedContent.length > 0 ? (
        <ContentRenderer content={highlightedContent} />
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
