"use client";

import { TrackCard } from "@/components/TrackCard";
import type { ApiTrack } from "@/types";

interface TracksGridProps {
  tracks: ApiTrack[];
}

/**
 * TracksGrid — client wrapper for rendering the grid of TrackCards.
 * Needed because TrackCard uses hooks (auth, progress).
 */
export function TracksGrid({ tracks }: TracksGridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tracks.map((track) => (
        <TrackCard key={track.id} track={track} />
      ))}
    </div>
  );
}
