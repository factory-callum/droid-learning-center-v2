import type { Track, Lesson } from "@/types";

/**
 * All learning tracks in canonical order.
 * Tracks 1-2 are free (no auth required), Tracks 3-5 require authentication.
 */
export const tracks: Track[] = [
  {
    id: "track-1",
    slug: "getting-started",
    title: "Getting Started",
    description:
      "Learn the fundamentals of Factory and Droid — from installation to your first productive session.",
    lessonCount: 3,
    requiresAuth: false,
    order: 1,
  },
  {
    id: "track-2",
    slug: "project-setup",
    title: "Project Setup",
    description:
      "Configure your projects for maximum AI-assisted productivity with AGENTS.md, code review, and model selection.",
    lessonCount: 3,
    requiresAuth: false,
    order: 2,
  },
  {
    id: "track-3",
    slug: "workflow-optimization",
    title: "Workflow Optimization",
    description:
      "Master specification mode, auto-run, and advanced workflows to become a power user.",
    lessonCount: 3,
    requiresAuth: true,
    order: 3,
  },
  {
    id: "track-4",
    slug: "advanced-configuration",
    title: "Advanced Configuration",
    description:
      "Extend Droid with MCP integrations, custom droids, skills, and lifecycle hooks.",
    lessonCount: 4,
    requiresAuth: true,
    order: 4,
  },
  {
    id: "track-5",
    slug: "scaling-up",
    title: "Scaling Up",
    description:
      "Tackle large-scale features and orchestrated multi-agent missions for enterprise projects.",
    lessonCount: 2,
    requiresAuth: true,
    order: 5,
  },
];

/**
 * All lessons across every track, in canonical order within each track.
 */
export const lessons: Lesson[] = [
  // Track 1 — Getting Started
  {
    id: "lesson-1",
    slug: "what-is-factory",
    title: "What is Factory & Droid?",
    trackSlug: "getting-started",
    description:
      "Discover the Factory platform, understand what Droid is, and set up your environment.",
    duration: "15 min",
    order: 1,
  },
  {
    id: "lesson-2",
    slug: "your-first-session",
    title: "Your First Session",
    trackSlug: "getting-started",
    description:
      "Navigate the TUI, learn keyboard shortcuts, and run your first Droid commands.",
    duration: "20 min",
    order: 2,
  },
  {
    id: "lesson-3",
    slug: "how-to-talk-to-a-droid",
    title: "How to Talk to a Droid",
    trackSlug: "getting-started",
    description:
      "Master effective prompting patterns, context management, and avoid common anti-patterns.",
    duration: "20 min",
    order: 3,
  },
  // Track 2 — Project Setup
  {
    id: "lesson-4",
    slug: "agents-md",
    title: "AGENTS.md: Your Project Briefing",
    trackSlug: "project-setup",
    description:
      "Write and maintain an AGENTS.md that gives Droid deep project understanding.",
    duration: "20 min",
    order: 1,
  },
  {
    id: "lesson-5",
    slug: "code-review",
    title: "AI-Powered Code Review",
    trackSlug: "project-setup",
    description:
      "Use the /review command for automated code review with severity levels and CI integration.",
    duration: "15 min",
    order: 2,
  },
  {
    id: "lesson-6",
    slug: "choosing-your-model",
    title: "Choosing Your Model",
    trackSlug: "project-setup",
    description:
      "Understand the model stack, match models to tasks, and optimize cost and quality.",
    duration: "15 min",
    order: 3,
  },
  // Track 3 — Workflow Optimization
  {
    id: "lesson-7",
    slug: "specification-mode",
    title: "Specification Mode",
    trackSlug: "workflow-optimization",
    description:
      "Plan before you code — use specification mode for a deliberate, reviewable workflow.",
    duration: "20 min",
    order: 1,
  },
  {
    id: "lesson-8",
    slug: "auto-run",
    title: "Auto-Run Mode",
    trackSlug: "workflow-optimization",
    description:
      "Configure autonomy levels, understand risk classification, and use safety interlocks.",
    duration: "15 min",
    order: 2,
  },
  {
    id: "lesson-9",
    slug: "become-a-power-user",
    title: "Become a Power User",
    trackSlug: "workflow-optimization",
    description:
      "Combine IDE plugin, spec mode, AGENTS.md, and agent readiness for peak productivity.",
    duration: "20 min",
    order: 3,
  },
  // Track 4 — Advanced Configuration
  {
    id: "lesson-10",
    slug: "mcp",
    title: "Model Context Protocol (MCP)",
    trackSlug: "advanced-configuration",
    description:
      "Connect Droid to external tools and services via the Model Context Protocol.",
    duration: "25 min",
    order: 1,
  },
  {
    id: "lesson-11",
    slug: "custom-droids",
    title: "Custom Droids",
    trackSlug: "advanced-configuration",
    description:
      "Create specialized sub-agents with custom tools, models, and instructions.",
    duration: "20 min",
    order: 2,
  },
  {
    id: "lesson-12",
    slug: "skills",
    title: "Skills",
    trackSlug: "advanced-configuration",
    description:
      "Encode repeatable team workflows as skills that Droid can invoke on demand.",
    duration: "20 min",
    order: 3,
  },
  {
    id: "lesson-13",
    slug: "hooks",
    title: "Hooks",
    trackSlug: "advanced-configuration",
    description:
      "Automate lifecycle events with deterministic shell hooks for formatting, logging, and compliance.",
    duration: "20 min",
    order: 4,
  },
  // Track 5 — Scaling Up
  {
    id: "lesson-14",
    slug: "large-features",
    title: "Implementing Large Features",
    trackSlug: "scaling-up",
    description:
      "Tackle 100+ file refactors with a multi-phase, plan-driven methodology.",
    duration: "25 min",
    order: 1,
  },
  {
    id: "lesson-15",
    slug: "missions",
    title: "Missions",
    trackSlug: "scaling-up",
    description:
      "Orchestrate multi-agent work with milestones, validation, and mission control.",
    duration: "25 min",
    order: 2,
  },
];

// ---------------------------------------------------------------------------
// Helper functions
// ---------------------------------------------------------------------------

/** Returns all tracks in canonical order. */
export function getAllTracks(): Track[] {
  return tracks;
}

/** Returns a single track by slug, or undefined if not found. */
export function getTrack(slug: string): Track | undefined {
  return tracks.find((t) => t.slug === slug);
}

/** Returns all lessons for a given track slug, sorted by order. */
export function getTrackLessons(trackSlug: string): Lesson[] {
  return lessons
    .filter((l) => l.trackSlug === trackSlug)
    .sort((a, b) => a.order - b.order);
}

/** Returns a single lesson by track and lesson slug, or undefined if not found. */
export function getLesson(
  trackSlug: string,
  lessonSlug: string,
): Lesson | undefined {
  return lessons.find(
    (l) => l.trackSlug === trackSlug && l.slug === lessonSlug,
  );
}

/** Returns all [trackSlug, lessonSlug] pairs for generateStaticParams. */
export function getAllLessonPaths(): Array<{
  track: string;
  lesson: string;
}> {
  return lessons.map((l) => ({
    track: l.trackSlug,
    lesson: l.slug,
  }));
}
