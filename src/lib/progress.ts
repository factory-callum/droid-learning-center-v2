// ---------------------------------------------------------------------------
// API-backed progress store
//
// Progress data is persisted in the database via /api/progress endpoints.
// A client-side in-memory cache + useSyncExternalStore pattern provides
// reactive updates to all subscribed components.
// ---------------------------------------------------------------------------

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

/** Shape returned by GET /api/progress */
interface ApiProgressEntry {
  lessonId: number;
  slug: string;
  title: string;
  completedAt: string;
}

/** The API returns progress grouped by track slug. */
type ApiProgressResponse = Record<string, ApiProgressEntry[]>;

// ---------------------------------------------------------------------------
// Internal state & subscription (for useSyncExternalStore)
// ---------------------------------------------------------------------------

/** Listeners registered via subscribeProgress. */
let listeners: Array<() => void> = [];

/**
 * Client-side cache of progress data.
 * Shape: Record<trackSlug, string[]> (array of completed lesson slugs).
 * null means "not yet fetched from API".
 */
let progressCache: Record<string, string[]> | null = null;

/**
 * Track lesson totals cache — populated from API response or content data.
 * Shape: Record<trackSlug, {slugs: string[], total: number}>.
 * This is set when we fetch track data from the content API.
 */
let trackLessonsCache: Record<string, { slugs: string[]; total: number }> | null = null;

/** Version counter — incremented on any state change to force snapshot update. */
let stateVersion = 0;

/** Tracks whether a fetch is in-flight to avoid duplicate requests. */
let fetchInFlight = false;

/** Tracks whether the initial fetch has completed at least once. */
let initialFetchDone = false;

/** Debounce timer for rapid toggles. */
let pendingOperations: Map<string, AbortController> = new Map();

function emitChange(): void {
  stateVersion++;
  for (const listener of listeners) {
    listener();
  }
}

// ---------------------------------------------------------------------------
// Cache serialization
// ---------------------------------------------------------------------------

function serializeCache(): string {
  // Include version to ensure snapshot changes when trackLessonsCache updates
  const data = progressCache ?? {};
  return JSON.stringify({ _v: stateVersion, ...data });
}

// ---------------------------------------------------------------------------
// API communication
// ---------------------------------------------------------------------------

/**
 * Fetch progress from the API and update the cache.
 * Only fetches if we haven't fetched yet or are explicitly asked to refresh.
 */
export async function fetchProgress(force = false): Promise<void> {
  if (typeof window === "undefined") return;
  if (!force && initialFetchDone) return;
  if (fetchInFlight) return;

  fetchInFlight = true;
  try {
    const res = await fetch("/api/progress", { credentials: "include" });
    if (res.ok) {
      const data = await res.json();
      const apiProgress: ApiProgressResponse = data.progress ?? {};
      // Convert API response to our cache format: Record<trackSlug, lessonSlug[]>
      const newCache: Record<string, string[]> = {};
      for (const [trackSlug, entries] of Object.entries(apiProgress)) {
        newCache[trackSlug] = entries.map((e) => e.slug);
      }
      progressCache = newCache;
      initialFetchDone = true;
      emitChange();
    } else if (res.status === 401) {
      // Not authenticated — clear cache
      progressCache = {};
      initialFetchDone = true;
      emitChange();
    }
  } catch {
    // Network error — keep existing cache or initialize empty
    if (!progressCache) {
      progressCache = {};
    }
  } finally {
    fetchInFlight = false;
  }
}

/**
 * Fetch track lessons data from /api/tracks to populate totals cache.
 */
export async function fetchTrackLessons(): Promise<void> {
  if (typeof window === "undefined") return;
  if (trackLessonsCache) return;

  try {
    const res = await fetch("/api/tracks", { credentials: "include" });
    if (res.ok) {
      const data = await res.json();
      const allTracks: Array<{ slug: string; lessonCount: number }> = data.tracks ?? data ?? [];
      const cache: Record<string, { slugs: string[]; total: number }> = {};
      for (const track of allTracks) {
        // We only have lessonCount from this endpoint; individual slugs come from progress
        cache[track.slug] = { slugs: [], total: track.lessonCount };
      }
      trackLessonsCache = cache;

      // Also fetch detailed lessons for each track to get all slugs
      for (const track of allTracks) {
        try {
          const trackRes = await fetch(`/api/tracks/${track.slug}`, { credentials: "include" });
          if (trackRes.ok) {
            const trackData = await trackRes.json();
            const trackLessons: Array<{ slug: string }> = trackData.lessons ?? [];
            if (cache[track.slug]) {
              cache[track.slug].slugs = trackLessons.map((l) => l.slug);
              cache[track.slug].total = trackLessons.length;
            }
          }
        } catch {
          // Ignore individual track fetch errors
        }
      }
    }
  } catch {
    // Network error — leave cache null
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Initialize the progress store by fetching from API.
 * Should be called once when the app mounts (e.g., in a provider or effect).
 */
export async function initializeProgress(): Promise<void> {
  await Promise.all([fetchProgress(true), fetchTrackLessons()]);
}

/**
 * Reset the progress store (e.g., on logout).
 */
export function resetProgress(): void {
  progressCache = null;
  trackLessonsCache = null;
  initialFetchDone = false;
  emitChange();
}

/**
 * Mark a lesson as complete via the API.
 * Updates the cache optimistically and notifies subscribers.
 */
export async function markLessonComplete(
  trackSlug: string,
  lessonSlug: string,
): Promise<void> {
  // Cancel any pending operation for this lesson
  const key = `${trackSlug}/${lessonSlug}`;
  pendingOperations.get(key)?.abort();
  const controller = new AbortController();
  pendingOperations.set(key, controller);

  // Optimistic update
  if (!progressCache) progressCache = {};
  const completed = progressCache[trackSlug] ?? [];
  if (!completed.includes(lessonSlug)) {
    progressCache[trackSlug] = [...completed, lessonSlug];
    emitChange();
  }

  try {
    const res = await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trackSlug, lessonSlug }),
      credentials: "include",
      signal: controller.signal,
    });

    if (res.ok) {
      // Sync with server response
      const data = await res.json();
      const apiProgress: ApiProgressResponse = data.progress ?? {};
      const newCache: Record<string, string[]> = {};
      for (const [ts, entries] of Object.entries(apiProgress)) {
        newCache[ts] = entries.map((e) => e.slug);
      }
      progressCache = newCache;
      emitChange();
    } else if (res.status === 409) {
      // Already complete — that's fine, keep the optimistic state
    } else {
      // Revert optimistic update
      if (progressCache[trackSlug]) {
        progressCache[trackSlug] = progressCache[trackSlug].filter(
          (s) => s !== lessonSlug,
        );
        emitChange();
      }
    }
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") return;
    // Revert optimistic update on network error
    if (progressCache[trackSlug]) {
      progressCache[trackSlug] = progressCache[trackSlug].filter(
        (s) => s !== lessonSlug,
      );
      emitChange();
    }
  } finally {
    // Only clean up if this controller is still the active one for this key.
    // A newer call may have already replaced it — don't clear the newer controller.
    if (pendingOperations.get(key) === controller) {
      pendingOperations.delete(key);
    }
  }
}

/**
 * Mark a lesson as incomplete via the API.
 * Updates the cache optimistically and notifies subscribers.
 */
export async function markLessonIncomplete(
  trackSlug: string,
  lessonSlug: string,
): Promise<void> {
  // We need the lessonId to call DELETE /api/progress/[lessonId]
  // First, find the lessonId from the progress data
  // Cancel any pending operation for this lesson
  const key = `${trackSlug}/${lessonSlug}`;
  pendingOperations.get(key)?.abort();
  const controller = new AbortController();
  pendingOperations.set(key, controller);

  // Save the old state for rollback
  const oldCompleted = progressCache?.[trackSlug]
    ? [...progressCache[trackSlug]]
    : [];

  // Optimistic update
  if (progressCache?.[trackSlug]) {
    progressCache[trackSlug] = progressCache[trackSlug].filter(
      (s) => s !== lessonSlug,
    );
    emitChange();
  }

  try {
    // We need the lessonId — look it up by fetching current progress if needed
    // The API also accepts trackSlug + lessonSlug via a query approach,
    // but the current API uses DELETE /api/progress/[lessonId]
    // So we need to find the lessonId. Let's query the lesson API to get it.
    const lessonRes = await fetch(
      `/api/lessons/${trackSlug}/${lessonSlug}`,
      {
        credentials: "include",
        signal: controller.signal,
      },
    );
    if (!lessonRes.ok) {
      // Rollback
      if (progressCache) {
        progressCache[trackSlug] = oldCompleted;
        emitChange();
      }
      return;
    }
    const lessonData = await lessonRes.json();
    const lessonId = lessonData.lesson?.id ?? lessonData.id;

    const res = await fetch(`/api/progress/${lessonId}`, {
      method: "DELETE",
      credentials: "include",
      signal: controller.signal,
    });

    if (res.ok) {
      // Sync with server response
      const data = await res.json();
      const apiProgress: ApiProgressResponse = data.progress ?? {};
      const newCache: Record<string, string[]> = {};
      for (const [ts, entries] of Object.entries(apiProgress)) {
        newCache[ts] = entries.map((e) => e.slug);
      }
      progressCache = newCache;
      emitChange();
    } else if (res.status === 404) {
      // Already uncompleted — keep the optimistic state
    } else {
      // Revert
      if (progressCache) {
        progressCache[trackSlug] = oldCompleted;
        emitChange();
      }
    }
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") return;
    // Revert on network error
    if (progressCache) {
      progressCache[trackSlug] = oldCompleted;
      emitChange();
    }
  } finally {
    // Only clean up if this controller is still the active one for this key.
    // A newer call may have already replaced it — don't clear the newer controller.
    if (pendingOperations.get(key) === controller) {
      pendingOperations.delete(key);
    }
  }
}

/**
 * Check whether a specific lesson is complete.
 */
export function isLessonComplete(
  trackSlug: string,
  lessonSlug: string,
): boolean {
  const completed = progressCache?.[trackSlug] ?? [];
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
  const data = parseSnapshot(snapshot);
  const completed = data[trackSlug] ?? [];
  return completed.includes(lessonSlug);
}

function parseSnapshot(raw: string | null | undefined): Record<string, string[]> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const normalized: Record<string, string[]> = {};
    for (const [trackSlug, completedLessons] of Object.entries(
      parsed as Record<string, unknown>,
    )) {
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

function getTrackProgressFromData(
  trackSlug: string,
  data: Record<string, string[]>,
): TrackProgress {
  // Get the total from trackLessonsCache if available, otherwise count from data
  let total = 0;
  let validSlugs: string[] | null = null;

  if (trackLessonsCache?.[trackSlug]) {
    total = trackLessonsCache[trackSlug].total;
    validSlugs = trackLessonsCache[trackSlug].slugs;
  }

  if (total === 0) {
    return { completed: 0, total: 0, percent: 0 };
  }

  const completedSlugs = data[trackSlug] ?? [];
  // Only count slugs that correspond to actual lessons in the track
  // (stale slug exclusion)
  const completed =
    validSlugs && validSlugs.length > 0
      ? completedSlugs.filter((s) => validSlugs!.includes(s)).length
      : completedSlugs.length;

  const percent = Math.round((completed / total) * 100);

  return { completed, total, percent };
}

/**
 * Get progress for a single track.
 */
export function getTrackProgress(trackSlug: string): TrackProgress {
  return getTrackProgressFromData(trackSlug, progressCache ?? {});
}

/**
 * Snapshot-based track progress for SSR-safe client rendering.
 */
export function getTrackProgressFromSnapshot(
  trackSlug: string,
  snapshot: string,
): TrackProgress {
  return getTrackProgressFromData(trackSlug, parseSnapshot(snapshot));
}

/**
 * Get total progress across all tracks.
 */
export function getTotalProgress(): TotalProgress {
  let completed = 0;
  let total = 0;

  if (trackLessonsCache) {
    for (const trackSlug of Object.keys(trackLessonsCache)) {
      const progress = getTrackProgress(trackSlug);
      completed += progress.completed;
      total += progress.total;
    }
  }

  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, percent };
}

/**
 * Subscribe to progress changes.
 * Compatible with React's useSyncExternalStore.
 */
export function subscribeProgress(callback: () => void): () => void {
  listeners = [...listeners, callback];
  return () => {
    listeners = listeners.filter((l) => l !== callback);
  };
}

/**
 * Snapshot function for useSyncExternalStore.
 * Returns the cache as a serialized string so React can detect changes.
 */
export function getProgressSnapshot(): string {
  return serializeCache();
}

/**
 * Server-side snapshot (always empty).
 */
export function getProgressServerSnapshot(): string {
  return "{}";
}

/**
 * Set the track lessons cache from external data (e.g., sidebar tracks).
 * This allows progress computation without a separate API call.
 */
export function setTrackLessonsFromSidebarData(
  sidebarTracks: Array<{
    slug: string;
    lessons: Array<{ slug: string }>;
  }>,
): void {
  trackLessonsCache = {};
  for (const track of sidebarTracks) {
    trackLessonsCache[track.slug] = {
      slugs: track.lessons.map((l) => l.slug),
      total: track.lessons.length,
    };
  }
  // Emit change so components re-render with updated totals
  emitChange();
}

/**
 * Set track totals from track listing data (e.g., from /api/tracks).
 * Only sets totals; does not include individual slugs (no stale slug filtering).
 * If the track lessons cache already has slugs, they are preserved.
 */
export function setTrackTotals(
  trackTotals: Array<{ slug: string; lessonCount: number }>,
): void {
  if (!trackLessonsCache) trackLessonsCache = {};
  for (const track of trackTotals) {
    if (!trackLessonsCache[track.slug]) {
      trackLessonsCache[track.slug] = {
        slugs: [],
        total: track.lessonCount,
      };
    }
  }
  // Emit change so components re-render with updated totals
  emitChange();
}

// ---------------------------------------------------------------------------
// Test utilities — for unit tests that need to manipulate the cache directly.
// These bypass the API and work synchronously.
// ---------------------------------------------------------------------------

/**
 * Reset all internal state. Used in test setup.
 * @internal Test-only
 */
export function _testReset(): void {
  progressCache = null;
  trackLessonsCache = null;
  initialFetchDone = false;
  fetchInFlight = false;
  stateVersion = 0;
  listeners = [];
  pendingOperations = new Map();
}

/**
 * Get the current pending operations map (for testing race condition fixes).
 * @internal Test-only
 */
export function _testGetPendingOperations(): Map<string, AbortController> {
  return pendingOperations;
}

/**
 * Directly set a lesson as complete in the cache (no API call).
 * Used in tests as a synchronous alternative to markLessonComplete.
 * Validates that the lesson slug exists in the trackLessonsCache if available.
 * @internal Test-only
 */
export function _testMarkComplete(
  trackSlug: string,
  lessonSlug: string,
): void {
  // Validate the lesson belongs to the track if we have slug data
  if (trackLessonsCache?.[trackSlug]) {
    const validSlugs = trackLessonsCache[trackSlug].slugs;
    if (validSlugs.length > 0 && !validSlugs.includes(lessonSlug)) {
      return; // Invalid lesson slug for this track
    }
  } else if (trackLessonsCache && !trackLessonsCache[trackSlug]) {
    return; // Unknown track
  }

  if (!progressCache) progressCache = {};
  const completed = progressCache[trackSlug] ?? [];
  if (!completed.includes(lessonSlug)) {
    progressCache[trackSlug] = [...completed, lessonSlug];
    emitChange();
  }
}

/**
 * Directly set a lesson as incomplete in the cache (no API call).
 * Used in tests as a synchronous alternative to markLessonIncomplete.
 * @internal Test-only
 */
export function _testMarkIncomplete(
  trackSlug: string,
  lessonSlug: string,
): void {
  // Validate the lesson belongs to the track if we have slug data
  if (trackLessonsCache?.[trackSlug]) {
    const validSlugs = trackLessonsCache[trackSlug].slugs;
    if (validSlugs.length > 0 && !validSlugs.includes(lessonSlug)) {
      return; // Invalid lesson slug for this track
    }
  } else if (trackLessonsCache && !trackLessonsCache[trackSlug]) {
    return; // Unknown track
  }

  if (!progressCache?.[trackSlug]) return;
  const completed = progressCache[trackSlug];
  const index = completed.indexOf(lessonSlug);
  if (index === -1) return;

  progressCache[trackSlug] = completed.filter((s) => s !== lessonSlug);
  emitChange();
}
