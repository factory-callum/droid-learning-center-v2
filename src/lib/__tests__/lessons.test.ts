/**
 * @vitest-environment jsdom
 *
 * Tests for the lesson content loader. Instead of mocking the entire
 * @/lib/lessons module (which would mean we're testing the mock, not
 * the real code), we import the real module and:
 *
 * 1. Verify `lessonImportKeys` covers all 27 lessons.
 * 2. Test `getLessonContent` with a mock import map injected via the
 *    optional `importMap` parameter, exercising the real lookup, error
 *    handling, and return logic.
 */
import { describe, it, expect } from "vitest";
import { getLessonContent, lessonImportKeys } from "@/lib/lessons";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Creates a fake MDX import function that resolves to a component. */
function fakeImporter(name: string) {
  const Component = function MockComponent() {
    return name;
  };
  Component.displayName = name;
  return () => Promise.resolve({ default: Component });
}

/** Creates a fake import function that rejects (simulates missing MDX). */
function brokenImporter() {
  return () => Promise.reject(new Error("MDX not found"));
}

/** A mock import map covering a few valid keys. */
const mockMap: Record<string, () => Promise<{ default: () => string }>> = {
  "first-session/installing-droid": fakeImporter("InstallingDroid"),
  "first-session/login-and-ui-tour": fakeImporter("LoginAndUiTour"),
  "project-setup/agents-md": fakeImporter("AgentsMd"),
  "broken-track/broken-lesson": brokenImporter(),
};

describe("lessonImportKeys", () => {
  const expectedKeys = [
    "first-session/installing-droid",
    "first-session/login-and-ui-tour",
    "first-session/your-first-command",
    "first-session/keyboard-shortcuts",
    "first-session/settings-and-preferences",
    "first-session/slash-commands",
    "project-setup/agents-md",
    "project-setup/choosing-models",
    "project-setup/reasoning-effort",
    "project-setup/ide-plugin",
    "project-setup/code-review",
    "daily-workflow/effective-prompting",
    "daily-workflow/context-management",
    "daily-workflow/specification-mode",
    "daily-workflow/auto-run",
    "daily-workflow/working-with-tests",
    "daily-workflow/debugging-with-droid",
    "customization/custom-droids",
    "customization/skills",
    "customization/hooks",
    "customization/headless-droid",
    "customization/mcp-basics",
    "scaling-up/agent-readiness",
    "scaling-up/large-features",
    "scaling-up/multi-phase-implementation",
    "scaling-up/missions-overview",
    "scaling-up/mission-control",
  ];

  it("contains exactly 27 lesson keys", () => {
    expect(lessonImportKeys).toHaveLength(27);
  });

  it("covers all expected track/lesson combinations", () => {
    for (const key of expectedKeys) {
      expect(lessonImportKeys).toContain(key);
    }
  });

  it("contains no unexpected keys", () => {
    for (const key of lessonImportKeys) {
      expect(expectedKeys).toContain(key);
    }
  });
});

describe("getLessonContent", () => {
  it("returns a component for a valid track/lesson combo", async () => {
    const Content = await getLessonContent(
      "first-session",
      "installing-droid",
      mockMap,
    );
    expect(Content).not.toBeNull();
    expect(typeof Content).toBe("function");
  });

  it("returns a component for project-setup/agents-md", async () => {
    const Content = await getLessonContent(
      "project-setup",
      "agents-md",
      mockMap,
    );
    expect(Content).not.toBeNull();
  });

  it("returns null for a nonexistent track", async () => {
    const Content = await getLessonContent(
      "nonexistent",
      "installing-droid",
      mockMap,
    );
    expect(Content).toBeNull();
  });

  it("returns null for a nonexistent lesson", async () => {
    const Content = await getLessonContent(
      "first-session",
      "nonexistent",
      mockMap,
    );
    expect(Content).toBeNull();
  });

  it("returns null for both nonexistent track and lesson", async () => {
    const Content = await getLessonContent("foo", "bar", mockMap);
    expect(Content).toBeNull();
  });

  it("returns null when the import throws (MDX compile error)", async () => {
    const Content = await getLessonContent(
      "broken-track",
      "broken-lesson",
      mockMap,
    );
    expect(Content).toBeNull();
  });

  it("returns the default export of the resolved module", async () => {
    const Content = await getLessonContent(
      "first-session",
      "login-and-ui-tour",
      mockMap,
    );
    expect(Content).not.toBeNull();
    expect((Content as { displayName?: string }).displayName).toBe(
      "LoginAndUiTour",
    );
  });
});
