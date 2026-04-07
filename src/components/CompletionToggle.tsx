"use client";

import { useSyncExternalStore, useCallback, useState } from "react";
import { useAuth } from "@/lib/auth";
import {
  isLessonCompleteFromSnapshot,
  markLessonComplete,
  markLessonIncomplete,
  subscribeProgress,
  getProgressSnapshot,
  getProgressServerSnapshot,
} from "@/lib/progress";

interface CompletionToggleProps {
  trackSlug: string;
  lessonSlug: string;
}

export function CompletionToggle({
  trackSlug,
  lessonSlug,
}: CompletionToggleProps) {
  const [isToggling, setIsToggling] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const { isAuthenticated } = useAuth();

  // Subscribe to progress store so the component re-renders on change
  const progressSnapshot = useSyncExternalStore(
    subscribeProgress,
    getProgressSnapshot,
    getProgressServerSnapshot,
  );

  const completed = isLessonCompleteFromSnapshot(
    trackSlug,
    lessonSlug,
    progressSnapshot,
  );

  const handleToggle = useCallback(async () => {
    if (!isAuthenticated) {
      setShowLoginPrompt(true);
      return;
    }
    setIsToggling(true);
    try {
      if (completed) {
        await markLessonIncomplete(trackSlug, lessonSlug);
      } else {
        await markLessonComplete(trackSlug, lessonSlug);
      }
    } finally {
      setIsToggling(false);
    }
  }, [completed, trackSlug, lessonSlug, isAuthenticated]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={completed}
        disabled={isToggling}
        className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-dark-base-primary ${
          completed
            ? "bg-color-success/15 text-[var(--color-success)] border border-[var(--color-success)]/30 hover:bg-color-success/25 focus:ring-[var(--color-success)]"
            : "bg-accent-100/15 text-accent-100 border border-accent-100/30 hover:bg-accent-100/25 focus:ring-accent-100"
        } ${isToggling ? "opacity-70 cursor-wait" : ""}`}
      >
        {completed ? (
          <>
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M13.5 4.5L6 12L2.5 8.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Completed ✓
          </>
        ) : (
          "Mark as Complete"
        )}
      </button>
      {showLoginPrompt && !isAuthenticated && (
        <div
          role="alert"
          className="absolute left-0 top-full z-10 mt-2 w-64 rounded-lg border border-neutral-700 bg-dark-base-secondary p-3 shadow-lg"
        >
          <p className="mb-2 font-mono text-xs text-neutral-300">
            Log in to track progress
          </p>
          <a
            href="/login"
            className="inline-flex min-h-[36px] items-center rounded-md bg-accent-100/15 px-3 py-1.5 font-mono text-xs text-accent-100 transition-colors hover:bg-accent-100/25"
          >
            Go to Login
          </a>
          <button
            type="button"
            onClick={() => setShowLoginPrompt(false)}
            className="ml-2 inline-flex min-h-[36px] items-center rounded-md px-2 py-1.5 font-mono text-xs text-neutral-500 transition-colors hover:text-neutral-300"
            aria-label="Dismiss login prompt"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
