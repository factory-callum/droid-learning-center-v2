/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

vi.mock("next/link", () => ({
  __esModule: true,
  default: ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { LessonView } from "@/components/LessonView";
import type { Track, Lesson } from "@/types";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const track: Track = {
  id: "track-1",
  slug: "getting-started",
  title: "Getting Started",
  description: "Learn the fundamentals.",
  lessonCount: 3,
  requiresAuth: false,
  order: 1,
};

const lessons: Lesson[] = [
  {
    id: "lesson-1",
    slug: "what-is-factory",
    title: "What is Factory & Droid?",
    trackSlug: "getting-started",
    description: "Overview",
    duration: "15 min",
    order: 1,
  },
  {
    id: "lesson-2",
    slug: "your-first-session",
    title: "Your First Session",
    trackSlug: "getting-started",
    description: "TUI navigation",
    duration: "20 min",
    order: 2,
  },
  {
    id: "lesson-3",
    slug: "how-to-talk-to-a-droid",
    title: "How to Talk to a Droid",
    trackSlug: "getting-started",
    description: "Prompting",
    duration: "20 min",
    order: 3,
  },
];

describe("LessonView", () => {
  beforeEach(() => {
    window.localStorage.removeItem("dlc-progress");
  });

  // =========================================================================
  // Breadcrumbs
  // =========================================================================

  describe("Breadcrumbs", () => {
    it("renders Home > Tracks > Track > Lesson breadcrumb hierarchy", () => {
      render(
        <LessonView track={track} lesson={lessons[0]} trackLessons={lessons}>
          <p>Content</p>
        </LessonView>,
      );

      const breadcrumb = screen.getByLabelText("Breadcrumb");
      expect(within(breadcrumb).getByText("Home")).toBeInTheDocument();
      expect(within(breadcrumb).getByText("Tracks")).toBeInTheDocument();
      expect(
        within(breadcrumb).getByText("Getting Started"),
      ).toBeInTheDocument();
      expect(
        within(breadcrumb).getByText("What is Factory & Droid?"),
      ).toBeInTheDocument();
    });

    it("Home breadcrumb links to /", () => {
      render(
        <LessonView track={track} lesson={lessons[0]} trackLessons={lessons}>
          <p>Content</p>
        </LessonView>,
      );
      const breadcrumb = screen.getByLabelText("Breadcrumb");
      expect(within(breadcrumb).getByText("Home")).toHaveAttribute(
        "href",
        "/",
      );
    });

    it("Tracks breadcrumb links to /tracks", () => {
      render(
        <LessonView track={track} lesson={lessons[0]} trackLessons={lessons}>
          <p>Content</p>
        </LessonView>,
      );
      const breadcrumb = screen.getByLabelText("Breadcrumb");
      expect(within(breadcrumb).getByText("Tracks")).toHaveAttribute(
        "href",
        "/tracks",
      );
    });

    it("Track name breadcrumb links to the track's first lesson", () => {
      render(
        <LessonView track={track} lesson={lessons[1]} trackLessons={lessons}>
          <p>Content</p>
        </LessonView>,
      );
      const breadcrumb = screen.getByLabelText("Breadcrumb");
      expect(within(breadcrumb).getByText("Getting Started")).toHaveAttribute(
        "href",
        "/tracks/getting-started/what-is-factory",
      );
    });

    it("current lesson name in breadcrumb is not a link", () => {
      render(
        <LessonView track={track} lesson={lessons[0]} trackLessons={lessons}>
          <p>Content</p>
        </LessonView>,
      );
      const breadcrumb = screen.getByLabelText("Breadcrumb");
      const currentItem = within(breadcrumb).getByText(
        "What is Factory & Droid?",
      );
      expect(currentItem.tagName.toLowerCase()).toBe("span");
      expect(currentItem).toHaveAttribute("aria-current", "page");
    });

    it("renders correct breadcrumbs for middle lesson", () => {
      render(
        <LessonView track={track} lesson={lessons[1]} trackLessons={lessons}>
          <p>Content</p>
        </LessonView>,
      );
      const breadcrumb = screen.getByLabelText("Breadcrumb");
      expect(
        within(breadcrumb).getByText("Your First Session"),
      ).toBeInTheDocument();
    });
  });

  // =========================================================================
  // Content area
  // =========================================================================

  describe("Content area", () => {
    it("renders the lesson title as h1", () => {
      render(
        <LessonView track={track} lesson={lessons[0]} trackLessons={lessons}>
          <p>Lesson body content</p>
        </LessonView>,
      );
      expect(
        screen.getByRole("heading", { level: 1, name: "What is Factory & Droid?" }),
      ).toBeInTheDocument();
    });

    it("renders children content", () => {
      render(
        <LessonView track={track} lesson={lessons[0]} trackLessons={lessons}>
          <p>This is the lesson body</p>
        </LessonView>,
      );
      expect(screen.getByText("This is the lesson body")).toBeInTheDocument();
    });

    it("renders lesson metadata (track, lesson number, duration)", () => {
      render(
        <LessonView track={track} lesson={lessons[0]} trackLessons={lessons}>
          <p>Content</p>
        </LessonView>,
      );
      // "Getting Started" appears in both breadcrumb and metadata. Use getAllByText.
      const allGS = screen.getAllByText(/Getting Started/);
      expect(allGS.length).toBeGreaterThanOrEqual(2); // breadcrumb + metadata
      // Metadata paragraph has the combined text
      expect(screen.getByText(/Lesson 1/)).toBeInTheDocument();
      expect(screen.getByText(/15 min/)).toBeInTheDocument();
    });
  });

  // =========================================================================
  // Completion toggle
  // =========================================================================

  describe("Completion toggle", () => {
    it("renders the completion toggle", () => {
      render(
        <LessonView track={track} lesson={lessons[0]} trackLessons={lessons}>
          <p>Content</p>
        </LessonView>,
      );
      expect(
        screen.getByRole("button", { name: /mark as complete/i }),
      ).toBeInTheDocument();
    });
  });

  // =========================================================================
  // Prev/Next navigation
  // =========================================================================

  describe("Prev/Next navigation", () => {
    it("first lesson has disabled Prev", () => {
      render(
        <LessonView track={track} lesson={lessons[0]} trackLessons={lessons}>
          <p>Content</p>
        </LessonView>,
      );
      // There should be a Prev element but NOT as a link
      const prevElements = screen.getAllByText("Prev");
      const prevLink = prevElements.find((el) => el.closest("a"));
      const prevSpan = prevElements.find(
        (el) => el.closest("span[aria-disabled]"),
      );
      expect(prevLink).toBeUndefined();
      expect(prevSpan).toBeDefined();
    });

    it("first lesson has working Next link", () => {
      render(
        <LessonView track={track} lesson={lessons[0]} trackLessons={lessons}>
          <p>Content</p>
        </LessonView>,
      );
      const nextElements = screen.getAllByText("Next");
      const nextLink = nextElements.find((el) => el.closest("a"));
      expect(nextLink?.closest("a")).toHaveAttribute(
        "href",
        "/tracks/getting-started/your-first-session",
      );
    });

    it("middle lesson has both Prev and Next as links", () => {
      render(
        <LessonView track={track} lesson={lessons[1]} trackLessons={lessons}>
          <p>Content</p>
        </LessonView>,
      );
      const prevElements = screen.getAllByText("Prev");
      const prevLink = prevElements.find((el) => el.closest("a"));
      expect(prevLink?.closest("a")).toHaveAttribute(
        "href",
        "/tracks/getting-started/what-is-factory",
      );

      const nextElements = screen.getAllByText("Next");
      const nextLink = nextElements.find((el) => el.closest("a"));
      expect(nextLink?.closest("a")).toHaveAttribute(
        "href",
        "/tracks/getting-started/how-to-talk-to-a-droid",
      );
    });

    it("last lesson has working Prev link", () => {
      render(
        <LessonView track={track} lesson={lessons[2]} trackLessons={lessons}>
          <p>Content</p>
        </LessonView>,
      );
      const prevElements = screen.getAllByText("Prev");
      const prevLink = prevElements.find((el) => el.closest("a"));
      expect(prevLink?.closest("a")).toHaveAttribute(
        "href",
        "/tracks/getting-started/your-first-session",
      );
    });

    it("last lesson has disabled Next", () => {
      render(
        <LessonView track={track} lesson={lessons[2]} trackLessons={lessons}>
          <p>Content</p>
        </LessonView>,
      );
      const nextElements = screen.getAllByText("Next");
      const nextLink = nextElements.find((el) => el.closest("a"));
      const nextSpan = nextElements.find(
        (el) => el.closest("span[aria-disabled]"),
      );
      expect(nextLink).toBeUndefined();
      expect(nextSpan).toBeDefined();
    });
  });
});
