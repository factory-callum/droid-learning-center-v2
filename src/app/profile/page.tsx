"use client";

import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, useReducer } from "react";
import { getAllTracks } from "@/content/tracks";
import {
  getTrackProgressFromSnapshot,
  subscribeProgress,
  getProgressSnapshot,
  getProgressServerSnapshot,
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
// Celebration state management via useReducer (avoids setState-in-effect lint)
// ---------------------------------------------------------------------------

/** localStorage key used to persist that the celebration has already been shown. */
const CELEBRATION_SHOWN_KEY = "dlc-celebration-shown";

interface CelebrationState {
  showCelebration: boolean;
  prevWhisperer: boolean | null;
}

type CelebrationAction =
  | { type: "check"; currentlyEarned: boolean; alreadyShown: boolean }
  | { type: "dismiss" };

/**
 * Pure reducer — NO localStorage reads or writes.
 *
 * React 18 StrictMode double-invokes reducers; side-effects here would cause
 * the first invocation to write `celebration-shown=true` and the second
 * (which React actually uses) to read that flag and skip celebration.
 *
 * localStorage syncing is handled by a dedicated useEffect below.
 */
function celebrationReducer(
  state: CelebrationState,
  action: CelebrationAction,
): CelebrationState {
  switch (action.type) {
    case "check": {
      // First mount: prevWhisperer is null. If the badge is already earned
      // and we haven't shown the celebration before, trigger it now.
      const isFirstCheck = state.prevWhisperer === null;
      if (isFirstCheck) {
        const shouldCelebrate = action.currentlyEarned && !action.alreadyShown;
        return {
          showCelebration: shouldCelebrate,
          prevWhisperer: action.currentlyEarned,
        };
      }

      // Subsequent updates: standard locked→unlocked transition.
      const wasLocked = state.prevWhisperer === false;
      const justEarned = wasLocked && action.currentlyEarned;
      return {
        showCelebration: justEarned || state.showCelebration,
        prevWhisperer: action.currentlyEarned,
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
 * Badge states are derived from progress data in localStorage (not stored
 * separately). The Droid Whisperer badge triggers a confetti celebration
 * on transition from locked → unlocked.
 */
export default function ProfilePage() {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();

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
  });
  // Derive badge states from the progress snapshot.
  const badgeStates = getAllBadgeStatesFromSnapshot(progressSnapshot);

  // Check for Droid Whisperer transition on each progress change.
  // useReducer dispatch is stable and safe within effects.
  // localStorage is read HERE (outside the reducer) to keep the reducer pure.
  useEffect(() => {
    const currentlyEarned = badgeStates.droidWhisperer;
    const alreadyShown =
      localStorage.getItem(CELEBRATION_SHOWN_KEY) === "true";
    dispatchCelebration({ type: "check", currentlyEarned, alreadyShown });
  }, [badgeStates.droidWhisperer, dispatchCelebration]);

  // Sync localStorage based on celebration state changes:
  // - Clear flag when badge is revoked (so re-earning can trigger again).
  // Note: The celebration-shown flag is written when confetti completes
  // (in the onComplete handler below), NOT when showCelebration turns true.
  // This avoids a StrictMode race: React double-mounts the component, and
  // writing the flag on the first mount would cause the second mount to
  // read alreadyShown=true and skip the celebration entirely.
  useEffect(() => {
    if (!celebration.showCelebration && celebration.prevWhisperer === false) {
      // Badge was revoked — clear the flag so re-earning can trigger again.
      localStorage.removeItem(CELEBRATION_SHOWN_KEY);
    }
  }, [celebration.showCelebration, celebration.prevWhisperer]);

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

  const tracks = getAllTracks();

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
              {tracks.map((track) => {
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
              })}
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
