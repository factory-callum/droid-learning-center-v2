import type { Track, Lesson } from "@/types";

/**
 * All learning tracks in canonical order.
 * Tracks 1-2 are free (no auth required), Tracks 3-5 require authentication.
 */
export const tracks: Track[] = [
  {
    id: "track-1",
    slug: "first-session",
    title: "First Session",
    description:
      "Get up and running with Droid — install it, explore the interface, and run your first commands.",
    lessonCount: 6,
    requiresAuth: false,
    order: 1,
  },
  {
    id: "track-2",
    slug: "project-setup",
    title: "Project Setup",
    description:
      "Configure your projects for maximum AI-assisted productivity with AGENTS.md, model selection, and code review.",
    lessonCount: 5,
    requiresAuth: false,
    order: 2,
  },
  {
    id: "track-3",
    slug: "daily-workflow",
    title: "Daily Workflow",
    description:
      "Master prompting, context management, specification mode, and other daily patterns to become a power user.",
    lessonCount: 6,
    requiresAuth: true,
    order: 3,
  },
  {
    id: "track-4",
    slug: "customization",
    title: "Customization & Automation",
    description:
      "Extend Droid with custom droids, skills, hooks, headless mode, and MCP integrations.",
    lessonCount: 5,
    requiresAuth: true,
    order: 4,
  },
  {
    id: "track-5",
    slug: "scaling-up",
    title: "Scaling Up",
    description:
      "Tackle large-scale features and orchestrated multi-agent missions for enterprise projects.",
    lessonCount: 5,
    requiresAuth: true,
    order: 5,
  },
];

/**
 * All lessons across every track, in canonical order within each track.
 */
export const lessons: Lesson[] = [
  // Track 1 — First Session (6 lessons)
  {
    id: "lesson-1",
    slug: "installing-droid",
    title: "Installing Droid",
    trackSlug: "first-session",
    description:
      "Download and install Droid on your machine so you are ready to go.",
    duration: "4 min",
    order: 1,
  },
  {
    id: "lesson-2",
    slug: "login-and-ui-tour",
    title: "Login & UI Tour",
    trackSlug: "first-session",
    description:
      "Authenticate and take a guided tour of the Droid terminal interface.",
    duration: "4 min",
    order: 2,
  },
  {
    id: "lesson-3",
    slug: "your-first-command",
    title: "Your First Command",
    trackSlug: "first-session",
    description:
      "Run your first Droid command and see results in real time.",
    duration: "4 min",
    order: 3,
  },
  {
    id: "lesson-4",
    slug: "keyboard-shortcuts",
    title: "Keyboard Shortcuts",
    trackSlug: "first-session",
    description:
      "Learn the key bindings that make navigating Droid fast and fluid.",
    duration: "3 min",
    order: 4,
  },
  {
    id: "lesson-5",
    slug: "settings-and-preferences",
    title: "Settings & Preferences",
    trackSlug: "first-session",
    description:
      "Customise Droid defaults, themes, and editor integration preferences.",
    duration: "3 min",
    order: 5,
  },
  {
    id: "lesson-6",
    slug: "slash-commands",
    title: "Slash Commands",
    trackSlug: "first-session",
    description:
      "Discover the built-in slash commands for common tasks.",
    duration: "4 min",
    order: 6,
  },

  // Track 2 — Project Setup (5 lessons)
  {
    id: "lesson-7",
    slug: "agents-md",
    title: "AGENTS.md",
    trackSlug: "project-setup",
    description:
      "Write and maintain an AGENTS.md that gives Droid deep project understanding.",
    duration: "4 min",
    order: 1,
  },
  {
    id: "lesson-8",
    slug: "choosing-models",
    title: "Choosing Models",
    trackSlug: "project-setup",
    description:
      "Understand the model stack, match models to tasks, and optimise cost and quality.",
    duration: "4 min",
    order: 2,
  },
  {
    id: "lesson-9",
    slug: "reasoning-effort",
    title: "Reasoning Effort",
    trackSlug: "project-setup",
    description:
      "Control how much thinking Droid invests per request with reasoning effort levels.",
    duration: "3 min",
    order: 3,
  },
  {
    id: "lesson-10",
    slug: "ide-plugin",
    title: "IDE Plugin",
    trackSlug: "project-setup",
    description:
      "Install and configure the IDE plugin for inline Droid access in your editor.",
    duration: "4 min",
    order: 4,
  },
  {
    id: "lesson-11",
    slug: "code-review",
    title: "Code Review",
    trackSlug: "project-setup",
    description:
      "Use the /review command for automated code review with severity levels and CI integration.",
    duration: "4 min",
    order: 5,
  },

  // Track 3 — Daily Workflow (6 lessons)
  {
    id: "lesson-12",
    slug: "effective-prompting",
    title: "Effective Prompting",
    trackSlug: "daily-workflow",
    description:
      "Write prompts that give Droid the right context to produce accurate results.",
    duration: "4 min",
    order: 1,
  },
  {
    id: "lesson-13",
    slug: "context-management",
    title: "Context Management",
    trackSlug: "daily-workflow",
    description:
      "Learn how Droid manages context windows and how to keep sessions focused.",
    duration: "4 min",
    order: 2,
  },
  {
    id: "lesson-14",
    slug: "specification-mode",
    title: "Specification Mode",
    trackSlug: "daily-workflow",
    description:
      "Plan before you code — use specification mode for a deliberate, reviewable workflow.",
    duration: "4 min",
    order: 3,
  },
  {
    id: "lesson-15",
    slug: "auto-run",
    title: "Auto-Run",
    trackSlug: "daily-workflow",
    description:
      "Configure autonomy levels, understand risk classification, and use safety interlocks.",
    duration: "4 min",
    order: 4,
  },
  {
    id: "lesson-16",
    slug: "working-with-tests",
    title: "Working with Tests",
    trackSlug: "daily-workflow",
    description:
      "Let Droid write, run, and iterate on tests alongside your production code.",
    duration: "4 min",
    order: 5,
  },
  {
    id: "lesson-17",
    slug: "debugging-with-droid",
    title: "Debugging with Droid",
    trackSlug: "daily-workflow",
    description:
      "Use Droid to diagnose failures, trace stack traces, and fix bugs faster.",
    duration: "4 min",
    order: 6,
  },

  // Track 4 — Customization (5 lessons)
  {
    id: "lesson-18",
    slug: "custom-droids",
    title: "Custom Droids",
    trackSlug: "customization",
    description:
      "Create specialised sub-agents with custom tools, models, and instructions.",
    duration: "4 min",
    order: 1,
  },
  {
    id: "lesson-19",
    slug: "skills",
    title: "Skills",
    trackSlug: "customization",
    description:
      "Encode repeatable team workflows as skills that Droid can invoke on demand.",
    duration: "4 min",
    order: 2,
  },
  {
    id: "lesson-20",
    slug: "hooks",
    title: "Hooks",
    trackSlug: "customization",
    description:
      "Automate lifecycle events with deterministic shell hooks for formatting and compliance.",
    duration: "4 min",
    order: 3,
  },
  {
    id: "lesson-21",
    slug: "headless-droid",
    title: "Headless Droid",
    trackSlug: "customization",
    description:
      "Run Droid without a TUI for CI pipelines, scripts, and automated workflows.",
    duration: "4 min",
    order: 4,
  },
  {
    id: "lesson-22",
    slug: "mcp-basics",
    title: "MCP Basics",
    trackSlug: "customization",
    description:
      "Connect Droid to external tools and services via the Model Context Protocol.",
    duration: "4 min",
    order: 5,
  },

  // Track 5 — Scaling Up (5 lessons)
  {
    id: "lesson-23",
    slug: "agent-readiness",
    title: "Agent Readiness",
    trackSlug: "scaling-up",
    description:
      "Prepare your codebase so Droid can work autonomously on larger tasks.",
    duration: "4 min",
    order: 1,
  },
  {
    id: "lesson-24",
    slug: "large-features",
    title: "Large Features",
    trackSlug: "scaling-up",
    description:
      "Tackle 100+ file refactors with a multi-phase, plan-driven methodology.",
    duration: "4 min",
    order: 2,
  },
  {
    id: "lesson-25",
    slug: "multi-phase-implementation",
    title: "Multi-Phase Implementation",
    trackSlug: "scaling-up",
    description:
      "Break complex features into milestones and let Droid execute them step by step.",
    duration: "4 min",
    order: 3,
  },
  {
    id: "lesson-26",
    slug: "missions-overview",
    title: "Missions Overview",
    trackSlug: "scaling-up",
    description:
      "Understand how missions coordinate multiple agents across a shared goal.",
    duration: "4 min",
    order: 4,
  },
  {
    id: "lesson-27",
    slug: "mission-control",
    title: "Mission Control",
    trackSlug: "scaling-up",
    description:
      "Monitor, steer, and validate orchestrated multi-agent missions in real time.",
    duration: "4 min",
    order: 5,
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
