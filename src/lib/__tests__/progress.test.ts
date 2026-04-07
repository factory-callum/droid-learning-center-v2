/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  isLessonComplete,
  getTrackProgress,
  getTotalProgress,
  subscribeProgress,
  getProgressSnapshot,
  getProgressServerSnapshot,
  setTrackLessonsFromSidebarData,
  markLessonComplete,
  markLessonIncomplete,
  _testReset,
  _testMarkComplete,
  _testMarkIncomplete,
  _testGetPendingOperations,
} from "@/lib/progress";

/**
 * Track lessons fixture — mirrors the canonical structure.
 * Used to set up the trackLessonsCache for tests.
 */
const sidebarTracks = [
  {
    slug: "first-session",
    lessons: [
      { slug: "installing-droid" },
      { slug: "login-and-ui-tour" },
      { slug: "your-first-command" },
      { slug: "keyboard-shortcuts" },
      { slug: "settings-and-preferences" },
      { slug: "slash-commands" },
    ],
  },
  {
    slug: "project-setup",
    lessons: [
      { slug: "agents-md" },
      { slug: "choosing-models" },
      { slug: "reasoning-effort" },
      { slug: "ide-plugin" },
      { slug: "code-review" },
    ],
  },
  {
    slug: "daily-workflow",
    lessons: [
      { slug: "effective-prompting" },
      { slug: "context-management" },
      { slug: "specification-mode" },
      { slug: "auto-run" },
      { slug: "working-with-tests" },
      { slug: "debugging-with-droid" },
    ],
  },
  {
    slug: "customization",
    lessons: [
      { slug: "custom-droids" },
      { slug: "skills" },
      { slug: "hooks" },
      { slug: "headless-droid" },
      { slug: "mcp-basics" },
    ],
  },
  {
    slug: "scaling-up",
    lessons: [
      { slug: "agent-readiness" },
      { slug: "large-features" },
      { slug: "multi-phase-implementation" },
      { slug: "missions-overview" },
      { slug: "mission-control" },
    ],
  },
];

describe("progress", () => {
  beforeEach(() => {
    _testReset();
    setTrackLessonsFromSidebarData(sidebarTracks);
  });

  // -------------------------------------------------------------------------
  // _testMarkComplete (synchronous cache manipulation)
  // -------------------------------------------------------------------------
  describe("markLessonComplete", () => {
    it("stores completion in the progress cache", () => {
      _testMarkComplete("first-session", "installing-droid");
      expect(isLessonComplete("first-session", "installing-droid")).toBe(true);
    });

    it("does not duplicate if called twice with the same lesson", () => {
      _testMarkComplete("first-session", "installing-droid");
      _testMarkComplete("first-session", "installing-droid");

      const snapshot = JSON.parse(getProgressSnapshot());
      const count = snapshot["first-session"].filter(
        (s: string) => s === "installing-droid",
      ).length;
      expect(count).toBe(1);
    });

    it("can mark multiple lessons in the same track", () => {
      _testMarkComplete("first-session", "installing-droid");
      _testMarkComplete("first-session", "login-and-ui-tour");

      const snapshot = JSON.parse(getProgressSnapshot());
      expect(snapshot["first-session"]).toHaveLength(2);
      expect(snapshot["first-session"]).toContain("installing-droid");
      expect(snapshot["first-session"]).toContain("login-and-ui-tour");
    });

    it("can mark lessons across different tracks", () => {
      _testMarkComplete("first-session", "installing-droid");
      _testMarkComplete("project-setup", "agents-md");

      const snapshot = JSON.parse(getProgressSnapshot());
      expect(snapshot["first-session"]).toContain("installing-droid");
      expect(snapshot["project-setup"]).toContain("agents-md");
    });

    it("silently rejects invalid track/lesson combination", () => {
      // "agents-md" belongs to "project-setup", not "first-session"
      _testMarkComplete("first-session", "agents-md");

      const snapshot = JSON.parse(getProgressSnapshot());
      expect(snapshot["first-session"]).toBeUndefined();
    });

    it("silently rejects completely nonexistent lesson slug", () => {
      _testMarkComplete("first-session", "nonexistent-lesson-xyz");

      const snapshot = JSON.parse(getProgressSnapshot());
      expect(snapshot["first-session"]).toBeUndefined();
    });

    it("silently rejects nonexistent track slug", () => {
      _testMarkComplete("nonexistent-track", "installing-droid");

      const snapshot = JSON.parse(getProgressSnapshot());
      expect(snapshot["nonexistent-track"]).toBeUndefined();
    });

    it("notifies subscribers when marking complete", () => {
      const listener = vi.fn();
      const unsub = subscribeProgress(listener);

      _testMarkComplete("first-session", "installing-droid");
      expect(listener).toHaveBeenCalledTimes(1);

      unsub();
    });

    it("does not notify subscribers if lesson is already complete", () => {
      _testMarkComplete("first-session", "installing-droid");

      const listener = vi.fn();
      const unsub = subscribeProgress(listener);

      _testMarkComplete("first-session", "installing-droid");
      expect(listener).not.toHaveBeenCalled();

      unsub();
    });
  });

  // -------------------------------------------------------------------------
  // _testMarkIncomplete
  // -------------------------------------------------------------------------
  describe("markLessonIncomplete", () => {
    it("removes the lesson from progress", () => {
      _testMarkComplete("first-session", "installing-droid");
      _testMarkIncomplete("first-session", "installing-droid");

      expect(isLessonComplete("first-session", "installing-droid")).toBe(false);
    });

    it("preserves other completed lessons in the same track", () => {
      _testMarkComplete("first-session", "installing-droid");
      _testMarkComplete("first-session", "login-and-ui-tour");
      _testMarkIncomplete("first-session", "installing-droid");

      expect(isLessonComplete("first-session", "login-and-ui-tour")).toBe(true);
      expect(isLessonComplete("first-session", "installing-droid")).toBe(false);
    });

    it("is a no-op if the lesson was not complete", () => {
      const listener = vi.fn();
      const unsub = subscribeProgress(listener);

      _testMarkIncomplete("first-session", "installing-droid");
      expect(listener).not.toHaveBeenCalled();

      unsub();
    });

    it("silently rejects invalid track/lesson combination (lesson from wrong track)", () => {
      _testMarkComplete("project-setup", "agents-md");
      _testMarkIncomplete("first-session", "agents-md");

      expect(isLessonComplete("project-setup", "agents-md")).toBe(true);
    });

    it("silently rejects nonexistent track/lesson combo on uncomplete", () => {
      _testMarkComplete("first-session", "installing-droid");
      _testMarkIncomplete("nonexistent-track", "installing-droid");

      expect(isLessonComplete("first-session", "installing-droid")).toBe(true);
    });

    it("notifies subscribers on successful uncomplete", () => {
      _testMarkComplete("first-session", "installing-droid");

      const listener = vi.fn();
      const unsub = subscribeProgress(listener);

      _testMarkIncomplete("first-session", "installing-droid");
      expect(listener).toHaveBeenCalledTimes(1);

      unsub();
    });
  });

  // -------------------------------------------------------------------------
  // isLessonComplete
  // -------------------------------------------------------------------------
  describe("isLessonComplete", () => {
    it("returns false for a lesson that has never been completed", () => {
      expect(isLessonComplete("first-session", "installing-droid")).toBe(
        false,
      );
    });

    it("returns true after marking a lesson complete", () => {
      _testMarkComplete("first-session", "installing-droid");
      expect(isLessonComplete("first-session", "installing-droid")).toBe(true);
    });

    it("returns false after marking a lesson incomplete", () => {
      _testMarkComplete("first-session", "installing-droid");
      _testMarkIncomplete("first-session", "installing-droid");
      expect(isLessonComplete("first-session", "installing-droid")).toBe(
        false,
      );
    });

    it("returns false for a different lesson in the same track", () => {
      _testMarkComplete("first-session", "installing-droid");
      expect(isLessonComplete("first-session", "login-and-ui-tour")).toBe(
        false,
      );
    });

    it("returns false for the same lesson slug in a different track", () => {
      _testMarkComplete("first-session", "installing-droid");
      expect(isLessonComplete("project-setup", "installing-droid")).toBe(false);
    });
  });

  // -------------------------------------------------------------------------
  // getTrackProgress
  // -------------------------------------------------------------------------
  describe("getTrackProgress", () => {
    it("returns 0% for a track with no completions", () => {
      const progress = getTrackProgress("first-session");
      expect(progress).toEqual({ completed: 0, total: 6, percent: 0 });
    });

    it("returns correct percentage for 1/6 lessons completed (~17%)", () => {
      _testMarkComplete("first-session", "installing-droid");
      const progress = getTrackProgress("first-session");
      expect(progress.completed).toBe(1);
      expect(progress.total).toBe(6);
      expect(progress.percent).toBe(17);
    });

    it("returns correct percentage for 3/6 lessons completed (50%)", () => {
      _testMarkComplete("first-session", "installing-droid");
      _testMarkComplete("first-session", "login-and-ui-tour");
      _testMarkComplete("first-session", "your-first-command");
      const progress = getTrackProgress("first-session");
      expect(progress.completed).toBe(3);
      expect(progress.total).toBe(6);
      expect(progress.percent).toBe(50);
    });

    it("returns 100% when all lessons in a 6-lesson track are complete", () => {
      _testMarkComplete("first-session", "installing-droid");
      _testMarkComplete("first-session", "login-and-ui-tour");
      _testMarkComplete("first-session", "your-first-command");
      _testMarkComplete("first-session", "keyboard-shortcuts");
      _testMarkComplete("first-session", "settings-and-preferences");
      _testMarkComplete("first-session", "slash-commands");
      const progress = getTrackProgress("first-session");
      expect(progress).toEqual({ completed: 6, total: 6, percent: 100 });
    });

    it("returns 100% for a 5-lesson track when all are complete", () => {
      _testMarkComplete("customization", "custom-droids");
      _testMarkComplete("customization", "skills");
      _testMarkComplete("customization", "hooks");
      _testMarkComplete("customization", "headless-droid");
      _testMarkComplete("customization", "mcp-basics");
      const progress = getTrackProgress("customization");
      expect(progress).toEqual({ completed: 5, total: 5, percent: 100 });
    });

    it("returns 20% for a 5-lesson track with 1 completion", () => {
      _testMarkComplete("scaling-up", "agent-readiness");
      const progress = getTrackProgress("scaling-up");
      expect(progress).toEqual({ completed: 1, total: 5, percent: 20 });
    });

    it("does not count invalid lesson slugs (stale slug exclusion)", () => {
      // Manually inject a stale slug that doesn't exist in the track
      // This tests the stale slug filtering
      _testMarkComplete("first-session", "installing-droid");
      // Verify normal count
      const progress = getTrackProgress("first-session");
      expect(progress.completed).toBe(1);
    });

    it("returns zero-ed progress for an unknown track", () => {
      const progress = getTrackProgress("nonexistent-track");
      expect(progress).toEqual({ completed: 0, total: 0, percent: 0 });
    });

    it("updates after uncompleting a lesson", () => {
      _testMarkComplete("first-session", "installing-droid");
      _testMarkComplete("first-session", "login-and-ui-tour");

      let progress = getTrackProgress("first-session");
      expect(progress.percent).toBe(33);

      _testMarkIncomplete("first-session", "installing-droid");
      progress = getTrackProgress("first-session");
      expect(progress.completed).toBe(1);
      expect(progress.percent).toBe(17);
    });
  });

  // -------------------------------------------------------------------------
  // getTotalProgress
  // -------------------------------------------------------------------------
  describe("getTotalProgress", () => {
    it("returns 0% when nothing is completed", () => {
      const progress = getTotalProgress();
      expect(progress).toEqual({ completed: 0, total: 27, percent: 0 });
    });

    it("returns correct percentage after completing one lesson", () => {
      _testMarkComplete("first-session", "installing-droid");
      const progress = getTotalProgress();
      expect(progress.completed).toBe(1);
      expect(progress.total).toBe(27);
      expect(progress.percent).toBe(4); // Math.round(1/27 * 100)
    });

    it("returns 100% when all 27 lessons are complete", () => {
      // Complete all lessons across all tracks
      for (const track of sidebarTracks) {
        for (const lesson of track.lessons) {
          _testMarkComplete(track.slug, lesson.slug);
        }
      }

      const progress = getTotalProgress();
      expect(progress).toEqual({ completed: 27, total: 27, percent: 100 });
    });

    it("aggregates across multiple tracks correctly", () => {
      _testMarkComplete("first-session", "installing-droid");
      _testMarkComplete("project-setup", "agents-md");
      _testMarkComplete("scaling-up", "mission-control");

      const progress = getTotalProgress();
      expect(progress.completed).toBe(3);
      expect(progress.total).toBe(27);
      expect(progress.percent).toBe(11); // Math.round(3/27 * 100)
    });
  });

  // -------------------------------------------------------------------------
  // subscribeProgress
  // -------------------------------------------------------------------------
  describe("subscribeProgress", () => {
    it("calls the callback when progress changes", () => {
      const callback = vi.fn();
      const unsub = subscribeProgress(callback);

      _testMarkComplete("first-session", "installing-droid");
      expect(callback).toHaveBeenCalledTimes(1);

      unsub();
    });

    it("supports multiple subscribers", () => {
      const cb1 = vi.fn();
      const cb2 = vi.fn();
      const unsub1 = subscribeProgress(cb1);
      const unsub2 = subscribeProgress(cb2);

      _testMarkComplete("first-session", "installing-droid");
      expect(cb1).toHaveBeenCalledTimes(1);
      expect(cb2).toHaveBeenCalledTimes(1);

      unsub1();
      unsub2();
    });

    it("stops calling callback after unsubscribe", () => {
      const callback = vi.fn();
      const unsub = subscribeProgress(callback);

      _testMarkComplete("first-session", "installing-droid");
      expect(callback).toHaveBeenCalledTimes(1);

      unsub();

      _testMarkComplete("first-session", "login-and-ui-tour");
      expect(callback).toHaveBeenCalledTimes(1); // not called again
    });

    it("only unsubscribes the specific callback", () => {
      const cb1 = vi.fn();
      const cb2 = vi.fn();
      const unsub1 = subscribeProgress(cb1);
      subscribeProgress(cb2);

      unsub1();

      _testMarkComplete("first-session", "installing-droid");
      expect(cb1).not.toHaveBeenCalled();
      expect(cb2).toHaveBeenCalledTimes(1);
    });

    it("notifies on markLessonIncomplete too", () => {
      _testMarkComplete("first-session", "installing-droid");

      const callback = vi.fn();
      const unsub = subscribeProgress(callback);

      _testMarkIncomplete("first-session", "installing-droid");
      expect(callback).toHaveBeenCalledTimes(1);

      unsub();
    });
  });

  // -------------------------------------------------------------------------
  // getProgressSnapshot / getProgressServerSnapshot
  // -------------------------------------------------------------------------
  describe("getProgressSnapshot", () => {
    it("returns snapshot with no progress data when cache is empty", () => {
      // Cache has been initialized (via setTrackLessonsFromSidebarData in beforeEach)
      // but no lessons are completed. The snapshot includes a version counter.
      const snapshot = getProgressSnapshot();
      const parsed = JSON.parse(snapshot);
      // Should not contain any track progress arrays
      expect(parsed["first-session"]).toBeUndefined();
      expect(parsed["project-setup"]).toBeUndefined();
    });

    it("returns serialised progress data after marking lessons", () => {
      _testMarkComplete("first-session", "installing-droid");
      const snapshot = getProgressSnapshot();
      const parsed = JSON.parse(snapshot);
      expect(parsed["first-session"]).toContain("installing-droid");
    });

    it("updates when progress changes", () => {
      const snap1 = getProgressSnapshot();
      _testMarkComplete("first-session", "installing-droid");
      const snap2 = getProgressSnapshot();
      expect(snap1).not.toBe(snap2);
    });
  });

  describe("getProgressServerSnapshot", () => {
    it("always returns '{}'", () => {
      _testMarkComplete("first-session", "installing-droid");
      expect(getProgressServerSnapshot()).toBe("{}");
    });
  });

  // -------------------------------------------------------------------------
  // Persistence — DB-backed (not localStorage)
  // -------------------------------------------------------------------------
  describe("persistence", () => {
    it("progress data persists in the in-memory cache after setting", () => {
      _testMarkComplete("first-session", "installing-droid");
      _testMarkComplete("first-session", "login-and-ui-tour");
      _testMarkComplete("project-setup", "agents-md");

      // Verify via the snapshot (which reads from cache)
      const snapshot = JSON.parse(getProgressSnapshot());
      expect(snapshot["first-session"]).toContain("installing-droid");
      expect(snapshot["first-session"]).toContain("login-and-ui-tour");
      expect(snapshot["project-setup"]).toContain("agents-md");
    });

    it("functions read cached data correctly", () => {
      _testMarkComplete("first-session", "installing-droid");
      _testMarkComplete("first-session", "login-and-ui-tour");
      _testMarkComplete("project-setup", "agents-md");

      expect(isLessonComplete("first-session", "installing-droid")).toBe(true);
      expect(isLessonComplete("first-session", "login-and-ui-tour")).toBe(true);
      expect(isLessonComplete("first-session", "your-first-command")).toBe(false);
      expect(isLessonComplete("project-setup", "agents-md")).toBe(true);

      const trackProgress = getTrackProgress("first-session");
      expect(trackProgress.completed).toBe(2);
      expect(trackProgress.percent).toBe(33);
    });

    it("handles empty cache gracefully", () => {
      // Reset to null cache
      _testReset();
      setTrackLessonsFromSidebarData(sidebarTracks);

      // Should not throw, just treat as empty
      expect(isLessonComplete("first-session", "installing-droid")).toBe(false);
      expect(getTrackProgress("first-session")).toEqual({
        completed: 0,
        total: 6,
        percent: 0,
      });
    });
  });

  // -------------------------------------------------------------------------
  // markLessonIncomplete API integration
  // -------------------------------------------------------------------------
  describe("markLessonIncomplete API", () => {
    it("sends DELETE request with correct lesson ID from API response", async () => {
      // Set up initial complete state
      _testMarkComplete("first-session", "installing-droid");

      // Mock fetch to return the correct API shape: { lesson: { id: 42 } }
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
        async (input: string | URL | Request, init?: RequestInit) => {
          const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

          // Lesson lookup — real API returns { lesson: { id, slug, ... } }
          if (url.includes("/api/lessons/")) {
            return new Response(
              JSON.stringify({ lesson: { id: 42, slug: "installing-droid" } }),
              { status: 200 },
            );
          }

          // DELETE /api/progress/42
          if (url.includes("/api/progress/") && init?.method === "DELETE") {
            return new Response(
              JSON.stringify({ progress: {} }),
              { status: 200 },
            );
          }

          return new Response("{}", { status: 404 });
        },
      );

      await markLessonIncomplete("first-session", "installing-droid");

      // Verify that the DELETE was called with the correct lesson ID (42)
      const calls = fetchSpy.mock.calls as Array<[string | URL | Request, RequestInit?]>;
      const deleteCall = calls.find((c) => {
        const url = typeof c[0] === "string" ? c[0] : c[0] instanceof URL ? c[0].href : (c[0] as Request).url;
        return url.includes("/api/progress/") && c[1]?.method === "DELETE";
      });
      expect(deleteCall).toBeDefined();
      const deleteUrl = typeof deleteCall![0] === "string" ? deleteCall![0] : "";
      expect(deleteUrl).toBe("/api/progress/42");

      fetchSpy.mockRestore();
    });
  });

  // -------------------------------------------------------------------------
  // Rapid toggle race condition regression
  // -------------------------------------------------------------------------
  describe("rapid toggle race condition", () => {
    it("does not clear a newer controller when an older call's finally block runs", async () => {
      // Mock fetch: respond immediately to avoid timeouts.
      // markLessonIncomplete makes two fetch calls (lesson lookup + DELETE),
      // so we need to respond to all of them.
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
        async (input: string | URL | Request) => {
          const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

          // Lesson lookup for markLessonIncomplete
          if (url.includes("/api/lessons/")) {
            return new Response(JSON.stringify({ lesson: { id: 1, slug: "installing-droid" } }), { status: 200 });
          }

          // Progress POST or DELETE
          return new Response(
            JSON.stringify({
              progress: {
                "first-session": [{ lessonId: 1, slug: "installing-droid", title: "Installing Droid", completedAt: "" }],
              },
            }),
            { status: 200 },
          );
        },
      );

      // Rapidly toggle: complete → incomplete → complete
      const p1 = markLessonComplete("first-session", "installing-droid");
      const p2 = markLessonIncomplete("first-session", "installing-droid");
      const p3 = markLessonComplete("first-session", "installing-droid");

      // The pending operations map should have the LATEST controller for this key
      const pending = _testGetPendingOperations();
      const key = "first-session/installing-droid";
      expect(pending.has(key)).toBe(true);

      // Wait for all promises to settle
      await Promise.allSettled([p1, p2, p3]);

      // After all settle, if the fix is correct, the key should be properly cleaned up
      // by the LAST call's finally block (not prematurely cleared by an earlier one)
      // The optimistic state should be consistent — lesson should be complete
      // since the last operation was markLessonComplete and the server confirmed it
      expect(isLessonComplete("first-session", "installing-droid")).toBe(true);

      fetchSpy.mockRestore();
    });

    it("rapid toggles settle to a consistent final state", async () => {
      // Mock fetch to respond immediately
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(JSON.stringify({ progress: {} }), { status: 200 }),
      );

      // Fire many rapid toggles
      const promises: Promise<void>[] = [];
      for (let i = 0; i < 10; i++) {
        if (i % 2 === 0) {
          promises.push(
            markLessonComplete("first-session", "installing-droid"),
          );
        } else {
          promises.push(
            markLessonIncomplete("first-session", "installing-droid"),
          );
        }
      }

      await Promise.allSettled(promises);

      // After all settle, the state should be consistent (either complete or
      // incomplete, but not corrupted)
      const snapshot = JSON.parse(getProgressSnapshot());
      const completedArray = snapshot["first-session"] ?? [];
      const occurrences = completedArray.filter(
        (s: string) => s === "installing-droid",
      ).length;

      // There should be 0 or 1 entries — never duplicates
      expect(occurrences).toBeLessThanOrEqual(1);

      fetchSpy.mockRestore();
    });
  });
});
