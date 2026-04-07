"use client";

import { useEffect } from "react";
import { TrackCard } from "@/components/TrackCard";
import { initializeProgress, setTrackTotals } from "@/lib/progress";
import type { ApiTrack } from "@/types";

interface TracksGridProps {
  tracks: ApiTrack[];
}

/**
 * TracksGrid — client wrapper for rendering the grid of TrackCards.
 * Needed because TrackCard uses hooks (auth, progress).
 * Also initializes the progress store with track totals for progress bars.
 */
export function TracksGrid({ tracks }: TracksGridProps) {
  // Initialize progress store with track totals from the server data
  useEffect(() => {
    setTrackTotals(tracks.map((t) => ({ slug: t.slug, lessonCount: t.lessonCount })));
    initializeProgress();
  }, [tracks]);

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tracks.map((track) => (
        <TrackCard key={track.id} track={track} />
      ))}
    </div>
  );
}
