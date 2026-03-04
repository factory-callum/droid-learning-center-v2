import type { ComponentType } from "react";

type LessonImporter = () => Promise<{ default: ComponentType }>;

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
const lessonImports: Record<string, LessonImporter> = {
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
 * All valid lesson import keys (trackSlug/lessonSlug).
 * Exported for testing to verify coverage without importing MDX files.
 */
export const lessonImportKeys: ReadonlyArray<string> =
  Object.keys(lessonImports);

/**
 * Load the MDX component for a specific lesson.
 * Returns the React component, or null if the lesson content is not found.
 *
 * @param trackSlug - The track slug (e.g. "getting-started")
 * @param lessonSlug - The lesson slug (e.g. "what-is-factory")
 * @param importMap - Optional override for the import map (used in testing)
 */
export async function getLessonContent(
  trackSlug: string,
  lessonSlug: string,
  importMap?: Record<string, LessonImporter>,
): Promise<ComponentType | null> {
  const map = importMap ?? lessonImports;
  const key = `${trackSlug}/${lessonSlug}`;
  const importer = map[key];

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
