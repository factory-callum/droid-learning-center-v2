/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockPathname = vi.fn<() => string>().mockReturnValue("/tracks/getting-started/what-is-factory");
vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname(),
}));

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

import { LessonSidebar } from "@/components/LessonSidebar";
import { markLessonComplete } from "@/lib/progress";

describe("LessonSidebar", () => {
  beforeEach(() => {
    mockPathname.mockReturnValue("/tracks/getting-started/what-is-factory");
    window.localStorage.removeItem("dlc-progress");
  });

  // =========================================================================
  // Track rendering
  // =========================================================================

  it("renders all 5 track sections", () => {
    render(<LessonSidebar />);
    expect(screen.getByText("Getting Started")).toBeInTheDocument();
    expect(screen.getByText("Project Setup")).toBeInTheDocument();
    expect(screen.getByText("Workflow Optimization")).toBeInTheDocument();
    expect(screen.getByText("Advanced Configuration")).toBeInTheDocument();
    expect(screen.getByText("Scaling Up")).toBeInTheDocument();
  });

  it("renders lessons under each track", () => {
    render(<LessonSidebar />);
    expect(screen.getByText("What is Factory & Droid?")).toBeInTheDocument();
    expect(screen.getByText("Your First Session")).toBeInTheDocument();
    expect(screen.getByText("How to Talk to a Droid")).toBeInTheDocument();
  });

  // =========================================================================
  // Current lesson highlighting
  // =========================================================================

  it("highlights the current lesson with accent color", () => {
    render(<LessonSidebar />);
    const currentLink = screen.getByText("What is Factory & Droid?").closest("a");
    expect(currentLink?.className).toContain("text-accent-100");
  });

  it("sets aria-current=page on the current lesson link", () => {
    render(<LessonSidebar />);
    const currentLink = screen.getByText("What is Factory & Droid?").closest("a");
    expect(currentLink).toHaveAttribute("aria-current", "page");
  });

  it("does NOT set aria-current on non-current lessons", () => {
    render(<LessonSidebar />);
    const otherLink = screen.getByText("Your First Session").closest("a");
    expect(otherLink).not.toHaveAttribute("aria-current");
  });

  // =========================================================================
  // Progress indicators — checkmarks & numbered circles
  // =========================================================================

  it("shows numbered circles for incomplete lessons", () => {
    render(<LessonSidebar />);
    // Lesson 2 "Your First Session" should show number 2
    const lessonLabels = screen.getAllByLabelText(/^Lesson \d+$/);
    expect(lessonLabels.length).toBeGreaterThan(0);
    // Find one of the elements labeled "Lesson 2" (multiple tracks have a lesson 2)
    const lesson2All = screen.getAllByLabelText("Lesson 2");
    expect(lesson2All.length).toBeGreaterThan(0);
    expect(lesson2All[0]).toHaveTextContent("2");
  });

  it("shows checkmarks for completed lessons", () => {
    markLessonComplete("getting-started", "what-is-factory");
    render(<LessonSidebar />);
    const completedIndicator = screen.getByLabelText("Completed");
    expect(completedIndicator).toBeInTheDocument();
    // It should be an SVG (checkmark)
    expect(completedIndicator.tagName.toLowerCase()).toBe("svg");
  });

  // =========================================================================
  // Track progress counts
  // =========================================================================

  it("shows 0/3 for empty 3-lesson tracks", () => {
    render(<LessonSidebar />);
    // Tracks 1, 2, 3 all have 3 lessons so there are multiple "0/3"
    const zeroOfThree = screen.getAllByText("0/3");
    expect(zeroOfThree.length).toBe(3); // Tracks 1, 2, 3
  });

  it("shows 1/3 after completing one lesson", () => {
    markLessonComplete("getting-started", "what-is-factory");
    render(<LessonSidebar />);
    // Getting Started should now show "1/3"
    const oneOfThree = screen.getAllByText("1/3");
    expect(oneOfThree.length).toBeGreaterThan(0);
    // And there should be fewer "0/3" (only 2 now: Tracks 2, 3)
    const zeroOfThree = screen.getAllByText("0/3");
    expect(zeroOfThree.length).toBe(2);
  });

  it("shows 0/4 for the advanced-configuration track", () => {
    render(<LessonSidebar />);
    const zeroOfFour = screen.getAllByText("0/4");
    expect(zeroOfFour.length).toBe(1);
  });

  it("shows 0/2 for the scaling-up track", () => {
    render(<LessonSidebar />);
    const zeroOfTwo = screen.getAllByText("0/2");
    expect(zeroOfTwo.length).toBe(1);
  });

  // =========================================================================
  // Track expand/collapse
  // =========================================================================

  it("starts with all tracks expanded", () => {
    render(<LessonSidebar />);
    // All 5 track toggle buttons should have aria-expanded=true
    const toggleButtons = screen
      .getAllByRole("button")
      .filter((btn) => btn.hasAttribute("aria-expanded"));
    expect(toggleButtons.length).toBe(5);
    toggleButtons.forEach((btn) => {
      expect(btn).toHaveAttribute("aria-expanded", "true");
    });
  });

  it("collapses a track when its header is clicked", async () => {
    const user = userEvent.setup();
    render(<LessonSidebar />);
    const gettingStartedToggle = screen.getByText("Getting Started").closest("button");
    expect(gettingStartedToggle).toHaveAttribute("aria-expanded", "true");

    await user.click(gettingStartedToggle!);
    expect(gettingStartedToggle).toHaveAttribute("aria-expanded", "false");
    // Lessons should no longer be visible
    expect(screen.queryByText("What is Factory & Droid?")).not.toBeInTheDocument();
  });

  it("re-expands a track when its header is clicked again", async () => {
    const user = userEvent.setup();
    render(<LessonSidebar />);
    const toggle = screen.getByText("Getting Started").closest("button");

    // Collapse
    await user.click(toggle!);
    expect(screen.queryByText("What is Factory & Droid?")).not.toBeInTheDocument();

    // Expand
    await user.click(toggle!);
    expect(screen.getByText("What is Factory & Droid?")).toBeInTheDocument();
  });

  // =========================================================================
  // Lesson links navigate correctly
  // =========================================================================

  it("has correct href for lesson links", () => {
    render(<LessonSidebar />);
    const link = screen.getByText("What is Factory & Droid?").closest("a");
    expect(link).toHaveAttribute(
      "href",
      "/tracks/getting-started/what-is-factory",
    );
  });

  it("has correct href for lessons in other tracks", () => {
    render(<LessonSidebar />);
    const link = screen.getByText("AGENTS.md: Your Project Briefing").closest("a");
    expect(link).toHaveAttribute("href", "/tracks/project-setup/agents-md");
  });

  // =========================================================================
  // Mobile overlay
  // =========================================================================

  it("renders mobile hamburger trigger button", () => {
    render(<LessonSidebar />);
    expect(screen.getByLabelText("Open lesson sidebar")).toBeInTheDocument();
  });

  it("opens mobile overlay on hamburger click", async () => {
    const user = userEvent.setup();
    render(<LessonSidebar />);
    await user.click(screen.getByLabelText("Open lesson sidebar"));
    // There should be a backdrop
    expect(screen.getByTestId("sidebar-backdrop")).toBeInTheDocument();
  });

  it("closes mobile overlay via close button", async () => {
    const user = userEvent.setup();
    render(<LessonSidebar />);
    await user.click(screen.getByLabelText("Open lesson sidebar"));
    expect(screen.getByTestId("sidebar-backdrop")).toBeInTheDocument();

    // Multiple close buttons may exist (desktop + mobile), click the first one
    const closeButtons = screen.getAllByLabelText("Close sidebar");
    await user.click(closeButtons[0]);
    expect(screen.queryByTestId("sidebar-backdrop")).not.toBeInTheDocument();
  });

  it("closes mobile overlay on backdrop click (outside tap)", async () => {
    const user = userEvent.setup();
    render(<LessonSidebar />);
    await user.click(screen.getByLabelText("Open lesson sidebar"));
    const backdrop = screen.getByTestId("sidebar-backdrop");
    expect(backdrop).toBeInTheDocument();

    await user.click(backdrop);
    expect(screen.queryByTestId("sidebar-backdrop")).not.toBeInTheDocument();
  });

  it("closes mobile overlay on Escape key", async () => {
    const user = userEvent.setup();
    render(<LessonSidebar />);
    await user.click(screen.getByLabelText("Open lesson sidebar"));
    expect(screen.getByTestId("sidebar-backdrop")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByTestId("sidebar-backdrop")).not.toBeInTheDocument();
  });
});
