"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ProgressBar } from "@/components/ProgressBar";
import {
  getTrackProgressFromSnapshot,
  subscribeProgress,
  getProgressSnapshot,
  getProgressServerSnapshot,
} from "@/lib/progress";
import { useAuth } from "@/lib/auth";
import { getTrackLessons } from "@/content/tracks";
import type { Track } from "@/types";

interface TrackCardProps {
  track: Track;
}

/**
 * TrackCard — displays a single track with metadata, progress, and lock state.
 *
 * Shows title, description, lesson count, estimated duration, progress bar,
 * and a lock indicator for gated tracks (3-5) when the user is unauthenticated.
 */
export function TrackCard({ track }: TrackCardProps) {
  const { isAuthenticated } = useAuth();

  // Subscribe to progress changes so progress bar updates in real time
  const progressSnapshot = useSyncExternalStore(
    subscribeProgress,
    getProgressSnapshot,
    getProgressServerSnapshot,
  );

  const progress = getTrackProgressFromSnapshot(track.slug, progressSnapshot);
  const isLocked = track.requiresAuth && !isAuthenticated;
  const lessons = getTrackLessons(track.slug);

  // Calculate total duration from lessons
  const totalMinutes = lessons.reduce((sum, lesson) => {
    const match = lesson.duration.match(/(\d+)/);
    return sum + (match ? parseInt(match[1], 10) : 0);
  }, 0);

  const firstLessonSlug = lessons[0]?.slug ?? "";
  const href = `/tracks/${track.slug}/${firstLessonSlug}`;

  // Always link to the track/lesson route. Auth gating happens at the lesson level
  // via LoginGate, not at the track card level. This ensures tracks 3-5 link to
  // their content routes even when unauthenticated.
  return (
    <Link
      href={href}
      className="group relative flex flex-col rounded-md border border-dashed border-neutral-800 bg-dark-base-secondary p-5 transition-colors duration-150 hover:border-neutral-600"
      data-track-slug={track.slug}
    >
      {/* Lock indicator for gated tracks */}
      {isLocked && (
        <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-sm bg-neutral-900 px-2 py-1">
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="2.5"
              y="5.5"
              width="7"
              height="5"
              rx="1"
              fill="var(--neutral-500)"
            />
            <path
              d="M4 5.5V4a2 2 0 0 1 4 0v1.5"
              stroke="var(--neutral-500)"
              strokeWidth="1.2"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-mono text-[10px] uppercase tracking-wide text-neutral-500">
            Login required
          </span>
        </div>
      )}

      {/* Track order label */}
      <span className="mb-2 font-mono text-xs font-semibold uppercase tracking-wide text-accent-100">
        Track {track.order}
      </span>

      {/* Title */}
      <h3 className="mb-2 text-lg font-semibold text-light-base-primary transition-colors group-hover:text-accent-100">
        {track.title}
      </h3>

      {/* Description */}
      <p className="mb-4 flex-1 text-sm text-neutral-400">
        {track.description}
      </p>

      {/* Metadata */}
      <div className="mb-3 flex items-center gap-3 font-mono text-xs text-neutral-500">
        <span>
          {track.lessonCount} {track.lessonCount === 1 ? "lesson" : "lessons"}
        </span>
        <span className="text-neutral-700">·</span>
        <span>{totalMinutes} min</span>
      </div>

      {/* Progress bar */}
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <ProgressBar percent={progress.percent} size="sm" />
        </div>
        <span className="font-mono text-[10px] text-neutral-500">
          {progress.percent}%
        </span>
      </div>
    </Link>
  );
}
