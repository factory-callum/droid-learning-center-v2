/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  markLessonComplete,
  markLessonIncomplete,
  isLessonComplete,
  getTrackProgress,
  getTotalProgress,
  subscribeProgress,
  getProgressSnapshot,
  getProgressServerSnapshot,
} from "@/lib/progress";

const STORAGE_KEY = "dlc-progress";

describe("progress", () => {
  beforeEach(() => {
    window.localStorage.removeItem(STORAGE_KEY);
  });

  // -------------------------------------------------------------------------
  // markLessonComplete
  // -------------------------------------------------------------------------
  describe("markLessonComplete", () => {
    it("stores completion in localStorage", () => {
      markLessonComplete("getting-started", "what-is-factory");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["getting-started"]).toContain("what-is-factory");
    });

    it("does not duplicate if called twice with the same lesson", () => {
      markLessonComplete("getting-started", "what-is-factory");
      markLessonComplete("getting-started", "what-is-factory");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      const count = stored["getting-started"].filter(
        (s: string) => s === "what-is-factory",
      ).length;
      expect(count).toBe(1);
    });

    it("can mark multiple lessons in the same track", () => {
      markLessonComplete("getting-started", "what-is-factory");
      markLessonComplete("getting-started", "your-first-session");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["getting-started"]).toHaveLength(2);
      expect(stored["getting-started"]).toContain("what-is-factory");
      expect(stored["getting-started"]).toContain("your-first-session");
    });

    it("can mark lessons across different tracks", () => {
      markLessonComplete("getting-started", "what-is-factory");
      markLessonComplete("project-setup", "agents-md");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["getting-started"]).toContain("what-is-factory");
      expect(stored["project-setup"]).toContain("agents-md");
    });

    it("silently rejects invalid track/lesson combination", () => {
      // "agents-md" belongs to "project-setup", not "getting-started"
      markLessonComplete("getting-started", "agents-md");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["getting-started"]).toBeUndefined();
    });

    it("silently rejects completely nonexistent lesson slug", () => {
      markLessonComplete("getting-started", "nonexistent-lesson-xyz");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["getting-started"]).toBeUndefined();
    });

    it("silently rejects nonexistent track slug", () => {
      markLessonComplete("nonexistent-track", "what-is-factory");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["nonexistent-track"]).toBeUndefined();
    });

    it("notifies subscribers when marking complete", () => {
      const listener = vi.fn();
      const unsub = subscribeProgress(listener);

      markLessonComplete("getting-started", "what-is-factory");
      expect(listener).toHaveBeenCalledTimes(1);

      unsub();
    });

    it("does not notify subscribers if lesson is already complete", () => {
      markLessonComplete("getting-started", "what-is-factory");

      const listener = vi.fn();
      const unsub = subscribeProgress(listener);

      markLessonComplete("getting-started", "what-is-factory");
      expect(listener).not.toHaveBeenCalled();

      unsub();
    });
  });

  // -------------------------------------------------------------------------
  // markLessonIncomplete
  // -------------------------------------------------------------------------
  describe("markLessonIncomplete", () => {
    it("removes the lesson from localStorage", () => {
      markLessonComplete("getting-started", "what-is-factory");
      markLessonIncomplete("getting-started", "what-is-factory");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["getting-started"]).not.toContain("what-is-factory");
    });

    it("preserves other completed lessons in the same track", () => {
      markLessonComplete("getting-started", "what-is-factory");
      markLessonComplete("getting-started", "your-first-session");
      markLessonIncomplete("getting-started", "what-is-factory");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["getting-started"]).toContain("your-first-session");
      expect(stored["getting-started"]).not.toContain("what-is-factory");
    });

    it("is a no-op if the lesson was not complete", () => {
      const listener = vi.fn();
      const unsub = subscribeProgress(listener);

      markLessonIncomplete("getting-started", "what-is-factory");
      expect(listener).not.toHaveBeenCalled();

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored).toEqual({});

      unsub();
    });

    it("silently rejects invalid track/lesson combination (lesson from wrong track)", () => {
      // Complete a lesson in project-setup
      markLessonComplete("project-setup", "agents-md");
      // Try to uncomplete it from getting-started (wrong track)
      markLessonIncomplete("getting-started", "agents-md");

      // The lesson should still be complete in its actual track
      expect(isLessonComplete("project-setup", "agents-md")).toBe(true);
    });

    it("silently rejects nonexistent track/lesson combo on uncomplete", () => {
      markLessonComplete("getting-started", "what-is-factory");
      // Try to uncomplete a valid lesson under a nonexistent track
      markLessonIncomplete("nonexistent-track", "what-is-factory");

      // The lesson should still be complete in its actual track
      expect(isLessonComplete("getting-started", "what-is-factory")).toBe(true);
    });

    it("notifies subscribers on successful uncomplete", () => {
      markLessonComplete("getting-started", "what-is-factory");

      const listener = vi.fn();
      const unsub = subscribeProgress(listener);

      markLessonIncomplete("getting-started", "what-is-factory");
      expect(listener).toHaveBeenCalledTimes(1);

      unsub();
    });
  });

  // -------------------------------------------------------------------------
  // isLessonComplete
  // -------------------------------------------------------------------------
  describe("isLessonComplete", () => {
    it("returns false for a lesson that has never been completed", () => {
      expect(isLessonComplete("getting-started", "what-is-factory")).toBe(
        false,
      );
    });

    it("returns true after marking a lesson complete", () => {
      markLessonComplete("getting-started", "what-is-factory");
      expect(isLessonComplete("getting-started", "what-is-factory")).toBe(true);
    });

    it("returns false after marking a lesson incomplete", () => {
      markLessonComplete("getting-started", "what-is-factory");
      markLessonIncomplete("getting-started", "what-is-factory");
      expect(isLessonComplete("getting-started", "what-is-factory")).toBe(
        false,
      );
    });

    it("returns false for a different lesson in the same track", () => {
      markLessonComplete("getting-started", "what-is-factory");
      expect(isLessonComplete("getting-started", "your-first-session")).toBe(
        false,
      );
    });

    it("returns false for the same lesson slug in a different track", () => {
      markLessonComplete("getting-started", "what-is-factory");
      expect(isLessonComplete("project-setup", "what-is-factory")).toBe(false);
    });
  });

  // -------------------------------------------------------------------------
  // getTrackProgress
  // -------------------------------------------------------------------------
  describe("getTrackProgress", () => {
    it("returns 0% for a track with no completions", () => {
      const progress = getTrackProgress("getting-started");
      expect(progress).toEqual({ completed: 0, total: 3, percent: 0 });
    });

    it("returns correct percentage for 1/3 lessons completed (~33%)", () => {
      markLessonComplete("getting-started", "what-is-factory");
      const progress = getTrackProgress("getting-started");
      expect(progress.completed).toBe(1);
      expect(progress.total).toBe(3);
      expect(progress.percent).toBe(33);
    });

    it("returns correct percentage for 2/3 lessons completed (~67%)", () => {
      markLessonComplete("getting-started", "what-is-factory");
      markLessonComplete("getting-started", "your-first-session");
      const progress = getTrackProgress("getting-started");
      expect(progress.completed).toBe(2);
      expect(progress.total).toBe(3);
      expect(progress.percent).toBe(67);
    });

    it("returns 100% when all lessons in a 3-lesson track are complete", () => {
      markLessonComplete("getting-started", "what-is-factory");
      markLessonComplete("getting-started", "your-first-session");
      markLessonComplete("getting-started", "how-to-talk-to-a-droid");
      const progress = getTrackProgress("getting-started");
      expect(progress).toEqual({ completed: 3, total: 3, percent: 100 });
    });

    it("returns 100% for a 4-lesson track when all are complete", () => {
      markLessonComplete("advanced-configuration", "mcp");
      markLessonComplete("advanced-configuration", "custom-droids");
      markLessonComplete("advanced-configuration", "skills");
      markLessonComplete("advanced-configuration", "hooks");
      const progress = getTrackProgress("advanced-configuration");
      expect(progress).toEqual({ completed: 4, total: 4, percent: 100 });
    });

    it("returns 50% for a 2-lesson track with 1 completion", () => {
      markLessonComplete("scaling-up", "large-features");
      const progress = getTrackProgress("scaling-up");
      expect(progress).toEqual({ completed: 1, total: 2, percent: 50 });
    });

    it("does not count invalid lesson slugs", () => {
      markLessonComplete("getting-started", "nonexistent-lesson");
      const progress = getTrackProgress("getting-started");
      expect(progress.completed).toBe(0);
      expect(progress.percent).toBe(0);
    });

    it("returns zero-ed progress for an unknown track", () => {
      const progress = getTrackProgress("nonexistent-track");
      expect(progress).toEqual({ completed: 0, total: 0, percent: 0 });
    });

    it("updates after uncompleting a lesson", () => {
      markLessonComplete("getting-started", "what-is-factory");
      markLessonComplete("getting-started", "your-first-session");

      let progress = getTrackProgress("getting-started");
      expect(progress.percent).toBe(67);

      markLessonIncomplete("getting-started", "what-is-factory");
      progress = getTrackProgress("getting-started");
      expect(progress.completed).toBe(1);
      expect(progress.percent).toBe(33);
    });
  });

  // -------------------------------------------------------------------------
  // getTotalProgress
  // -------------------------------------------------------------------------
  describe("getTotalProgress", () => {
    it("returns 0% when nothing is completed", () => {
      const progress = getTotalProgress();
      expect(progress).toEqual({ completed: 0, total: 15, percent: 0 });
    });

    it("returns correct percentage after completing one lesson", () => {
      markLessonComplete("getting-started", "what-is-factory");
      const progress = getTotalProgress();
      expect(progress.completed).toBe(1);
      expect(progress.total).toBe(15);
      expect(progress.percent).toBe(7); // Math.round(1/15 * 100)
    });

    it("returns 100% when all 15 lessons are complete", () => {
      // Track 1
      markLessonComplete("getting-started", "what-is-factory");
      markLessonComplete("getting-started", "your-first-session");
      markLessonComplete("getting-started", "how-to-talk-to-a-droid");
      // Track 2
      markLessonComplete("project-setup", "agents-md");
      markLessonComplete("project-setup", "code-review");
      markLessonComplete("project-setup", "choosing-your-model");
      // Track 3
      markLessonComplete("workflow-optimization", "specification-mode");
      markLessonComplete("workflow-optimization", "auto-run");
      markLessonComplete("workflow-optimization", "become-a-power-user");
      // Track 4
      markLessonComplete("advanced-configuration", "mcp");
      markLessonComplete("advanced-configuration", "custom-droids");
      markLessonComplete("advanced-configuration", "skills");
      markLessonComplete("advanced-configuration", "hooks");
      // Track 5
      markLessonComplete("scaling-up", "large-features");
      markLessonComplete("scaling-up", "missions");

      const progress = getTotalProgress();
      expect(progress).toEqual({ completed: 15, total: 15, percent: 100 });
    });

    it("aggregates across multiple tracks correctly", () => {
      markLessonComplete("getting-started", "what-is-factory");
      markLessonComplete("project-setup", "agents-md");
      markLessonComplete("scaling-up", "missions");

      const progress = getTotalProgress();
      expect(progress.completed).toBe(3);
      expect(progress.total).toBe(15);
      expect(progress.percent).toBe(20); // Math.round(3/15 * 100)
    });
  });

  // -------------------------------------------------------------------------
  // subscribeProgress
  // -------------------------------------------------------------------------
  describe("subscribeProgress", () => {
    it("calls the callback when progress changes", () => {
      const callback = vi.fn();
      const unsub = subscribeProgress(callback);

      markLessonComplete("getting-started", "what-is-factory");
      expect(callback).toHaveBeenCalledTimes(1);

      unsub();
    });

    it("supports multiple subscribers", () => {
      const cb1 = vi.fn();
      const cb2 = vi.fn();
      const unsub1 = subscribeProgress(cb1);
      const unsub2 = subscribeProgress(cb2);

      markLessonComplete("getting-started", "what-is-factory");
      expect(cb1).toHaveBeenCalledTimes(1);
      expect(cb2).toHaveBeenCalledTimes(1);

      unsub1();
      unsub2();
    });

    it("stops calling callback after unsubscribe", () => {
      const callback = vi.fn();
      const unsub = subscribeProgress(callback);

      markLessonComplete("getting-started", "what-is-factory");
      expect(callback).toHaveBeenCalledTimes(1);

      unsub();

      markLessonComplete("getting-started", "your-first-session");
      expect(callback).toHaveBeenCalledTimes(1); // not called again
    });

    it("only unsubscribes the specific callback", () => {
      const cb1 = vi.fn();
      const cb2 = vi.fn();
      const unsub1 = subscribeProgress(cb1);
      subscribeProgress(cb2);

      unsub1();

      markLessonComplete("getting-started", "what-is-factory");
      expect(cb1).not.toHaveBeenCalled();
      expect(cb2).toHaveBeenCalledTimes(1);
    });

    it("notifies on markLessonIncomplete too", () => {
      markLessonComplete("getting-started", "what-is-factory");

      const callback = vi.fn();
      const unsub = subscribeProgress(callback);

      markLessonIncomplete("getting-started", "what-is-factory");
      expect(callback).toHaveBeenCalledTimes(1);

      unsub();
    });
  });

  // -------------------------------------------------------------------------
  // getProgressSnapshot / getProgressServerSnapshot
  // -------------------------------------------------------------------------
  describe("getProgressSnapshot", () => {
    it("returns '{}' when no progress exists", () => {
      expect(getProgressSnapshot()).toBe("{}");
    });

    it("returns serialised progress data after marking lessons", () => {
      markLessonComplete("getting-started", "what-is-factory");
      const snapshot = getProgressSnapshot();
      const parsed = JSON.parse(snapshot);
      expect(parsed["getting-started"]).toContain("what-is-factory");
    });

    it("updates when progress changes", () => {
      const snap1 = getProgressSnapshot();
      markLessonComplete("getting-started", "what-is-factory");
      const snap2 = getProgressSnapshot();
      expect(snap1).not.toBe(snap2);
    });
  });

  describe("getProgressServerSnapshot", () => {
    it("always returns '{}'", () => {
      markLessonComplete("getting-started", "what-is-factory");
      expect(getProgressServerSnapshot()).toBe("{}");
    });
  });

  // -------------------------------------------------------------------------
  // Persistence (simulated reload)
  // -------------------------------------------------------------------------
  describe("persistence", () => {
    it("progress data persists in localStorage after setting", () => {
      markLessonComplete("getting-started", "what-is-factory");
      markLessonComplete("getting-started", "your-first-session");
      markLessonComplete("project-setup", "agents-md");

      // Simulate a "reload" by reading directly from localStorage
      const raw = window.localStorage.getItem(STORAGE_KEY);
      expect(raw).not.toBeNull();
      const data = JSON.parse(raw!);
      expect(data["getting-started"]).toContain("what-is-factory");
      expect(data["getting-started"]).toContain("your-first-session");
      expect(data["project-setup"]).toContain("agents-md");
    });

    it("functions read persisted data correctly (simulated reload)", () => {
      // Pre-populate localStorage as if we had data from a previous session
      const existingData = {
        "getting-started": ["what-is-factory", "your-first-session"],
        "project-setup": ["agents-md"],
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(existingData));

      // Verify functions read from localStorage correctly
      expect(isLessonComplete("getting-started", "what-is-factory")).toBe(true);
      expect(isLessonComplete("getting-started", "your-first-session")).toBe(
        true,
      );
      expect(
        isLessonComplete("getting-started", "how-to-talk-to-a-droid"),
      ).toBe(false);
      expect(isLessonComplete("project-setup", "agents-md")).toBe(true);

      const trackProgress = getTrackProgress("getting-started");
      expect(trackProgress.completed).toBe(2);
      expect(trackProgress.percent).toBe(67);
    });

    it("handles corrupted localStorage gracefully", () => {
      window.localStorage.setItem(STORAGE_KEY, "not valid json {{{");

      // Should not throw, just treat as empty
      expect(isLessonComplete("getting-started", "what-is-factory")).toBe(
        false,
      );
      expect(getTrackProgress("getting-started")).toEqual({
        completed: 0,
        total: 3,
        percent: 0,
      });
    });
  });
});
