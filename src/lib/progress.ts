import { getTrackLessons, tracks } from "@/content/tracks";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TrackProgress {
  completed: number;
  total: number;
  percent: number;
}

export interface TotalProgress {
  completed: number;
  total: number;
  percent: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STORAGE_KEY = "dlc-progress";

// ---------------------------------------------------------------------------
// Internal state & subscription (for useSyncExternalStore)
// ---------------------------------------------------------------------------

/** Listeners registered via subscribeProgress. */
let listeners: Array<() => void> = [];

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

function parseStore(raw: string | null | undefined): Record<string, string[]> {
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const normalized: Record<string, string[]> = {};
    for (const [trackSlug, completedLessons] of Object.entries(parsed)) {
      if (Array.isArray(completedLessons)) {
        normalized[trackSlug] = completedLessons.filter(
          (lessonSlug): lessonSlug is string => typeof lessonSlug === "string",
        );
      }
    }

    return normalized;
  } catch {
    return {};
  }
}

// ---------------------------------------------------------------------------
// Low-level helpers
// ---------------------------------------------------------------------------

/**
 * Read the raw progress map from localStorage.
 * Shape: Record<trackSlug, string[]>  (array of completed lesson slugs).
 */
function readStore(): Record<string, string[]> {
  if (typeof window === "undefined") return {};
  return parseStore(localStorage.getItem(STORAGE_KEY));
}

/** Persist the progress map back to localStorage. */
function writeStore(data: Record<string, string[]>): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Validate that a lesson actually belongs to the given track.
 * Returns true when the combination is valid, false otherwise.
 * Used as a guard in markLessonComplete / markLessonIncomplete to
 * prevent stale props from corrupting progress data during navigation.
 */
function isValidTrackLessonPair(
  trackSlug: string,
  lessonSlug: string,
): boolean {
  const trackLessons = getTrackLessons(trackSlug);
  return trackLessons.some((l) => l.slug === lessonSlug);
}

/**
 * Mark a lesson as complete.
 * Updates localStorage and notifies all subscribers.
 * Silently rejects invalid track/lesson combinations.
 */
export function markLessonComplete(
  trackSlug: string,
  lessonSlug: string,
): void {
  if (!isValidTrackLessonPair(trackSlug, lessonSlug)) return;

  const data = readStore();
  const completed = data[trackSlug] ?? [];
  if (!completed.includes(lessonSlug)) {
    data[trackSlug] = [...completed, lessonSlug];
    writeStore(data);
    emitChange();
  }
}

/**
 * Mark a lesson as incomplete (un-complete).
 * Updates localStorage and notifies all subscribers.
 * Silently rejects invalid track/lesson combinations.
 */
export function markLessonIncomplete(
  trackSlug: string,
  lessonSlug: string,
): void {
  if (!isValidTrackLessonPair(trackSlug, lessonSlug)) return;

  const data = readStore();
  const completed = data[trackSlug] ?? [];
  const index = completed.indexOf(lessonSlug);
  if (index !== -1) {
    data[trackSlug] = completed.filter((s) => s !== lessonSlug);
    writeStore(data);
    emitChange();
  }
}

/**
 * Check whether a specific lesson is complete.
 */
export function isLessonComplete(
  trackSlug: string,
  lessonSlug: string,
): boolean {
  const data = readStore();
  const completed = data[trackSlug] ?? [];
  return completed.includes(lessonSlug);
}

/**
 * Snapshot-based lesson completion check for SSR-safe client rendering.
 */
export function isLessonCompleteFromSnapshot(
  trackSlug: string,
  lessonSlug: string,
  snapshot: string,
): boolean {
  const data = parseStore(snapshot);
  const completed = data[trackSlug] ?? [];
  return completed.includes(lessonSlug);
}

function getTrackProgressFromData(
  trackSlug: string,
  data: Record<string, string[]>,
): TrackProgress {
  const trackLessons = getTrackLessons(trackSlug);
  const total = trackLessons.length;
  if (total === 0) {
    return { completed: 0, total: 0, percent: 0 };
  }

  const completedSlugs = data[trackSlug] ?? [];
  // Only count slugs that correspond to actual lessons in the track
  const completed = trackLessons.filter((l) =>
    completedSlugs.includes(l.slug),
  ).length;
  const percent = Math.round((completed / total) * 100);

  return { completed, total, percent };
}

/**
 * Get progress for a single track.
 * Returns completed count, total lesson count, and percentage (0-100, rounded).
 */
export function getTrackProgress(trackSlug: string): TrackProgress {
  return getTrackProgressFromData(trackSlug, readStore());
}

/**
 * Snapshot-based track progress for SSR-safe client rendering.
 */
export function getTrackProgressFromSnapshot(
  trackSlug: string,
  snapshot: string,
): TrackProgress {
  return getTrackProgressFromData(trackSlug, parseStore(snapshot));
}

/**
 * Get total progress across all tracks.
 * Returns completed count, total lesson count, and percentage (0-100, rounded).
 */
export function getTotalProgress(): TotalProgress {
  let completed = 0;
  let total = 0;

  for (const track of tracks) {
    const progress = getTrackProgress(track.slug);
    completed += progress.completed;
    total += progress.total;
  }

  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, percent };
}

/**
 * Subscribe to progress changes.
 * Compatible with React's useSyncExternalStore.
 * Returns an unsubscribe function.
 */
export function subscribeProgress(callback: () => void): () => void {
  listeners = [...listeners, callback];
  return () => {
    listeners = listeners.filter((l) => l !== callback);
  };
}

/**
 * Snapshot function for useSyncExternalStore.
 * Returns the raw progress data as a serialised string so React can detect changes.
 */
export function getProgressSnapshot(): string {
  if (typeof window === "undefined") return "{}";
  return localStorage.getItem(STORAGE_KEY) ?? "{}";
}

/**
 * Server-side snapshot (always empty).
 */
export function getProgressServerSnapshot(): string {
  return "{}";
}
