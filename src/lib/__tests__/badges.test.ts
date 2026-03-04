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
    "what-is-factory",
    "your-first-session",
    "how-to-talk-to-a-droid",
  ];
  const track2Lessons = ["agents-md", "code-review", "choosing-your-model"];
  const track3Lessons = [
    "specification-mode",
    "auto-run",
    "become-a-power-user",
  ];
  const track4Lessons = ["mcp", "custom-droids", "skills", "hooks"];
  const track5Lessons = ["large-features", "missions"];

  function completeAllLessons(): void {
    completeTrack("getting-started", track1Lessons);
    completeTrack("project-setup", track2Lessons);
    completeTrack("workflow-optimization", track3Lessons);
    completeTrack("advanced-configuration", track4Lessons);
    completeTrack("scaling-up", track5Lessons);
  }

  // -------------------------------------------------------------------------
  // isTrackBadgeEarned
  // -------------------------------------------------------------------------
  describe("isTrackBadgeEarned", () => {
    it("returns false when no lessons are completed", () => {
      expect(isTrackBadgeEarned("getting-started")).toBe(false);
    });

    it("returns false when only some lessons are completed", () => {
      markLessonComplete("getting-started", "what-is-factory");
      markLessonComplete("getting-started", "your-first-session");
      expect(isTrackBadgeEarned("getting-started")).toBe(false);
    });

    it("returns true when all lessons in a 3-lesson track are completed", () => {
      completeTrack("getting-started", track1Lessons);
      expect(isTrackBadgeEarned("getting-started")).toBe(true);
    });

    it("returns true when all lessons in a 4-lesson track are completed", () => {
      completeTrack("advanced-configuration", track4Lessons);
      expect(isTrackBadgeEarned("advanced-configuration")).toBe(true);
    });

    it("returns true when all lessons in a 2-lesson track are completed", () => {
      completeTrack("scaling-up", track5Lessons);
      expect(isTrackBadgeEarned("scaling-up")).toBe(true);
    });

    it("badge is revoked when a lesson is uncompleted", () => {
      completeTrack("getting-started", track1Lessons);
      expect(isTrackBadgeEarned("getting-started")).toBe(true);

      markLessonIncomplete("getting-started", "what-is-factory");
      expect(isTrackBadgeEarned("getting-started")).toBe(false);
    });

    it("badge is re-earned when the lesson is completed again", () => {
      completeTrack("getting-started", track1Lessons);
      markLessonIncomplete("getting-started", "what-is-factory");
      expect(isTrackBadgeEarned("getting-started")).toBe(false);

      markLessonComplete("getting-started", "what-is-factory");
      expect(isTrackBadgeEarned("getting-started")).toBe(true);
    });

    it("returns false for a nonexistent track", () => {
      expect(isTrackBadgeEarned("nonexistent-track")).toBe(false);
    });

    it("does not affect other tracks", () => {
      completeTrack("getting-started", track1Lessons);
      expect(isTrackBadgeEarned("getting-started")).toBe(true);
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
      completeTrack("getting-started", track1Lessons);
      completeTrack("project-setup", track2Lessons);
      completeTrack("workflow-optimization", track3Lessons);
      completeTrack("advanced-configuration", track4Lessons);
      // Track 5 not complete
      expect(isDroidWhispererEarned()).toBe(false);
    });

    it("returns false when 14 of 15 lessons are complete", () => {
      completeTrack("getting-started", track1Lessons);
      completeTrack("project-setup", track2Lessons);
      completeTrack("workflow-optimization", track3Lessons);
      completeTrack("advanced-configuration", track4Lessons);
      markLessonComplete("scaling-up", "large-features");
      // 14 lessons complete, 1 missing
      expect(isDroidWhispererEarned()).toBe(false);
    });

    it("returns true only when ALL 15 lessons are complete", () => {
      completeAllLessons();
      expect(isDroidWhispererEarned()).toBe(true);
    });

    it("is revoked when any lesson is uncompleted", () => {
      completeAllLessons();
      expect(isDroidWhispererEarned()).toBe(true);

      markLessonIncomplete("getting-started", "what-is-factory");
      expect(isDroidWhispererEarned()).toBe(false);
    });

    it("is revoked when a lesson from any track is uncompleted", () => {
      completeAllLessons();
      expect(isDroidWhispererEarned()).toBe(true);

      markLessonIncomplete("advanced-configuration", "hooks");
      expect(isDroidWhispererEarned()).toBe(false);
    });

    it("is re-earned when uncompleted lesson is completed again", () => {
      completeAllLessons();
      markLessonIncomplete("scaling-up", "missions");
      expect(isDroidWhispererEarned()).toBe(false);

      markLessonComplete("scaling-up", "missions");
      expect(isDroidWhispererEarned()).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  // getAllBadgeStates
  // -------------------------------------------------------------------------
  describe("getAllBadgeStates", () => {
    it("returns all badges locked when nothing is completed", () => {
      const states = getAllBadgeStates();
      expect(states.trackBadges["getting-started"]).toBe(false);
      expect(states.trackBadges["project-setup"]).toBe(false);
      expect(states.trackBadges["workflow-optimization"]).toBe(false);
      expect(states.trackBadges["advanced-configuration"]).toBe(false);
      expect(states.trackBadges["scaling-up"]).toBe(false);
      expect(states.droidWhisperer).toBe(false);
    });

    it("returns correct state when one track is completed", () => {
      completeTrack("getting-started", track1Lessons);

      const states = getAllBadgeStates();
      expect(states.trackBadges["getting-started"]).toBe(true);
      expect(states.trackBadges["project-setup"]).toBe(false);
      expect(states.trackBadges["workflow-optimization"]).toBe(false);
      expect(states.trackBadges["advanced-configuration"]).toBe(false);
      expect(states.trackBadges["scaling-up"]).toBe(false);
      expect(states.droidWhisperer).toBe(false);
    });

    it("returns correct state when multiple tracks are completed", () => {
      completeTrack("getting-started", track1Lessons);
      completeTrack("project-setup", track2Lessons);
      completeTrack("scaling-up", track5Lessons);

      const states = getAllBadgeStates();
      expect(states.trackBadges["getting-started"]).toBe(true);
      expect(states.trackBadges["project-setup"]).toBe(true);
      expect(states.trackBadges["workflow-optimization"]).toBe(false);
      expect(states.trackBadges["advanced-configuration"]).toBe(false);
      expect(states.trackBadges["scaling-up"]).toBe(true);
      expect(states.droidWhisperer).toBe(false);
    });

    it("returns all badges including Droid Whisperer when all complete", () => {
      completeAllLessons();

      const states = getAllBadgeStates();
      expect(states.trackBadges["getting-started"]).toBe(true);
      expect(states.trackBadges["project-setup"]).toBe(true);
      expect(states.trackBadges["workflow-optimization"]).toBe(true);
      expect(states.trackBadges["advanced-configuration"]).toBe(true);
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
      expect(states.trackBadges["getting-started"]).toBe(true);
      expect(states.droidWhisperer).toBe(true);

      markLessonIncomplete("getting-started", "what-is-factory");
      states = getAllBadgeStates();
      expect(states.trackBadges["getting-started"]).toBe(false);
      expect(states.droidWhisperer).toBe(false);
      // Other track badges should remain
      expect(states.trackBadges["project-setup"]).toBe(true);
      expect(states.trackBadges["workflow-optimization"]).toBe(true);
      expect(states.trackBadges["advanced-configuration"]).toBe(true);
      expect(states.trackBadges["scaling-up"]).toBe(true);
    });

    it("badge revocation for Track 3 only affects Track 3 and Droid Whisperer", () => {
      completeAllLessons();
      let states = getAllBadgeStates();
      expect(states.trackBadges["workflow-optimization"]).toBe(true);
      expect(states.droidWhisperer).toBe(true);

      // Uncomplete a lesson in Track 3
      markLessonIncomplete("workflow-optimization", "specification-mode");
      states = getAllBadgeStates();

      // Track 3 badge should be revoked
      expect(states.trackBadges["workflow-optimization"]).toBe(false);
      // Droid Whisperer should be revoked
      expect(states.droidWhisperer).toBe(false);
      // All other track badges should remain
      expect(states.trackBadges["getting-started"]).toBe(true);
      expect(states.trackBadges["project-setup"]).toBe(true);
      expect(states.trackBadges["advanced-configuration"]).toBe(true);
      expect(states.trackBadges["scaling-up"]).toBe(true);
    });

    it("Track 3 badge is re-earned after re-completing the uncompleted lesson", () => {
      completeAllLessons();
      markLessonIncomplete("workflow-optimization", "auto-run");

      let states = getAllBadgeStates();
      expect(states.trackBadges["workflow-optimization"]).toBe(false);
      expect(states.droidWhisperer).toBe(false);

      markLessonComplete("workflow-optimization", "auto-run");
      states = getAllBadgeStates();
      expect(states.trackBadges["workflow-optimization"]).toBe(true);
      expect(states.droidWhisperer).toBe(true);
    });
  });
});
