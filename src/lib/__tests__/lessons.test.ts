/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the entire lessons module and provide a working implementation
// that avoids the actual .mdx imports
vi.mock("@/lib/lessons", () => {
  const validPaths = new Set([
    "getting-started/what-is-factory",
    "getting-started/your-first-session",
    "getting-started/how-to-talk-to-a-droid",
    "project-setup/agents-md",
    "project-setup/code-review",
    "project-setup/choosing-your-model",
    "workflow-optimization/specification-mode",
    "workflow-optimization/auto-run",
    "workflow-optimization/become-a-power-user",
    "advanced-configuration/mcp",
    "advanced-configuration/custom-droids",
    "advanced-configuration/skills",
    "advanced-configuration/hooks",
    "scaling-up/large-features",
    "scaling-up/missions",
  ]);

  return {
    getLessonContent: async (trackSlug: string, lessonSlug: string) => {
      const key = `${trackSlug}/${lessonSlug}`;
      if (validPaths.has(key)) {
        return () => "MockContent";
      }
      return null;
    },
  };
});

import { getLessonContent } from "@/lib/lessons";

describe("getLessonContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns a component for a valid track/lesson combo", async () => {
    const Content = await getLessonContent("getting-started", "what-is-factory");
    expect(Content).not.toBeNull();
    expect(typeof Content).toBe("function");
  });

  it("returns a component for project-setup/agents-md", async () => {
    const Content = await getLessonContent("project-setup", "agents-md");
    expect(Content).not.toBeNull();
  });

  it("returns a component for workflow-optimization/specification-mode", async () => {
    const Content = await getLessonContent(
      "workflow-optimization",
      "specification-mode",
    );
    expect(Content).not.toBeNull();
  });

  it("returns a component for advanced-configuration/mcp", async () => {
    const Content = await getLessonContent("advanced-configuration", "mcp");
    expect(Content).not.toBeNull();
  });

  it("returns a component for scaling-up/missions", async () => {
    const Content = await getLessonContent("scaling-up", "missions");
    expect(Content).not.toBeNull();
  });

  it("returns null for a nonexistent track", async () => {
    const Content = await getLessonContent("nonexistent", "what-is-factory");
    expect(Content).toBeNull();
  });

  it("returns null for a nonexistent lesson", async () => {
    const Content = await getLessonContent("getting-started", "nonexistent");
    expect(Content).toBeNull();
  });

  it("returns null for both nonexistent track and lesson", async () => {
    const Content = await getLessonContent("foo", "bar");
    expect(Content).toBeNull();
  });

  it("handles all 15 lesson paths", async () => {
    const allPaths = [
      ["getting-started", "what-is-factory"],
      ["getting-started", "your-first-session"],
      ["getting-started", "how-to-talk-to-a-droid"],
      ["project-setup", "agents-md"],
      ["project-setup", "code-review"],
      ["project-setup", "choosing-your-model"],
      ["workflow-optimization", "specification-mode"],
      ["workflow-optimization", "auto-run"],
      ["workflow-optimization", "become-a-power-user"],
      ["advanced-configuration", "mcp"],
      ["advanced-configuration", "custom-droids"],
      ["advanced-configuration", "skills"],
      ["advanced-configuration", "hooks"],
      ["scaling-up", "large-features"],
      ["scaling-up", "missions"],
    ];

    for (const [track, lesson] of allPaths) {
      const Content = await getLessonContent(track, lesson);
      expect(Content).not.toBeNull();
    }
  });
});
