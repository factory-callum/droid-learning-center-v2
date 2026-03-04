import type { ComponentType } from "react";

/**
 * Dynamic import mapping for track-slug/lesson-slug → MDX component.
 *
 * Uses Next.js dynamic imports to load MDX content lazily. Each key is
 * a composite `trackSlug/lessonSlug` path that maps to the MDX file
 * located at `src/content/{trackSlug}/{lessonSlug}.mdx`.
 *
 * NOTE: We must use explicit static import paths for Next.js to discover
 * them at build time. This map covers all 15 lessons.
 */
const lessonImports: Record<
  string,
  () => Promise<{ default: ComponentType }>
> = {
  // Track 1 — Getting Started
  "getting-started/what-is-factory": () =>
    import("@/content/getting-started/what-is-factory.mdx"),
  "getting-started/your-first-session": () =>
    import("@/content/getting-started/your-first-session.mdx"),
  "getting-started/how-to-talk-to-a-droid": () =>
    import("@/content/getting-started/how-to-talk-to-a-droid.mdx"),

  // Track 2 — Project Setup
  "project-setup/agents-md": () =>
    import("@/content/project-setup/agents-md.mdx"),
  "project-setup/code-review": () =>
    import("@/content/project-setup/code-review.mdx"),
  "project-setup/choosing-your-model": () =>
    import("@/content/project-setup/choosing-your-model.mdx"),

  // Track 3 — Workflow Optimization
  "workflow-optimization/specification-mode": () =>
    import("@/content/workflow-optimization/specification-mode.mdx"),
  "workflow-optimization/auto-run": () =>
    import("@/content/workflow-optimization/auto-run.mdx"),
  "workflow-optimization/become-a-power-user": () =>
    import("@/content/workflow-optimization/become-a-power-user.mdx"),

  // Track 4 — Advanced Configuration
  "advanced-configuration/mcp": () =>
    import("@/content/advanced-configuration/mcp.mdx"),
  "advanced-configuration/custom-droids": () =>
    import("@/content/advanced-configuration/custom-droids.mdx"),
  "advanced-configuration/skills": () =>
    import("@/content/advanced-configuration/skills.mdx"),
  "advanced-configuration/hooks": () =>
    import("@/content/advanced-configuration/hooks.mdx"),

  // Track 5 — Scaling Up
  "scaling-up/large-features": () =>
    import("@/content/scaling-up/large-features.mdx"),
  "scaling-up/missions": () =>
    import("@/content/scaling-up/missions.mdx"),
};

/**
 * Load the MDX component for a specific lesson.
 * Returns the React component, or null if the lesson content is not found.
 */
export async function getLessonContent(
  trackSlug: string,
  lessonSlug: string,
): Promise<ComponentType | null> {
  const key = `${trackSlug}/${lessonSlug}`;
  const importer = lessonImports[key];

  if (!importer) {
    return null;
  }

  try {
    const mod = await importer();
    return mod.default;
  } catch {
    // MDX file not yet created — return null gracefully
    return null;
  }
}
