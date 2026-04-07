"use client";

import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, useReducer, useState, useRef } from "react";
import {
  getTrackProgressFromSnapshot,
  subscribeProgress,
  getProgressSnapshot,
  getProgressServerSnapshot,
  initializeProgress,
  setTrackLessonsFromSidebarData,
} from "@/lib/progress";
import { getAllBadgeStatesFromSnapshot } from "@/lib/badges";
import { ProgressBar } from "@/components/ProgressBar";
import { Badge } from "@/components/Badge";
import { Confetti } from "@/components/Confetti";

/** Human-readable labels for each track badge. */
const TRACK_BADGE_LABELS: Record<string, string> = {
  "first-session": "First Session",
  "project-setup": "Project Setup",
  "daily-workflow": "Daily Workflow",
  customization: "Customization & Automation",
  "scaling-up": "Scaling Up",
};

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface TrackInfo {
  slug: string;
  title: string;
  lessonCount: number;
  lessons?: Array<{ slug: string }>;
}

// ---------------------------------------------------------------------------
// Celebration state management via useReducer (avoids setState-in-effect lint)
// ---------------------------------------------------------------------------

/** localStorage key used to persist that the celebration has already been shown. */
const CELEBRATION_SHOWN_KEY = "dlc-celebration-shown";

interface CelebrationState {
  showCelebration: boolean;
  prevWhisperer: boolean | null;
  /** Whether the badge was ever observed as earned during this session.
   *  Used to distinguish genuine revocation (earned → lost) from initial
   *  loading transitions (null → false → true). */
  wasEverEarned: boolean;
}

type CelebrationAction =
  | { type: "check"; currentlyEarned: boolean; alreadyShown: boolean }
  | { type: "dismiss" };

/**
 * Pure reducer — NO localStorage reads or writes.
 */
function celebrationReducer(
  state: CelebrationState,
  action: CelebrationAction,
): CelebrationState {
  switch (action.type) {
    case "check": {
      const isFirstCheck = state.prevWhisperer === null;
      if (isFirstCheck) {
        const shouldCelebrate = action.currentlyEarned && !action.alreadyShown;
        return {
          showCelebration: shouldCelebrate,
          prevWhisperer: action.currentlyEarned,
          wasEverEarned: state.wasEverEarned || action.currentlyEarned,
        };
      }

      const wasLocked = state.prevWhisperer === false;
      const justEarned = wasLocked && action.currentlyEarned;
      // Only celebrate if just earned AND not already shown (prevents replay
      // when progress loads asynchronously causing false→true transition on revisit)
      return {
        showCelebration: (justEarned && !action.alreadyShown) || state.showCelebration,
        prevWhisperer: action.currentlyEarned,
        wasEverEarned: state.wasEverEarned || action.currentlyEarned,
      };
    }
    case "dismiss":
      return { ...state, showCelebration: false };
  }
}

/**
 * Profile page — shows user info, per-track progress, track badges, and
 * the Droid Whisperer badge. Auth-gated: unauthenticated users redirect
 * to /login.
 *
 * Progress and badge states are derived from API-backed progress data.
 * The Droid Whisperer badge triggers a confetti celebration on transition
 * from locked → unlocked.
 */
export default function ProfilePage() {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();

  // Track data fetched from the content API
  const [tracks, setTracks] = useState<TrackInfo[]>([]);
  const [tracksLoaded, setTracksLoaded] = useState(false);
  const [tracksError, setTracksError] = useState<string | null>(null);
  /** Whether the initial progress load has completed (for cross-visit revocation check). */
  const [progressInitialized, setProgressInitialized] = useState(false);
  const crossVisitCheckDone = useRef(false);

  // Subscribe to progress changes so badges and bars re-render reactively.
  const progressSnapshot = useSyncExternalStore(
    subscribeProgress,
    getProgressSnapshot,
    getProgressServerSnapshot,
  );

  // Celebration state: tracks locked→unlocked transition for Droid Whisperer.
  const [celebration, dispatchCelebration] = useReducer(celebrationReducer, {
    showCelebration: false,
    prevWhisperer: null,
    wasEverEarned: false,
  });

  // Derive badge states from the progress snapshot.
  const badgeStates = getAllBadgeStatesFromSnapshot(progressSnapshot);

  // Fetch tracks data from API and initialize progress
  useEffect(() => {
    if (!isAuthenticated) return;

    let cancelled = false;

    async function loadData() {
      try {
        // Fetch all tracks to get titles and lesson counts
        const tracksRes = await fetch("/api/tracks", {
          credentials: "include",
        });

        if (!tracksRes.ok) {
          if (!cancelled) {
            setTracksError("Failed to load track data. Please try refreshing the page.");
            setTracksLoaded(true);
          }
          return;
        }

        if (!cancelled) {
          const tracksData = await tracksRes.json();
          const allTracks: TrackInfo[] = (
            tracksData.tracks ?? tracksData ?? []
          ).map(
            (t: {
              slug: string;
              title: string;
              lessonCount: number;
            }) => ({
              slug: t.slug,
              title: t.title,
              lessonCount: t.lessonCount,
            }),
          );
          setTracks(allTracks);

          // Fetch lessons for each track to get slugs (for stale slug filtering)
          const tracksWithLessons: Array<{
            slug: string;
            lessons: Array<{ slug: string }>;
          }> = [];

          await Promise.all(
            allTracks.map(async (track) => {
              try {
                const trackRes = await fetch(`/api/tracks/${track.slug}`, {
                  credentials: "include",
                });
                if (trackRes.ok) {
                  const trackData = await trackRes.json();
                  const lessons = trackData.track?.lessons ?? trackData.lessons ?? [];
                  tracksWithLessons.push({
                    slug: track.slug,
                    lessons: lessons.map((l: { slug: string }) => ({
                      slug: l.slug,
                    })),
                  });
                }
              } catch {
                // Ignore per-track errors
              }
            }),
          );

          if (!cancelled) {
            setTrackLessonsFromSidebarData(tracksWithLessons);
            setTracksLoaded(true);
          }
        }

        // Initialize progress from API
        if (!cancelled) {
          await initializeProgress();
          if (!cancelled) {
            setProgressInitialized(true);
          }
        }
      } catch {
        // Network error — show error state
        if (!cancelled) {
          setTracksError("Failed to load track data. Please try refreshing the page.");
          setTracksLoaded(true);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  // Check for Droid Whisperer transition on each progress change.
  useEffect(() => {
    const currentlyEarned = badgeStates.droidWhisperer;
    const alreadyShown =
      localStorage.getItem(CELEBRATION_SHOWN_KEY) === "true";
    dispatchCelebration({ type: "check", currentlyEarned, alreadyShown });
  }, [badgeStates.droidWhisperer, dispatchCelebration]);

  // Sync localStorage based on celebration state changes:
  // Only clear the flag on genuine revocation (badge was earned before and is now lost),
  // not on initial loading transitions (where prevWhisperer goes from null → false).
  useEffect(() => {
    if (
      !celebration.showCelebration &&
      celebration.prevWhisperer === false &&
      celebration.wasEverEarned
    ) {
      localStorage.removeItem(CELEBRATION_SHOWN_KEY);
    }
  }, [celebration.showCelebration, celebration.prevWhisperer, celebration.wasEverEarned]);

  // Cross-visit revocation: after progress is fully initialized from the API
  // and badge state has been recomputed (via the reactive progressSnapshot),
  // if the badge is NOT earned but the celebration flag is set from a previous
  // visit, clear the flag so re-earning triggers confetti again.
  // Runs only once per mount (crossVisitCheckDone ref prevents re-runs).
  useEffect(() => {
    if (!progressInitialized || crossVisitCheckDone.current) return;
    crossVisitCheckDone.current = true;

    if (!badgeStates.droidWhisperer) {
      const flagSet = localStorage.getItem(CELEBRATION_SHOWN_KEY) === "true";
      if (flagSet) {
        localStorage.removeItem(CELEBRATION_SHOWN_KEY);
      }
    }
  }, [progressInitialized, badgeStates.droidWhisperer]);

  // Auth gate: redirect unauthenticated users (wait for loading to finish)
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace("/login?returnUrl=" + encodeURIComponent("/profile"));
    }
  }, [isAuthenticated, loading, router]);

  if (loading || !isAuthenticated || !user) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4">
        <div className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-neutral-700 border-t-accent-100" />
        <p className="font-mono text-sm text-neutral-400">
          Redirecting to login…
        </p>
      </div>
    );
  }

  return (
    <>
      <title>Profile | Droid Learning Center</title>

      {/* Confetti celebration for Droid Whisperer */}
      <Confetti
        active={celebration.showCelebration}
        duration={4000}
        onComplete={() => {
          localStorage.setItem(CELEBRATION_SHOWN_KEY, "true");
          dispatchCelebration({ type: "dismiss" });
        }}
      />

      <div className="flex-1 bg-dark-base-primary px-4 py-12">
        <div className="mx-auto max-w-[800px]">
          {/* User info section */}
          <div className="mb-10 flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-100/20 text-2xl font-bold text-accent-100">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-light-base-primary">
                {user.name}
              </h1>
              <p className="font-mono text-sm text-neutral-400">{user.email}</p>
            </div>
          </div>

          {/* Per-track progress section */}
          <section className="mb-10">
            <h2 className="mb-6 text-lg font-semibold text-light-base-primary">
              Track Progress
            </h2>
            <div className="space-y-4">
              {!tracksLoaded ? (
                <div className="flex items-center justify-center py-8">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-neutral-700 border-t-accent-100" />
                  <span className="ml-3 font-mono text-sm text-neutral-400">
                    Loading progress…
                  </span>
                </div>
              ) : tracksError ? (
                <div className="rounded-md border border-red-800 bg-red-900/20 p-4">
                  <p className="font-mono text-sm text-red-400" role="alert">
                    {tracksError}
                  </p>
                </div>
              ) : (
                tracks.map((track) => {
                  const progress = getTrackProgressFromSnapshot(
                    track.slug,
                    progressSnapshot,
                  );
                  return (
                    <div
                      key={track.slug}
                      className="rounded-md border border-dashed border-neutral-800 bg-dark-base-secondary p-4"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="font-mono text-sm font-semibold text-neutral-200">
                          {track.title}
                        </span>
                        <span className="font-mono text-xs text-neutral-500">
                          {progress.completed}/{progress.total} lessons ·{" "}
                          {progress.percent}%
                        </span>
                      </div>
                      <ProgressBar percent={progress.percent} size="sm" />
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Badges section */}
          <section>
            <h2 className="mb-6 text-lg font-semibold text-light-base-primary">
              Badges
            </h2>
            <div className="rounded-md border border-dashed border-neutral-800 bg-dark-base-secondary p-6">
              {/* Track badges */}
              <div className="mb-8">
                <h3 className="mb-4 font-mono text-xs font-semibold uppercase tracking-wide text-neutral-400">
                  Track Badges
                </h3>
                <div className="flex flex-wrap justify-center gap-6 sm:justify-start">
                  {tracks.map((track) => (
                    <Badge
                      key={track.slug}
                      label={
                        TRACK_BADGE_LABELS[track.slug] ?? track.title
                      }
                      unlocked={badgeStates.trackBadges[track.slug] ?? false}
                    />
                  ))}
                </div>
              </div>

              {/* Droid Whisperer badge */}
              <div className="border-t border-dashed border-neutral-800 pt-6">
                <h3 className="mb-4 font-mono text-xs font-semibold uppercase tracking-wide text-neutral-400">
                  Master Badge
                </h3>
                <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:gap-6">
                  <Badge
                    label="Droid Whisperer"
                    unlocked={badgeStates.droidWhisperer}
                    size={100}
                  />
                  <div className="text-center sm:text-left">
                    <p className="font-mono text-sm text-neutral-300">
                      {badgeStates.droidWhisperer
                        ? "🎉 Congratulations! You've mastered all tracks and earned the Droid Whisperer badge."
                        : "Complete all 27 lessons across 5 tracks to earn the ultimate Droid Whisperer badge."}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
