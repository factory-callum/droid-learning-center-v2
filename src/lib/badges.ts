// ---------------------------------------------------------------------------
// API-backed badge computation
//
// Badge states are derived from progress data:
// - Track badge: earned when all published lessons in that track are complete
// - Droid Whisperer: earned when all track badges are earned
//
// Uses the progress store for client-side computation. The GET /api/badges
// endpoint does the same server-side computation, which we can use for
// validation or initial load.
// ---------------------------------------------------------------------------

import {
  getTrackProgress,
  getTrackProgressFromSnapshot,
} from "@/lib/progress";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AllBadgeStates {
  trackBadges: Record<string, boolean>;
  droidWhisperer: boolean;
}

/** Shape returned by GET /api/badges */
export interface ApiBadgesResponse {
  trackBadges: Record<string, boolean>;
  droidWhisperer: boolean;
  totalCompleted: number;
  totalLessons: number;
}

// ---------------------------------------------------------------------------
// Track slugs (canonical order)
// ---------------------------------------------------------------------------

const TRACK_SLUGS = [
  "first-session",
  "project-setup",
  "daily-workflow",
  "customization",
  "scaling-up",
];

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
  return TRACK_SLUGS.every((slug) => isTrackBadgeEarned(slug));
}

/**
 * Snapshot-based Droid Whisperer evaluation for SSR-safe client rendering.
 */
export function isDroidWhispererEarnedFromSnapshot(snapshot: string): boolean {
  return TRACK_SLUGS.every((slug) =>
    isTrackBadgeEarnedFromSnapshot(slug, snapshot),
  );
}

/**
 * Returns the badge state for every track plus the Droid Whisperer badge.
 */
export function getAllBadgeStates(): AllBadgeStates {
  const trackBadges: Record<string, boolean> = {};
  for (const slug of TRACK_SLUGS) {
    trackBadges[slug] = isTrackBadgeEarned(slug);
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
  for (const slug of TRACK_SLUGS) {
    trackBadges[slug] = isTrackBadgeEarnedFromSnapshot(slug, snapshot);
  }
  return {
    trackBadges,
    droidWhisperer: isDroidWhispererEarnedFromSnapshot(snapshot),
  };
}

/**
 * Fetch badge states from the API.
 * Returns null if the user is not authenticated or fetch fails.
 */
export async function fetchBadges(): Promise<ApiBadgesResponse | null> {
  if (typeof window === "undefined") return null;

  try {
    const res = await fetch("/api/badges", { credentials: "include" });
    if (res.ok) {
      return (await res.json()) as ApiBadgesResponse;
    }
    return null;
  } catch {
    return null;
  }
}
