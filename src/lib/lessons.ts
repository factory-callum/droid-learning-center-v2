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
 * them at build time. This map covers all 27 lessons.
 */
const lessonImports: Record<string, LessonImporter> = {
  // Track 1 — First Session (6 lessons)
  "first-session/installing-droid": () =>
    import("@/content/first-session/installing-droid.mdx"),
  "first-session/login-and-ui-tour": () =>
    import("@/content/first-session/login-and-ui-tour.mdx"),
  "first-session/your-first-command": () =>
    import("@/content/first-session/your-first-command.mdx"),
  "first-session/keyboard-shortcuts": () =>
    import("@/content/first-session/keyboard-shortcuts.mdx"),
  "first-session/settings-and-preferences": () =>
    import("@/content/first-session/settings-and-preferences.mdx"),
  "first-session/slash-commands": () =>
    import("@/content/first-session/slash-commands.mdx"),

  // Track 2 — Project Setup (5 lessons)
  "project-setup/agents-md": () =>
    import("@/content/project-setup/agents-md.mdx"),
  "project-setup/choosing-models": () =>
    import("@/content/project-setup/choosing-models.mdx"),
  "project-setup/reasoning-effort": () =>
    import("@/content/project-setup/reasoning-effort.mdx"),
  "project-setup/ide-plugin": () =>
    import("@/content/project-setup/ide-plugin.mdx"),
  "project-setup/code-review": () =>
    import("@/content/project-setup/code-review.mdx"),

  // Track 3 — Daily Workflow (6 lessons)
  "daily-workflow/effective-prompting": () =>
    import("@/content/daily-workflow/effective-prompting.mdx"),
  "daily-workflow/context-management": () =>
    import("@/content/daily-workflow/context-management.mdx"),
  "daily-workflow/specification-mode": () =>
    import("@/content/daily-workflow/specification-mode.mdx"),
  "daily-workflow/auto-run": () =>
    import("@/content/daily-workflow/auto-run.mdx"),
  "daily-workflow/working-with-tests": () =>
    import("@/content/daily-workflow/working-with-tests.mdx"),
  "daily-workflow/debugging-with-droid": () =>
    import("@/content/daily-workflow/debugging-with-droid.mdx"),

  // Track 4 — Customization (5 lessons)
  "customization/custom-droids": () =>
    import("@/content/customization/custom-droids.mdx"),
  "customization/skills": () =>
    import("@/content/customization/skills.mdx"),
  "customization/hooks": () =>
    import("@/content/customization/hooks.mdx"),
  "customization/headless-droid": () =>
    import("@/content/customization/headless-droid.mdx"),
  "customization/mcp-basics": () =>
    import("@/content/customization/mcp-basics.mdx"),

  // Track 5 — Scaling Up (5 lessons)
  "scaling-up/agent-readiness": () =>
    import("@/content/scaling-up/agent-readiness.mdx"),
  "scaling-up/large-features": () =>
    import("@/content/scaling-up/large-features.mdx"),
  "scaling-up/multi-phase-implementation": () =>
    import("@/content/scaling-up/multi-phase-implementation.mdx"),
  "scaling-up/missions-overview": () =>
    import("@/content/scaling-up/missions-overview.mdx"),
  "scaling-up/mission-control": () =>
    import("@/content/scaling-up/mission-control.mdx"),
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
 * @param trackSlug - The track slug (e.g. "first-session")
 * @param lessonSlug - The lesson slug (e.g. "installing-droid")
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
