"use client";

import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getAllTracks } from "@/content/tracks";
import { getTrackProgress } from "@/lib/progress";
import { ProgressBar } from "@/components/ProgressBar";

/**
 * Profile page — shows user info, per-track progress placeholders, and badge
 * placeholders. Auth-gated: unauthenticated users redirect to /login.
 *
 * Full badge and progress visualisation is delivered in certification-polish milestone.
 */
export default function ProfilePage() {
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login?returnUrl=" + encodeURIComponent("/profile"));
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated || !user) {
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
                const progress = getTrackProgress(track.slug);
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

          {/* Badges placeholder */}
          <section>
            <h2 className="mb-6 text-lg font-semibold text-light-base-primary">
              Badges
            </h2>
            <div className="rounded-md border border-dashed border-neutral-800 bg-dark-base-secondary p-8 text-center">
              <p className="font-mono text-sm text-neutral-500">
                Badge display coming soon. Complete tracks to earn badges!
              </p>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
