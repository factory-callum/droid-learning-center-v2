/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CompletionToggle } from "@/components/CompletionToggle";
import {
  isLessonComplete,
  setTrackLessonsFromSidebarData,
  _testReset,
  _testMarkComplete,
} from "@/lib/progress";

/**
 * Track lessons fixture for test setup.
 */
const sidebarTracks = [
  {
    slug: "first-session",
    lessons: [
      { slug: "installing-droid" },
      { slug: "login-and-ui-tour" },
      { slug: "your-first-command" },
      { slug: "keyboard-shortcuts" },
      { slug: "settings-and-preferences" },
      { slug: "slash-commands" },
    ],
  },
];

/**
 * Mock fetch to simulate API responses for CompletionToggle.
 * The toggle calls markLessonComplete/Incomplete which make API calls.
 */
function mockFetchForProgress() {
  const progressState: Record<string, string[]> = {};

  globalThis.fetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const method = init?.method ?? "GET";

    if (url === "/api/progress" && method === "POST") {
      const body = JSON.parse(init?.body as string ?? "{}");
      const trackSlug = body.trackSlug as string;
      const lessonSlug = body.lessonSlug as string;
      if (!progressState[trackSlug]) progressState[trackSlug] = [];
      if (!progressState[trackSlug].includes(lessonSlug)) {
        progressState[trackSlug].push(lessonSlug);
      }
      const progress: Record<string, Array<{ lessonId: number; slug: string; title: string; completedAt: string }>> = {};
      for (const [ts, slugs] of Object.entries(progressState)) {
        progress[ts] = slugs.map((s, i) => ({
          lessonId: i + 1,
          slug: s,
          title: s,
          completedAt: new Date().toISOString(),
        }));
      }
      return new Response(JSON.stringify({ progress }), { status: 200 });
    }

    if (url.startsWith("/api/lessons/") && method === "GET") {
      return new Response(JSON.stringify({ lesson: { id: 1 } }), { status: 200 });
    }

    if (url.startsWith("/api/progress/") && method === "DELETE") {
      // Find and remove the lesson
      for (const [ts, slugs] of Object.entries(progressState)) {
        progressState[ts] = slugs.filter((s) => s !== "installing-droid");
      }
      const progress: Record<string, Array<{ lessonId: number; slug: string; title: string; completedAt: string }>> = {};
      for (const [ts, slugs] of Object.entries(progressState)) {
        progress[ts] = slugs.map((s, i) => ({
          lessonId: i + 1,
          slug: s,
          title: s,
          completedAt: new Date().toISOString(),
        }));
      }
      return new Response(JSON.stringify({ progress }), { status: 200 });
    }

    return new Response("{}", { status: 404 });
  }) as typeof fetch;
}

describe("CompletionToggle", () => {
  beforeEach(() => {
    _testReset();
    setTrackLessonsFromSidebarData(sidebarTracks);
    mockFetchForProgress();
  });

  it("renders 'Mark as Complete' button for an incomplete lesson", () => {
    render(
      <CompletionToggle
        trackSlug="first-session"
        lessonSlug="installing-droid"
      />,
    );

    expect(screen.getByRole("button")).toHaveTextContent("Mark as Complete");
  });

  it("renders 'Completed ✓' button for a completed lesson", () => {
    _testMarkComplete("first-session", "installing-droid");

    render(
      <CompletionToggle
        trackSlug="first-session"
        lessonSlug="installing-droid"
      />,
    );

    expect(screen.getByRole("button")).toHaveTextContent("Completed ✓");
  });

  it("has aria-pressed=false for incomplete lesson", () => {
    render(
      <CompletionToggle
        trackSlug="first-session"
        lessonSlug="installing-droid"
      />,
    );

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "false");
  });

  it("has aria-pressed=true for completed lesson", () => {
    _testMarkComplete("first-session", "installing-droid");

    render(
      <CompletionToggle
        trackSlug="first-session"
        lessonSlug="installing-droid"
      />,
    );

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("marks lesson complete on click and updates visual state", async () => {
    const user = userEvent.setup();
    render(
      <CompletionToggle
        trackSlug="first-session"
        lessonSlug="installing-droid"
      />,
    );

    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("Mark as Complete");
    expect(button).toHaveAttribute("aria-pressed", "false");

    await user.click(button);

    // Wait for optimistic update + API response to settle
    await vi.waitFor(() => {
      expect(button).toHaveTextContent("Completed ✓");
    });
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(isLessonComplete("first-session", "installing-droid")).toBe(true);
  });

  it("marks lesson incomplete on click when already completed", async () => {
    _testMarkComplete("first-session", "installing-droid");

    const user = userEvent.setup();
    render(
      <CompletionToggle
        trackSlug="first-session"
        lessonSlug="installing-droid"
      />,
    );

    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("Completed ✓");

    await user.click(button);

    await vi.waitFor(() => {
      expect(button).toHaveTextContent("Mark as Complete");
    });
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(isLessonComplete("first-session", "installing-droid")).toBe(false);
  });

  it("calls API when toggling", async () => {
    const user = userEvent.setup();
    render(
      <CompletionToggle
        trackSlug="first-session"
        lessonSlug="installing-droid"
      />,
    );

    await user.click(screen.getByRole("button"));

    // Wait for the API call to complete
    await vi.waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });

    // Verify the POST to /api/progress was made
    const calls = (fetch as ReturnType<typeof vi.fn>).mock.calls as Array<
      [string | URL | Request, RequestInit?]
    >;
    const postCall = calls.find((c) => {
      const url =
        typeof c[0] === "string"
          ? c[0]
          : c[0] instanceof URL
            ? c[0].href
            : (c[0] as Request).url;
      return url === "/api/progress" && c[1]?.method === "POST";
    });
    expect(postCall).toBeDefined();
  });

  it("can toggle complete then incomplete in sequence", async () => {
    const user = userEvent.setup();
    render(
      <CompletionToggle
        trackSlug="first-session"
        lessonSlug="installing-droid"
      />,
    );

    const button = screen.getByRole("button");

    // Complete
    await user.click(button);
    await vi.waitFor(() => {
      expect(button).toHaveTextContent("Completed ✓");
    });
    expect(isLessonComplete("first-session", "installing-droid")).toBe(true);

    // Incomplete
    await user.click(button);
    await vi.waitFor(() => {
      expect(button).toHaveTextContent("Mark as Complete");
    });
    expect(isLessonComplete("first-session", "installing-droid")).toBe(false);
  });

  it("renders a checkmark SVG when completed", () => {
    _testMarkComplete("first-session", "installing-droid");

    const { container } = render(
      <CompletionToggle
        trackSlug="first-session"
        lessonSlug="installing-droid"
      />,
    );

    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it("does not render SVG when incomplete", () => {
    const { container } = render(
      <CompletionToggle
        trackSlug="first-session"
        lessonSlug="installing-droid"
      />,
    );

    const svg = container.querySelector("svg");
    expect(svg).not.toBeInTheDocument();
  });

  it("renders as a button element of type='button'", () => {
    render(
      <CompletionToggle
        trackSlug="first-session"
        lessonSlug="installing-droid"
      />,
    );

    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("type", "button");
  });
});
