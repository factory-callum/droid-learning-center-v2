"use client";

import Link from "next/link";
import { CompletionToggle } from "@/components/CompletionToggle";

interface LessonNavItem {
  slug: string;
  title: string;
}

interface LessonViewProps {
  /** Track metadata. */
  track: {
    slug: string;
    title: string;
  };
  /** Lesson metadata. */
  lesson: {
    slug: string;
    title: string;
    order: number;
    duration: number;
  };
  /** First lesson slug in the track (for breadcrumb link). */
  firstLessonSlug: string;
  /** Previous lesson in the track, or null if first. */
  prevLesson: LessonNavItem | null;
  /** Next lesson in the track, or null if last. */
  nextLesson: LessonNavItem | null;
  children: React.ReactNode;
}

/**
 * LessonView — wraps lesson content with breadcrumbs, completion toggle,
 * and prev/next navigation.
 *
 * Edge cases:
 * - First lesson in a track: no Prev button.
 * - Last lesson in a track: no Next button.
 */
export function LessonView({
  track,
  lesson,
  firstLessonSlug,
  prevLesson,
  nextLesson,
  children,
}: LessonViewProps) {

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="px-4 py-3 sm:px-6">
        <ol className="flex flex-wrap items-center gap-1 font-mono text-xs text-neutral-500">
          <li>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center py-1 transition-colors hover:text-neutral-300 sm:min-h-0"
            >
              Home
            </Link>
          </li>
          <li aria-hidden="true" className="text-neutral-700">
            &gt;
          </li>
          <li>
            <Link
              href="/tracks"
              className="inline-flex min-h-[44px] items-center py-1 transition-colors hover:text-neutral-300 sm:min-h-0"
            >
              Tracks
            </Link>
          </li>
          <li aria-hidden="true" className="text-neutral-700">
            &gt;
          </li>
          <li>
            <Link
              href={`/tracks/${track.slug}/${firstLessonSlug}`}
              className="inline-flex min-h-[44px] items-center py-1 transition-colors hover:text-neutral-300 sm:min-h-0"
            >
              {track.title}
            </Link>
          </li>
          <li aria-hidden="true" className="text-neutral-700">
            &gt;
          </li>
          <li>
            <span className="inline-flex min-h-[44px] items-center py-1 text-neutral-200 sm:min-h-0" aria-current="page">
              {lesson.title}
            </span>
          </li>
        </ol>
      </nav>

      {/* Lesson content */}
      <div className="flex-1 px-4 py-4 sm:px-6">
        <article className="prose mx-auto max-w-3xl overflow-hidden">
          <h1>{lesson.title}</h1>
          <p className="text-sm text-neutral-500">
            {track.title} · Lesson {lesson.order} · {lesson.duration} min
          </p>
          {children}
        </article>
      </div>

      {/* Bottom bar: completion toggle + prev/next */}
      <div className="border-t border-dashed border-neutral-800 px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Completion toggle — key forces remount on navigation so stale
              trackSlug/lessonSlug props from the previous page can't fire. */}
          <CompletionToggle
            key={`${track.slug}/${lesson.slug}`}
            trackSlug={track.slug}
            lessonSlug={lesson.slug}
          />

          {/* Prev / Next navigation */}
          <div className="flex items-center gap-2">
            {prevLesson ? (
              <Link
                href={`/tracks/${track.slug}/${prevLesson.slug}`}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-sm border border-neutral-800 px-3 py-1.5 font-mono text-xs uppercase tracking-wide text-neutral-400 transition-colors hover:border-neutral-600 hover:text-neutral-200"
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M8 2L4 6l4 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Prev
              </Link>
            ) : (
              <span
                className="inline-flex min-h-[44px] items-center gap-1 rounded-sm border border-neutral-900 px-3 py-1.5 font-mono text-xs uppercase tracking-wide text-neutral-700"
                aria-disabled="true"
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M8 2L4 6l4 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Prev
              </span>
            )}

            {nextLesson ? (
              <Link
                href={`/tracks/${track.slug}/${nextLesson.slug}`}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-sm border border-neutral-800 px-3 py-1.5 font-mono text-xs uppercase tracking-wide text-neutral-400 transition-colors hover:border-neutral-600 hover:text-neutral-200"
              >
                Next
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 2l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
            ) : (
              <span
                className="inline-flex min-h-[44px] items-center gap-1 rounded-sm border border-neutral-900 px-3 py-1.5 font-mono text-xs uppercase tracking-wide text-neutral-700"
                aria-disabled="true"
              >
                Next
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 2l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
