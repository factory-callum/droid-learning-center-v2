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

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    user: { name: "alice", email: "alice@example.com" },
    isAuthenticated: true,
    loading: false,
    login: vi.fn(),
    loginSSO: vi.fn(),
    logout: vi.fn(),
  }),
}));

import { LessonView } from "@/components/LessonView";

// ---------------------------------------------------------------------------
// Fixtures — using API-backed types (duration as number, separate nav items)
// ---------------------------------------------------------------------------

const track = {
  slug: "first-session",
  title: "First Session",
};

const lessonFixtures = [
  {
    slug: "installing-droid",
    title: "Installing Droid",
    duration: 4,
    order: 1,
  },
  {
    slug: "login-and-ui-tour",
    title: "Login & UI Tour",
    duration: 4,
    order: 2,
  },
  {
    slug: "your-first-command",
    title: "Your First Command",
    duration: 4,
    order: 3,
  },
];

const firstLessonSlug = "installing-droid";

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
        <LessonView track={track} lesson={lessonFixtures[0]} firstLessonSlug={firstLessonSlug} prevLesson={null} nextLesson={{ slug: "login-and-ui-tour", title: "Login & UI Tour" }}>
          <p>Content</p>
        </LessonView>,
      );

      const breadcrumb = screen.getByLabelText("Breadcrumb");
      expect(within(breadcrumb).getByText("Home")).toBeInTheDocument();
      expect(within(breadcrumb).getByText("Tracks")).toBeInTheDocument();
      expect(
        within(breadcrumb).getByText("First Session"),
      ).toBeInTheDocument();
      expect(
        within(breadcrumb).getByText("Installing Droid"),
      ).toBeInTheDocument();
    });

    it("Home breadcrumb links to /", () => {
      render(
        <LessonView track={track} lesson={lessonFixtures[0]} firstLessonSlug={firstLessonSlug} prevLesson={null} nextLesson={{ slug: "login-and-ui-tour", title: "Login & UI Tour" }}>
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
        <LessonView track={track} lesson={lessonFixtures[0]} firstLessonSlug={firstLessonSlug} prevLesson={null} nextLesson={{ slug: "login-and-ui-tour", title: "Login & UI Tour" }}>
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
        <LessonView track={track} lesson={lessonFixtures[1]} firstLessonSlug={firstLessonSlug} prevLesson={{ slug: "installing-droid", title: "Installing Droid" }} nextLesson={{ slug: "your-first-command", title: "Your First Command" }}>
          <p>Content</p>
        </LessonView>,
      );
      const breadcrumb = screen.getByLabelText("Breadcrumb");
      expect(within(breadcrumb).getByText("First Session")).toHaveAttribute(
        "href",
        "/tracks/first-session/installing-droid",
      );
    });

    it("current lesson name in breadcrumb is not a link", () => {
      render(
        <LessonView track={track} lesson={lessonFixtures[0]} firstLessonSlug={firstLessonSlug} prevLesson={null} nextLesson={{ slug: "login-and-ui-tour", title: "Login & UI Tour" }}>
          <p>Content</p>
        </LessonView>,
      );
      const breadcrumb = screen.getByLabelText("Breadcrumb");
      const currentItem = within(breadcrumb).getByText(
        "Installing Droid",
      );
      expect(currentItem.tagName.toLowerCase()).toBe("span");
      expect(currentItem).toHaveAttribute("aria-current", "page");
    });

    it("renders correct breadcrumbs for middle lesson", () => {
      render(
        <LessonView track={track} lesson={lessonFixtures[1]} firstLessonSlug={firstLessonSlug} prevLesson={{ slug: "installing-droid", title: "Installing Droid" }} nextLesson={{ slug: "your-first-command", title: "Your First Command" }}>
          <p>Content</p>
        </LessonView>,
      );
      const breadcrumb = screen.getByLabelText("Breadcrumb");
      expect(
        within(breadcrumb).getByText("Login & UI Tour"),
      ).toBeInTheDocument();
    });
  });

  // =========================================================================
  // Content area
  // =========================================================================

  describe("Content area", () => {
    it("renders the lesson title as h1", () => {
      render(
        <LessonView track={track} lesson={lessonFixtures[0]} firstLessonSlug={firstLessonSlug} prevLesson={null} nextLesson={{ slug: "login-and-ui-tour", title: "Login & UI Tour" }}>
          <p>Lesson body content</p>
        </LessonView>,
      );
      expect(
        screen.getByRole("heading", { level: 1, name: "Installing Droid" }),
      ).toBeInTheDocument();
    });

    it("renders children content", () => {
      render(
        <LessonView track={track} lesson={lessonFixtures[0]} firstLessonSlug={firstLessonSlug} prevLesson={null} nextLesson={{ slug: "login-and-ui-tour", title: "Login & UI Tour" }}>
          <p>This is the lesson body</p>
        </LessonView>,
      );
      expect(screen.getByText("This is the lesson body")).toBeInTheDocument();
    });

    it("renders lesson metadata (track, lesson number, duration)", () => {
      render(
        <LessonView track={track} lesson={lessonFixtures[0]} firstLessonSlug={firstLessonSlug} prevLesson={null} nextLesson={{ slug: "login-and-ui-tour", title: "Login & UI Tour" }}>
          <p>Content</p>
        </LessonView>,
      );
      // "First Session" appears in both breadcrumb and metadata. Use getAllByText.
      const allFS = screen.getAllByText(/First Session/);
      expect(allFS.length).toBeGreaterThanOrEqual(2); // breadcrumb + metadata
      // Metadata paragraph has the combined text
      expect(screen.getByText(/Lesson 1/)).toBeInTheDocument();
      expect(screen.getByText(/4 min/)).toBeInTheDocument();
    });
  });

  // =========================================================================
  // Completion toggle
  // =========================================================================

  describe("Completion toggle", () => {
    it("renders the completion toggle", () => {
      render(
        <LessonView track={track} lesson={lessonFixtures[0]} firstLessonSlug={firstLessonSlug} prevLesson={null} nextLesson={{ slug: "login-and-ui-tour", title: "Login & UI Tour" }}>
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
        <LessonView track={track} lesson={lessonFixtures[0]} firstLessonSlug={firstLessonSlug} prevLesson={null} nextLesson={{ slug: "login-and-ui-tour", title: "Login & UI Tour" }}>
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
        <LessonView track={track} lesson={lessonFixtures[0]} firstLessonSlug={firstLessonSlug} prevLesson={null} nextLesson={{ slug: "login-and-ui-tour", title: "Login & UI Tour" }}>
          <p>Content</p>
        </LessonView>,
      );
      const nextElements = screen.getAllByText("Next");
      const nextLink = nextElements.find((el) => el.closest("a"));
      expect(nextLink?.closest("a")).toHaveAttribute(
        "href",
        "/tracks/first-session/login-and-ui-tour",
      );
    });

    it("middle lesson has both Prev and Next as links", () => {
      render(
        <LessonView track={track} lesson={lessonFixtures[1]} firstLessonSlug={firstLessonSlug} prevLesson={{ slug: "installing-droid", title: "Installing Droid" }} nextLesson={{ slug: "your-first-command", title: "Your First Command" }}>
          <p>Content</p>
        </LessonView>,
      );
      const prevElements = screen.getAllByText("Prev");
      const prevLink = prevElements.find((el) => el.closest("a"));
      expect(prevLink?.closest("a")).toHaveAttribute(
        "href",
        "/tracks/first-session/installing-droid",
      );

      const nextElements = screen.getAllByText("Next");
      const nextLink = nextElements.find((el) => el.closest("a"));
      expect(nextLink?.closest("a")).toHaveAttribute(
        "href",
        "/tracks/first-session/your-first-command",
      );
    });

    it("last lesson has working Prev link", () => {
      render(
        <LessonView track={track} lesson={lessonFixtures[2]} firstLessonSlug={firstLessonSlug} prevLesson={{ slug: "login-and-ui-tour", title: "Login & UI Tour" }} nextLesson={null}>
          <p>Content</p>
        </LessonView>,
      );
      const prevElements = screen.getAllByText("Prev");
      const prevLink = prevElements.find((el) => el.closest("a"));
      expect(prevLink?.closest("a")).toHaveAttribute(
        "href",
        "/tracks/first-session/login-and-ui-tour",
      );
    });

    it("last lesson has disabled Next", () => {
      render(
        <LessonView track={track} lesson={lessonFixtures[2]} firstLessonSlug={firstLessonSlug} prevLesson={{ slug: "login-and-ui-tour", title: "Login & UI Tour" }} nextLesson={null}>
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
