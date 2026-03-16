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
      markLessonComplete("first-session", "installing-droid");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["first-session"]).toContain("installing-droid");
    });

    it("does not duplicate if called twice with the same lesson", () => {
      markLessonComplete("first-session", "installing-droid");
      markLessonComplete("first-session", "installing-droid");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      const count = stored["first-session"].filter(
        (s: string) => s === "installing-droid",
      ).length;
      expect(count).toBe(1);
    });

    it("can mark multiple lessons in the same track", () => {
      markLessonComplete("first-session", "installing-droid");
      markLessonComplete("first-session", "login-and-ui-tour");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["first-session"]).toHaveLength(2);
      expect(stored["first-session"]).toContain("installing-droid");
      expect(stored["first-session"]).toContain("login-and-ui-tour");
    });

    it("can mark lessons across different tracks", () => {
      markLessonComplete("first-session", "installing-droid");
      markLessonComplete("project-setup", "agents-md");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["first-session"]).toContain("installing-droid");
      expect(stored["project-setup"]).toContain("agents-md");
    });

    it("silently rejects invalid track/lesson combination", () => {
      // "agents-md" belongs to "project-setup", not "first-session"
      markLessonComplete("first-session", "agents-md");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["first-session"]).toBeUndefined();
    });

    it("silently rejects completely nonexistent lesson slug", () => {
      markLessonComplete("first-session", "nonexistent-lesson-xyz");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["first-session"]).toBeUndefined();
    });

    it("silently rejects nonexistent track slug", () => {
      markLessonComplete("nonexistent-track", "installing-droid");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["nonexistent-track"]).toBeUndefined();
    });

    it("notifies subscribers when marking complete", () => {
      const listener = vi.fn();
      const unsub = subscribeProgress(listener);

      markLessonComplete("first-session", "installing-droid");
      expect(listener).toHaveBeenCalledTimes(1);

      unsub();
    });

    it("does not notify subscribers if lesson is already complete", () => {
      markLessonComplete("first-session", "installing-droid");

      const listener = vi.fn();
      const unsub = subscribeProgress(listener);

      markLessonComplete("first-session", "installing-droid");
      expect(listener).not.toHaveBeenCalled();

      unsub();
    });
  });

  // -------------------------------------------------------------------------
  // markLessonIncomplete
  // -------------------------------------------------------------------------
  describe("markLessonIncomplete", () => {
    it("removes the lesson from localStorage", () => {
      markLessonComplete("first-session", "installing-droid");
      markLessonIncomplete("first-session", "installing-droid");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["first-session"]).not.toContain("installing-droid");
    });

    it("preserves other completed lessons in the same track", () => {
      markLessonComplete("first-session", "installing-droid");
      markLessonComplete("first-session", "login-and-ui-tour");
      markLessonIncomplete("first-session", "installing-droid");

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored["first-session"]).toContain("login-and-ui-tour");
      expect(stored["first-session"]).not.toContain("installing-droid");
    });

    it("is a no-op if the lesson was not complete", () => {
      const listener = vi.fn();
      const unsub = subscribeProgress(listener);

      markLessonIncomplete("first-session", "installing-droid");
      expect(listener).not.toHaveBeenCalled();

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(stored).toEqual({});

      unsub();
    });

    it("silently rejects invalid track/lesson combination (lesson from wrong track)", () => {
      // Complete a lesson in project-setup
      markLessonComplete("project-setup", "agents-md");
      // Try to uncomplete it from first-session (wrong track)
      markLessonIncomplete("first-session", "agents-md");

      // The lesson should still be complete in its actual track
      expect(isLessonComplete("project-setup", "agents-md")).toBe(true);
    });

    it("silently rejects nonexistent track/lesson combo on uncomplete", () => {
      markLessonComplete("first-session", "installing-droid");
      // Try to uncomplete a valid lesson under a nonexistent track
      markLessonIncomplete("nonexistent-track", "installing-droid");

      // The lesson should still be complete in its actual track
      expect(isLessonComplete("first-session", "installing-droid")).toBe(true);
    });

    it("notifies subscribers on successful uncomplete", () => {
      markLessonComplete("first-session", "installing-droid");

      const listener = vi.fn();
      const unsub = subscribeProgress(listener);

      markLessonIncomplete("first-session", "installing-droid");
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
      markLessonComplete("first-session", "installing-droid");
      expect(isLessonComplete("first-session", "installing-droid")).toBe(true);
    });

    it("returns false after marking a lesson incomplete", () => {
      markLessonComplete("first-session", "installing-droid");
      markLessonIncomplete("first-session", "installing-droid");
      expect(isLessonComplete("first-session", "installing-droid")).toBe(
        false,
      );
    });

    it("returns false for a different lesson in the same track", () => {
      markLessonComplete("first-session", "installing-droid");
      expect(isLessonComplete("first-session", "login-and-ui-tour")).toBe(
        false,
      );
    });

    it("returns false for the same lesson slug in a different track", () => {
      markLessonComplete("first-session", "installing-droid");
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
      markLessonComplete("first-session", "installing-droid");
      const progress = getTrackProgress("first-session");
      expect(progress.completed).toBe(1);
      expect(progress.total).toBe(6);
      expect(progress.percent).toBe(17);
    });

    it("returns correct percentage for 3/6 lessons completed (50%)", () => {
      markLessonComplete("first-session", "installing-droid");
      markLessonComplete("first-session", "login-and-ui-tour");
      markLessonComplete("first-session", "your-first-command");
      const progress = getTrackProgress("first-session");
      expect(progress.completed).toBe(3);
      expect(progress.total).toBe(6);
      expect(progress.percent).toBe(50);
    });

    it("returns 100% when all lessons in a 6-lesson track are complete", () => {
      markLessonComplete("first-session", "installing-droid");
      markLessonComplete("first-session", "login-and-ui-tour");
      markLessonComplete("first-session", "your-first-command");
      markLessonComplete("first-session", "keyboard-shortcuts");
      markLessonComplete("first-session", "settings-and-preferences");
      markLessonComplete("first-session", "slash-commands");
      const progress = getTrackProgress("first-session");
      expect(progress).toEqual({ completed: 6, total: 6, percent: 100 });
    });

    it("returns 100% for a 5-lesson track when all are complete", () => {
      markLessonComplete("customization", "custom-droids");
      markLessonComplete("customization", "skills");
      markLessonComplete("customization", "hooks");
      markLessonComplete("customization", "headless-droid");
      markLessonComplete("customization", "mcp-basics");
      const progress = getTrackProgress("customization");
      expect(progress).toEqual({ completed: 5, total: 5, percent: 100 });
    });

    it("returns 20% for a 5-lesson track with 1 completion", () => {
      markLessonComplete("scaling-up", "agent-readiness");
      const progress = getTrackProgress("scaling-up");
      expect(progress).toEqual({ completed: 1, total: 5, percent: 20 });
    });

    it("does not count invalid lesson slugs", () => {
      markLessonComplete("first-session", "nonexistent-lesson");
      const progress = getTrackProgress("first-session");
      expect(progress.completed).toBe(0);
      expect(progress.percent).toBe(0);
    });

    it("returns zero-ed progress for an unknown track", () => {
      const progress = getTrackProgress("nonexistent-track");
      expect(progress).toEqual({ completed: 0, total: 0, percent: 0 });
    });

    it("updates after uncompleting a lesson", () => {
      markLessonComplete("first-session", "installing-droid");
      markLessonComplete("first-session", "login-and-ui-tour");

      let progress = getTrackProgress("first-session");
      expect(progress.percent).toBe(33);

      markLessonIncomplete("first-session", "installing-droid");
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
      markLessonComplete("first-session", "installing-droid");
      const progress = getTotalProgress();
      expect(progress.completed).toBe(1);
      expect(progress.total).toBe(27);
      expect(progress.percent).toBe(4); // Math.round(1/27 * 100)
    });

    it("returns 100% when all 27 lessons are complete", () => {
      // Track 1
      markLessonComplete("first-session", "installing-droid");
      markLessonComplete("first-session", "login-and-ui-tour");
      markLessonComplete("first-session", "your-first-command");
      markLessonComplete("first-session", "keyboard-shortcuts");
      markLessonComplete("first-session", "settings-and-preferences");
      markLessonComplete("first-session", "slash-commands");
      // Track 2
      markLessonComplete("project-setup", "agents-md");
      markLessonComplete("project-setup", "choosing-models");
      markLessonComplete("project-setup", "reasoning-effort");
      markLessonComplete("project-setup", "ide-plugin");
      markLessonComplete("project-setup", "code-review");
      // Track 3
      markLessonComplete("daily-workflow", "effective-prompting");
      markLessonComplete("daily-workflow", "context-management");
      markLessonComplete("daily-workflow", "specification-mode");
      markLessonComplete("daily-workflow", "auto-run");
      markLessonComplete("daily-workflow", "working-with-tests");
      markLessonComplete("daily-workflow", "debugging-with-droid");
      // Track 4
      markLessonComplete("customization", "custom-droids");
      markLessonComplete("customization", "skills");
      markLessonComplete("customization", "hooks");
      markLessonComplete("customization", "headless-droid");
      markLessonComplete("customization", "mcp-basics");
      // Track 5
      markLessonComplete("scaling-up", "agent-readiness");
      markLessonComplete("scaling-up", "large-features");
      markLessonComplete("scaling-up", "multi-phase-implementation");
      markLessonComplete("scaling-up", "missions-overview");
      markLessonComplete("scaling-up", "mission-control");

      const progress = getTotalProgress();
      expect(progress).toEqual({ completed: 27, total: 27, percent: 100 });
    });

    it("aggregates across multiple tracks correctly", () => {
      markLessonComplete("first-session", "installing-droid");
      markLessonComplete("project-setup", "agents-md");
      markLessonComplete("scaling-up", "mission-control");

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

      markLessonComplete("first-session", "installing-droid");
      expect(callback).toHaveBeenCalledTimes(1);

      unsub();
    });

    it("supports multiple subscribers", () => {
      const cb1 = vi.fn();
      const cb2 = vi.fn();
      const unsub1 = subscribeProgress(cb1);
      const unsub2 = subscribeProgress(cb2);

      markLessonComplete("first-session", "installing-droid");
      expect(cb1).toHaveBeenCalledTimes(1);
      expect(cb2).toHaveBeenCalledTimes(1);

      unsub1();
      unsub2();
    });

    it("stops calling callback after unsubscribe", () => {
      const callback = vi.fn();
      const unsub = subscribeProgress(callback);

      markLessonComplete("first-session", "installing-droid");
      expect(callback).toHaveBeenCalledTimes(1);

      unsub();

      markLessonComplete("first-session", "login-and-ui-tour");
      expect(callback).toHaveBeenCalledTimes(1); // not called again
    });

    it("only unsubscribes the specific callback", () => {
      const cb1 = vi.fn();
      const cb2 = vi.fn();
      const unsub1 = subscribeProgress(cb1);
      subscribeProgress(cb2);

      unsub1();

      markLessonComplete("first-session", "installing-droid");
      expect(cb1).not.toHaveBeenCalled();
      expect(cb2).toHaveBeenCalledTimes(1);
    });

    it("notifies on markLessonIncomplete too", () => {
      markLessonComplete("first-session", "installing-droid");

      const callback = vi.fn();
      const unsub = subscribeProgress(callback);

      markLessonIncomplete("first-session", "installing-droid");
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
      markLessonComplete("first-session", "installing-droid");
      const snapshot = getProgressSnapshot();
      const parsed = JSON.parse(snapshot);
      expect(parsed["first-session"]).toContain("installing-droid");
    });

    it("updates when progress changes", () => {
      const snap1 = getProgressSnapshot();
      markLessonComplete("first-session", "installing-droid");
      const snap2 = getProgressSnapshot();
      expect(snap1).not.toBe(snap2);
    });
  });

  describe("getProgressServerSnapshot", () => {
    it("always returns '{}'", () => {
      markLessonComplete("first-session", "installing-droid");
      expect(getProgressServerSnapshot()).toBe("{}");
    });
  });

  // -------------------------------------------------------------------------
  // Persistence (simulated reload)
  // -------------------------------------------------------------------------
  describe("persistence", () => {
    it("progress data persists in localStorage after setting", () => {
      markLessonComplete("first-session", "installing-droid");
      markLessonComplete("first-session", "login-and-ui-tour");
      markLessonComplete("project-setup", "agents-md");

      // Simulate a "reload" by reading directly from localStorage
      const raw = window.localStorage.getItem(STORAGE_KEY);
      expect(raw).not.toBeNull();
      const data = JSON.parse(raw!);
      expect(data["first-session"]).toContain("installing-droid");
      expect(data["first-session"]).toContain("login-and-ui-tour");
      expect(data["project-setup"]).toContain("agents-md");
    });

    it("functions read persisted data correctly (simulated reload)", () => {
      // Pre-populate localStorage as if we had data from a previous session
      const existingData = {
        "first-session": ["installing-droid", "login-and-ui-tour"],
        "project-setup": ["agents-md"],
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(existingData));

      // Verify functions read from localStorage correctly
      expect(isLessonComplete("first-session", "installing-droid")).toBe(true);
      expect(isLessonComplete("first-session", "login-and-ui-tour")).toBe(
        true,
      );
      expect(
        isLessonComplete("first-session", "your-first-command"),
      ).toBe(false);
      expect(isLessonComplete("project-setup", "agents-md")).toBe(true);

      const trackProgress = getTrackProgress("first-session");
      expect(trackProgress.completed).toBe(2);
      expect(trackProgress.percent).toBe(33);
    });

    it("handles corrupted localStorage gracefully", () => {
      window.localStorage.setItem(STORAGE_KEY, "not valid json {{{");

      // Should not throw, just treat as empty
      expect(isLessonComplete("first-session", "installing-droid")).toBe(
        false,
      );
      expect(getTrackProgress("first-session")).toEqual({
        completed: 0,
        total: 6,
        percent: 0,
      });
    });
  });
});
