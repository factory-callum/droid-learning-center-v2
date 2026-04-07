"use client";

import { useState, useEffect, useRef, useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  isLessonCompleteFromSnapshot,
  getTrackProgressFromSnapshot,
  subscribeProgress,
  getProgressSnapshot,
  getProgressServerSnapshot,
} from "@/lib/progress";
import type { SidebarTrack } from "@/types";

interface LessonSidebarProps {
  /** All tracks with their lessons, fetched server-side. */
  sidebarTracks: SidebarTrack[];
}

/**
 * LessonSidebar — displays all tracks and their lessons in a collapsible sidebar.
 *
 * Desktop: fixed 280px sidebar on the left.
 * Mobile (≤640px): hidden by default; opened via an external hamburger button
 *   as an overlay with close / outside-tap / Escape dismissal.
 */
export function LessonSidebar({ sidebarTracks }: LessonSidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Subscribe to progress changes so checkmarks and counts re-render
  const progressSnapshot = useSyncExternalStore(
    subscribeProgress,
    getProgressSnapshot,
    getProgressServerSnapshot,
  );

  // Determine which track sections to keep expanded (at least the current track)
  const [expandedTracks, setExpandedTracks] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    // Expand all tracks by default for good UX
    sidebarTracks.forEach((t) => initial.add(t.slug));
    return initial;
  });

  const toggleTrack = useCallback((trackSlug: string) => {
    setExpandedTracks((prev) => {
      const next = new Set(prev);
      if (next.has(trackSlug)) {
        next.delete(trackSlug);
      } else {
        next.add(trackSlug);
      }
      return next;
    });
  }, []);

  // Close overlay on Escape
  useEffect(() => {
    if (!mobileOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  // Lock body scroll when mobile overlay is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  // Close mobile overlay when navigating (pathname changes)
  const prevPathname = useRef(pathname);
  useEffect(() => {
    if (prevPathname.current !== pathname) {
      prevPathname.current = pathname;
      // Wrap in setTimeout to avoid synchronous setState in effect body
      const id = setTimeout(() => setMobileOpen(false), 0);
      return () => clearTimeout(id);
    }
  }, [pathname]);

  /** The sidebar content shared between desktop and mobile views. */
  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Sidebar header */}
      <div className="flex items-center justify-between border-b border-dashed border-neutral-800 px-4 py-3">
        <span className="font-mono text-xs font-semibold uppercase tracking-wide text-neutral-400">
          All Tracks
        </span>
        {/* Close button — mobile only */}
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="flex h-11 w-11 items-center justify-center rounded-sm text-neutral-400 transition-colors hover:text-neutral-100 sm:hidden"
          aria-label="Close sidebar"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M4 4l8 8M12 4L4 12"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      {/* Track list */}
      <nav
        aria-label="Lesson navigation"
        className="flex-1 overflow-y-auto px-2 py-2"
      >
        {sidebarTracks.map((track) => {
          const trackLessons = track.lessons;
          const progress = getTrackProgressFromSnapshot(
            track.slug,
            progressSnapshot,
          );
          const isExpanded = expandedTracks.has(track.slug);

          return (
            <div key={track.slug} className="mb-1">
              {/* Track header (expandable) */}
              <button
                type="button"
                onClick={() => toggleTrack(track.slug)}
                className="flex min-h-[44px] w-full items-center justify-between rounded-sm px-2 py-2 text-left transition-colors hover:bg-neutral-1000 sm:min-h-0"
                aria-expanded={isExpanded}
              >
                <span className="font-mono text-xs font-semibold uppercase tracking-wide text-neutral-300">
                  {track.title}
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-neutral-500">
                    {progress.completed}/{progress.total}
                  </span>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 12 12"
                    fill="none"
                    aria-hidden="true"
                    className={`text-neutral-600 transition-transform duration-150 ${
                      isExpanded ? "rotate-90" : ""
                    }`}
                  >
                    <path
                      d="M4 2l4 4-4 4"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </button>

              {/* Lessons list */}
              {isExpanded && (
                <ul className="ml-2 border-l border-neutral-900 pl-2">
                  {trackLessons.map((lesson) => {
                    const lessonPath = `/tracks/${track.slug}/${lesson.slug}`;
                    const isCurrent = pathname === lessonPath;
                    const completed = isLessonCompleteFromSnapshot(
                      track.slug,
                      lesson.slug,
                      progressSnapshot,
                    );

                    return (
                      <li key={lesson.slug}>
                        <Link
                          href={lessonPath}
                          className={`flex min-h-[44px] items-center gap-2 rounded-sm px-2 py-1.5 text-xs transition-colors sm:min-h-0 ${
                            isCurrent
                              ? "bg-accent-100/15 text-accent-100"
                              : "text-neutral-400 hover:bg-neutral-1000 hover:text-neutral-200"
                          }`}
                          aria-current={isCurrent ? "page" : undefined}
                        >
                          {/* Status indicator */}
                          {completed ? (
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 14 14"
                              fill="none"
                              aria-label="Completed"
                              className="shrink-0 text-[var(--color-success)]"
                            >
                              <circle
                                cx="7"
                                cy="7"
                                r="6"
                                stroke="currentColor"
                                strokeWidth="1.2"
                                fill="currentColor"
                                fillOpacity="0.15"
                              />
                              <path
                                d="M4.5 7l1.8 1.8 3.2-3.6"
                                stroke="currentColor"
                                strokeWidth="1.3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          ) : (
                            <span
                              className={`flex h-[14px] w-[14px] shrink-0 items-center justify-center rounded-full border text-[9px] font-semibold ${
                                isCurrent
                                  ? "border-accent-100/50 text-accent-100"
                                  : "border-neutral-700 text-neutral-600"
                              }`}
                              aria-label={`Lesson ${lesson.order}`}
                            >
                              {lesson.order}
                            </span>
                          )}
                          <span className="truncate font-mono">{lesson.title}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      {/* Mobile hamburger trigger */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="fixed bottom-4 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-neutral-700 bg-dark-base-secondary shadow-lg transition-colors hover:border-accent-100/50 sm:hidden"
        aria-label="Open lesson sidebar"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3 5h14M3 10h14M3 15h14"
            stroke="var(--accent-100)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {/* Desktop sidebar */}
      <aside
        className="hidden w-[280px] shrink-0 border-r border-dashed border-neutral-800 bg-dark-base-primary sm:block"
        aria-label="Lesson sidebar"
      >
        {sidebarContent}
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/60 sm:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
            data-testid="sidebar-backdrop"
          />
          {/* Sidebar panel */}
          <aside
            className="fixed inset-y-0 left-0 z-50 w-[280px] border-r border-dashed border-neutral-800 bg-dark-base-primary sm:hidden"
            aria-label="Lesson sidebar"
          >
            {sidebarContent}
          </aside>
        </>
      )}
    </>
  );
}
