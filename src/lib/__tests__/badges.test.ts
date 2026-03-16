/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach } from "vitest";
import {
  isTrackBadgeEarned,
  isDroidWhispererEarned,
  getAllBadgeStates,
} from "@/lib/badges";
import {
  markLessonComplete,
  markLessonIncomplete,
} from "@/lib/progress";

describe("badges", () => {
  beforeEach(() => {
    window.localStorage.removeItem("dlc-progress");
  });

  // -------------------------------------------------------------------------
  // Helper: complete all lessons in a track
  // -------------------------------------------------------------------------
  function completeTrack(trackSlug: string, lessonSlugs: string[]): void {
    for (const slug of lessonSlugs) {
      markLessonComplete(trackSlug, slug);
    }
  }

  const track1Lessons = [
    "installing-droid",
    "login-and-ui-tour",
    "your-first-command",
    "keyboard-shortcuts",
    "settings-and-preferences",
    "slash-commands",
  ];
  const track2Lessons = [
    "agents-md",
    "choosing-models",
    "reasoning-effort",
    "ide-plugin",
    "code-review",
  ];
  const track3Lessons = [
    "effective-prompting",
    "context-management",
    "specification-mode",
    "auto-run",
    "working-with-tests",
    "debugging-with-droid",
  ];
  const track4Lessons = [
    "custom-droids",
    "skills",
    "hooks",
    "headless-droid",
    "mcp-basics",
  ];
  const track5Lessons = [
    "agent-readiness",
    "large-features",
    "multi-phase-implementation",
    "missions-overview",
    "mission-control",
  ];

  function completeAllLessons(): void {
    completeTrack("first-session", track1Lessons);
    completeTrack("project-setup", track2Lessons);
    completeTrack("daily-workflow", track3Lessons);
    completeTrack("customization", track4Lessons);
    completeTrack("scaling-up", track5Lessons);
  }

  // -------------------------------------------------------------------------
  // isTrackBadgeEarned
  // -------------------------------------------------------------------------
  describe("isTrackBadgeEarned", () => {
    it("returns false when no lessons are completed", () => {
      expect(isTrackBadgeEarned("first-session")).toBe(false);
    });

    it("returns false when only some lessons are completed", () => {
      markLessonComplete("first-session", "installing-droid");
      markLessonComplete("first-session", "login-and-ui-tour");
      expect(isTrackBadgeEarned("first-session")).toBe(false);
    });

    it("returns true when all lessons in a 6-lesson track are completed", () => {
      completeTrack("first-session", track1Lessons);
      expect(isTrackBadgeEarned("first-session")).toBe(true);
    });

    it("returns true when all lessons in a 5-lesson track are completed", () => {
      completeTrack("customization", track4Lessons);
      expect(isTrackBadgeEarned("customization")).toBe(true);
    });

    it("returns true when all lessons in scaling-up are completed", () => {
      completeTrack("scaling-up", track5Lessons);
      expect(isTrackBadgeEarned("scaling-up")).toBe(true);
    });

    it("badge is revoked when a lesson is uncompleted", () => {
      completeTrack("first-session", track1Lessons);
      expect(isTrackBadgeEarned("first-session")).toBe(true);

      markLessonIncomplete("first-session", "installing-droid");
      expect(isTrackBadgeEarned("first-session")).toBe(false);
    });

    it("badge is re-earned when the lesson is completed again", () => {
      completeTrack("first-session", track1Lessons);
      markLessonIncomplete("first-session", "installing-droid");
      expect(isTrackBadgeEarned("first-session")).toBe(false);

      markLessonComplete("first-session", "installing-droid");
      expect(isTrackBadgeEarned("first-session")).toBe(true);
    });

    it("returns false for a nonexistent track", () => {
      expect(isTrackBadgeEarned("nonexistent-track")).toBe(false);
    });

    it("does not affect other tracks", () => {
      completeTrack("first-session", track1Lessons);
      expect(isTrackBadgeEarned("first-session")).toBe(true);
      expect(isTrackBadgeEarned("project-setup")).toBe(false);
    });
  });

  // -------------------------------------------------------------------------
  // isDroidWhispererEarned
  // -------------------------------------------------------------------------
  describe("isDroidWhispererEarned", () => {
    it("returns false when no lessons are completed", () => {
      expect(isDroidWhispererEarned()).toBe(false);
    });

    it("returns false when only some tracks are fully completed", () => {
      completeTrack("first-session", track1Lessons);
      completeTrack("project-setup", track2Lessons);
      completeTrack("daily-workflow", track3Lessons);
      completeTrack("customization", track4Lessons);
      // Track 5 not complete
      expect(isDroidWhispererEarned()).toBe(false);
    });

    it("returns false when 26 of 27 lessons are complete", () => {
      completeTrack("first-session", track1Lessons);
      completeTrack("project-setup", track2Lessons);
      completeTrack("daily-workflow", track3Lessons);
      completeTrack("customization", track4Lessons);
      markLessonComplete("scaling-up", "agent-readiness");
      markLessonComplete("scaling-up", "large-features");
      markLessonComplete("scaling-up", "multi-phase-implementation");
      markLessonComplete("scaling-up", "missions-overview");
      // 26 lessons complete, 1 missing
      expect(isDroidWhispererEarned()).toBe(false);
    });

    it("returns true only when ALL 27 lessons are complete", () => {
      completeAllLessons();
      expect(isDroidWhispererEarned()).toBe(true);
    });

    it("is revoked when any lesson is uncompleted", () => {
      completeAllLessons();
      expect(isDroidWhispererEarned()).toBe(true);

      markLessonIncomplete("first-session", "installing-droid");
      expect(isDroidWhispererEarned()).toBe(false);
    });

    it("is revoked when a lesson from any track is uncompleted", () => {
      completeAllLessons();
      expect(isDroidWhispererEarned()).toBe(true);

      markLessonIncomplete("customization", "hooks");
      expect(isDroidWhispererEarned()).toBe(false);
    });

    it("is re-earned when uncompleted lesson is completed again", () => {
      completeAllLessons();
      markLessonIncomplete("scaling-up", "mission-control");
      expect(isDroidWhispererEarned()).toBe(false);

      markLessonComplete("scaling-up", "mission-control");
      expect(isDroidWhispererEarned()).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  // getAllBadgeStates
  // -------------------------------------------------------------------------
  describe("getAllBadgeStates", () => {
    it("returns all badges locked when nothing is completed", () => {
      const states = getAllBadgeStates();
      expect(states.trackBadges["first-session"]).toBe(false);
      expect(states.trackBadges["project-setup"]).toBe(false);
      expect(states.trackBadges["daily-workflow"]).toBe(false);
      expect(states.trackBadges["customization"]).toBe(false);
      expect(states.trackBadges["scaling-up"]).toBe(false);
      expect(states.droidWhisperer).toBe(false);
    });

    it("returns correct state when one track is completed", () => {
      completeTrack("first-session", track1Lessons);

      const states = getAllBadgeStates();
      expect(states.trackBadges["first-session"]).toBe(true);
      expect(states.trackBadges["project-setup"]).toBe(false);
      expect(states.trackBadges["daily-workflow"]).toBe(false);
      expect(states.trackBadges["customization"]).toBe(false);
      expect(states.trackBadges["scaling-up"]).toBe(false);
      expect(states.droidWhisperer).toBe(false);
    });

    it("returns correct state when multiple tracks are completed", () => {
      completeTrack("first-session", track1Lessons);
      completeTrack("project-setup", track2Lessons);
      completeTrack("scaling-up", track5Lessons);

      const states = getAllBadgeStates();
      expect(states.trackBadges["first-session"]).toBe(true);
      expect(states.trackBadges["project-setup"]).toBe(true);
      expect(states.trackBadges["daily-workflow"]).toBe(false);
      expect(states.trackBadges["customization"]).toBe(false);
      expect(states.trackBadges["scaling-up"]).toBe(true);
      expect(states.droidWhisperer).toBe(false);
    });

    it("returns all badges including Droid Whisperer when all complete", () => {
      completeAllLessons();

      const states = getAllBadgeStates();
      expect(states.trackBadges["first-session"]).toBe(true);
      expect(states.trackBadges["project-setup"]).toBe(true);
      expect(states.trackBadges["daily-workflow"]).toBe(true);
      expect(states.trackBadges["customization"]).toBe(true);
      expect(states.trackBadges["scaling-up"]).toBe(true);
      expect(states.droidWhisperer).toBe(true);
    });

    it("contains exactly 5 track badge entries", () => {
      const states = getAllBadgeStates();
      expect(Object.keys(states.trackBadges)).toHaveLength(5);
    });

    it("badge states update correctly after revocation", () => {
      completeAllLessons();
      let states = getAllBadgeStates();
      expect(states.trackBadges["first-session"]).toBe(true);
      expect(states.droidWhisperer).toBe(true);

      markLessonIncomplete("first-session", "installing-droid");
      states = getAllBadgeStates();
      expect(states.trackBadges["first-session"]).toBe(false);
      expect(states.droidWhisperer).toBe(false);
      // Other track badges should remain
      expect(states.trackBadges["project-setup"]).toBe(true);
      expect(states.trackBadges["daily-workflow"]).toBe(true);
      expect(states.trackBadges["customization"]).toBe(true);
      expect(states.trackBadges["scaling-up"]).toBe(true);
    });

    it("badge revocation for Track 3 only affects Track 3 and Droid Whisperer", () => {
      completeAllLessons();
      let states = getAllBadgeStates();
      expect(states.trackBadges["daily-workflow"]).toBe(true);
      expect(states.droidWhisperer).toBe(true);

      // Uncomplete a lesson in Track 3
      markLessonIncomplete("daily-workflow", "specification-mode");
      states = getAllBadgeStates();

      // Track 3 badge should be revoked
      expect(states.trackBadges["daily-workflow"]).toBe(false);
      // Droid Whisperer should be revoked
      expect(states.droidWhisperer).toBe(false);
      // All other track badges should remain
      expect(states.trackBadges["first-session"]).toBe(true);
      expect(states.trackBadges["project-setup"]).toBe(true);
      expect(states.trackBadges["customization"]).toBe(true);
      expect(states.trackBadges["scaling-up"]).toBe(true);
    });

    it("Track 3 badge is re-earned after re-completing the uncompleted lesson", () => {
      completeAllLessons();
      markLessonIncomplete("daily-workflow", "auto-run");

      let states = getAllBadgeStates();
      expect(states.trackBadges["daily-workflow"]).toBe(false);
      expect(states.droidWhisperer).toBe(false);

      markLessonComplete("daily-workflow", "auto-run");
      states = getAllBadgeStates();
      expect(states.trackBadges["daily-workflow"]).toBe(true);
      expect(states.droidWhisperer).toBe(true);
    });
  });
});
