import { tracks } from "@/content/tracks";
import { getTrackProgress, getTrackProgressFromSnapshot } from "@/lib/progress";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AllBadgeStates {
  trackBadges: Record<string, boolean>;
  droidWhisperer: boolean;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Checks whether the badge for a given track has been earned.
 * A track badge is earned when ALL lessons in that track are complete.
 */
export function isTrackBadgeEarned(trackSlug: string): boolean {
  const progress = getTrackProgress(trackSlug);
  return progress.total > 0 && progress.completed === progress.total;
}

/**
 * Snapshot-based track badge evaluation for SSR-safe client rendering.
 */
export function isTrackBadgeEarnedFromSnapshot(
  trackSlug: string,
  snapshot: string,
): boolean {
  const progress = getTrackProgressFromSnapshot(trackSlug, snapshot);
  return progress.total > 0 && progress.completed === progress.total;
}

/**
 * Checks whether the "Droid Whisperer" badge has been earned.
 * This requires ALL lessons in ALL 5 tracks to be complete.
 */
export function isDroidWhispererEarned(): boolean {
  return tracks.every((track) => isTrackBadgeEarned(track.slug));
}

/**
 * Snapshot-based Droid Whisperer evaluation for SSR-safe client rendering.
 */
export function isDroidWhispererEarnedFromSnapshot(snapshot: string): boolean {
  return tracks.every((track) =>
    isTrackBadgeEarnedFromSnapshot(track.slug, snapshot),
  );
}

/**
 * Returns the badge state for every track plus the Droid Whisperer badge.
 */
export function getAllBadgeStates(): AllBadgeStates {
  const trackBadges: Record<string, boolean> = {};
  for (const track of tracks) {
    trackBadges[track.slug] = isTrackBadgeEarned(track.slug);
  }
  return {
    trackBadges,
    droidWhisperer: isDroidWhispererEarned(),
  };
}

/**
 * Snapshot-based badge states for SSR-safe client rendering.
 */
export function getAllBadgeStatesFromSnapshot(snapshot: string): AllBadgeStates {
  const trackBadges: Record<string, boolean> = {};
  for (const track of tracks) {
    trackBadges[track.slug] = isTrackBadgeEarnedFromSnapshot(
      track.slug,
      snapshot,
    );
  }
  return {
    trackBadges,
    droidWhisperer: isDroidWhispererEarnedFromSnapshot(snapshot),
  };
}
