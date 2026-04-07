"use client";

import { TrackCard } from "@/components/TrackCard";
import type { ApiTrack } from "@/types";

interface LandingTrackCardsProps {
  tracks: ApiTrack[];
}

/**
 * LandingTrackCards — client wrapper for rendering TrackCards on the landing page.
 * Necessary because TrackCard uses hooks (useAuth, progress subscription).
 */
export function LandingTrackCards({ tracks }: LandingTrackCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tracks.map((track) => (
        <TrackCard key={track.id} track={track} />
      ))}
    </div>
  );
}
