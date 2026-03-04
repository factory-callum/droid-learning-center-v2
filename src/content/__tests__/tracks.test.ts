/**
 * @vitest-environment jsdom
 */
import { describe, it, expect } from "vitest";
import {
  tracks,
  lessons,
  getAllTracks,
  getTrack,
  getTrackLessons,
  getLesson,
  getAllLessonPaths,
} from "@/content/tracks";

describe("tracks data", () => {
  it("contains exactly 5 tracks", () => {
    expect(tracks).toHaveLength(5);
  });

  it("tracks are in canonical order (1-5)", () => {
    const orders = tracks.map((t) => t.order);
    expect(orders).toEqual([1, 2, 3, 4, 5]);
  });

  it("each track has all required fields", () => {
    for (const track of tracks) {
      expect(track.id).toBeTruthy();
      expect(track.slug).toBeTruthy();
      expect(track.title).toBeTruthy();
      expect(track.description).toBeTruthy();
      expect(track.lessonCount).toBeGreaterThan(0);
      expect(typeof track.requiresAuth).toBe("boolean");
      expect(track.order).toBeGreaterThan(0);
    }
  });

  it("tracks 1-2 do not require auth", () => {
    const freeTracks = tracks.filter((t) => t.order <= 2);
    expect(freeTracks.every((t) => !t.requiresAuth)).toBe(true);
  });

  it("tracks 3-5 require auth", () => {
    const gatedTracks = tracks.filter((t) => t.order >= 3);
    expect(gatedTracks.every((t) => t.requiresAuth)).toBe(true);
  });

  it("track slugs are unique", () => {
    const slugs = tracks.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("track IDs are unique", () => {
    const ids = tracks.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("lessons data", () => {
  it("contains exactly 15 lessons", () => {
    expect(lessons).toHaveLength(15);
  });

  it("lesson count per track matches track.lessonCount", () => {
    for (const track of tracks) {
      const trackLessons = lessons.filter((l) => l.trackSlug === track.slug);
      expect(trackLessons).toHaveLength(track.lessonCount);
    }
  });

  it("each lesson has all required fields", () => {
    for (const lesson of lessons) {
      expect(lesson.id).toBeTruthy();
      expect(lesson.slug).toBeTruthy();
      expect(lesson.title).toBeTruthy();
      expect(lesson.trackSlug).toBeTruthy();
      expect(lesson.description).toBeTruthy();
      expect(lesson.duration).toBeTruthy();
      expect(lesson.order).toBeGreaterThan(0);
    }
  });

  it("all lesson trackSlugs reference valid tracks", () => {
    const trackSlugs = new Set(tracks.map((t) => t.slug));
    for (const lesson of lessons) {
      expect(trackSlugs.has(lesson.trackSlug)).toBe(true);
    }
  });

  it("lesson IDs are unique", () => {
    const ids = lessons.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("lesson slugs are unique within each track", () => {
    for (const track of tracks) {
      const trackLessons = lessons.filter((l) => l.trackSlug === track.slug);
      const slugs = trackLessons.map((l) => l.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
    }
  });

  it("lessons within each track have sequential order starting from 1", () => {
    for (const track of tracks) {
      const trackLessons = lessons
        .filter((l) => l.trackSlug === track.slug)
        .sort((a, b) => a.order - b.order);
      const orders = trackLessons.map((l) => l.order);
      const expected = Array.from(
        { length: trackLessons.length },
        (_, i) => i + 1,
      );
      expect(orders).toEqual(expected);
    }
  });
});

describe("getAllTracks()", () => {
  it("returns all 5 tracks", () => {
    expect(getAllTracks()).toHaveLength(5);
  });

  it("returns tracks in canonical order", () => {
    const result = getAllTracks();
    expect(result[0].order).toBe(1);
    expect(result[4].order).toBe(5);
  });

  it("returns the same tracks array reference", () => {
    expect(getAllTracks()).toBe(tracks);
  });
});

describe("getTrack()", () => {
  it("returns the correct track by slug", () => {
    const track = getTrack("getting-started");
    expect(track).toBeDefined();
    expect(track?.title).toBe("Getting Started");
    expect(track?.order).toBe(1);
  });

  it("returns undefined for unknown slug", () => {
    expect(getTrack("nonexistent")).toBeUndefined();
  });

  it("returns correct track for each existing slug", () => {
    for (const track of tracks) {
      const found = getTrack(track.slug);
      expect(found).toBeDefined();
      expect(found?.id).toBe(track.id);
    }
  });
});

describe("getTrackLessons()", () => {
  it("returns 3 lessons for getting-started", () => {
    const result = getTrackLessons("getting-started");
    expect(result).toHaveLength(3);
  });

  it("returns 3 lessons for project-setup", () => {
    const result = getTrackLessons("project-setup");
    expect(result).toHaveLength(3);
  });

  it("returns 3 lessons for workflow-optimization", () => {
    const result = getTrackLessons("workflow-optimization");
    expect(result).toHaveLength(3);
  });

  it("returns 4 lessons for advanced-configuration", () => {
    const result = getTrackLessons("advanced-configuration");
    expect(result).toHaveLength(4);
  });

  it("returns 2 lessons for scaling-up", () => {
    const result = getTrackLessons("scaling-up");
    expect(result).toHaveLength(2);
  });

  it("returns lessons sorted by order", () => {
    for (const track of tracks) {
      const result = getTrackLessons(track.slug);
      for (let i = 1; i < result.length; i++) {
        expect(result[i].order).toBeGreaterThan(result[i - 1].order);
      }
    }
  });

  it("returns empty array for unknown track", () => {
    expect(getTrackLessons("nonexistent")).toHaveLength(0);
  });
});

describe("getLesson()", () => {
  it("returns the correct lesson by track and lesson slugs", () => {
    const lesson = getLesson("getting-started", "what-is-factory");
    expect(lesson).toBeDefined();
    expect(lesson?.title).toBe("What is Factory & Droid?");
  });

  it("returns undefined for wrong track slug", () => {
    expect(getLesson("nonexistent", "what-is-factory")).toBeUndefined();
  });

  it("returns undefined for wrong lesson slug", () => {
    expect(getLesson("getting-started", "nonexistent")).toBeUndefined();
  });

  it("returns undefined when lesson exists in different track", () => {
    // "agents-md" belongs to project-setup, not getting-started
    expect(getLesson("getting-started", "agents-md")).toBeUndefined();
  });

  it("finds all 15 lessons correctly", () => {
    for (const lesson of lessons) {
      const found = getLesson(lesson.trackSlug, lesson.slug);
      expect(found).toBeDefined();
      expect(found?.id).toBe(lesson.id);
    }
  });
});

describe("getAllLessonPaths()", () => {
  it("returns 15 path pairs", () => {
    expect(getAllLessonPaths()).toHaveLength(15);
  });

  it("each pair has track and lesson string fields", () => {
    const paths = getAllLessonPaths();
    for (const path of paths) {
      expect(typeof path.track).toBe("string");
      expect(typeof path.lesson).toBe("string");
      expect(path.track.length).toBeGreaterThan(0);
      expect(path.lesson.length).toBeGreaterThan(0);
    }
  });

  it("all paths reference valid track/lesson combos", () => {
    const paths = getAllLessonPaths();
    for (const path of paths) {
      const lesson = getLesson(path.track, path.lesson);
      expect(lesson).toBeDefined();
    }
  });

  it("path pairs are unique", () => {
    const paths = getAllLessonPaths();
    const keys = paths.map((p) => `${p.track}/${p.lesson}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
