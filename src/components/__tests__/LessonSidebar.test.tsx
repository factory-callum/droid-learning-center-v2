/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockPathname = vi.fn<() => string>().mockReturnValue("/tracks/first-session/installing-droid");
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
    mockPathname.mockReturnValue("/tracks/first-session/installing-droid");
    window.localStorage.removeItem("dlc-progress");
  });

  // =========================================================================
  // Track rendering
  // =========================================================================

  it("renders all 5 track sections", () => {
    render(<LessonSidebar />);
    expect(screen.getByText("First Session")).toBeInTheDocument();
    expect(screen.getByText("Project Setup")).toBeInTheDocument();
    expect(screen.getByText("Daily Workflow")).toBeInTheDocument();
    expect(screen.getByText("Customization & Automation")).toBeInTheDocument();
    expect(screen.getByText("Scaling Up")).toBeInTheDocument();
  });

  it("renders lessons under each track", () => {
    render(<LessonSidebar />);
    expect(screen.getByText("Installing Droid")).toBeInTheDocument();
    expect(screen.getByText("Login & UI Tour")).toBeInTheDocument();
    expect(screen.getByText("Your First Command")).toBeInTheDocument();
  });

  // =========================================================================
  // Current lesson highlighting
  // =========================================================================

  it("highlights the current lesson with accent color", () => {
    render(<LessonSidebar />);
    const currentLink = screen.getByText("Installing Droid").closest("a");
    expect(currentLink?.className).toContain("text-accent-100");
  });

  it("sets aria-current=page on the current lesson link", () => {
    render(<LessonSidebar />);
    const currentLink = screen.getByText("Installing Droid").closest("a");
    expect(currentLink).toHaveAttribute("aria-current", "page");
  });

  it("does NOT set aria-current on non-current lessons", () => {
    render(<LessonSidebar />);
    const otherLink = screen.getByText("Login & UI Tour").closest("a");
    expect(otherLink).not.toHaveAttribute("aria-current");
  });

  // =========================================================================
  // Progress indicators — checkmarks & numbered circles
  // =========================================================================

  it("shows numbered circles for incomplete lessons", () => {
    render(<LessonSidebar />);
    // Lesson 2 "Login & UI Tour" should show number 2
    const lessonLabels = screen.getAllByLabelText(/^Lesson \d+$/);
    expect(lessonLabels.length).toBeGreaterThan(0);
    // Find one of the elements labeled "Lesson 2" (multiple tracks have a lesson 2)
    const lesson2All = screen.getAllByLabelText("Lesson 2");
    expect(lesson2All.length).toBeGreaterThan(0);
    expect(lesson2All[0]).toHaveTextContent("2");
  });

  it("shows checkmarks for completed lessons", () => {
    markLessonComplete("first-session", "installing-droid");
    render(<LessonSidebar />);
    const completedIndicator = screen.getByLabelText("Completed");
    expect(completedIndicator).toBeInTheDocument();
    // It should be an SVG (checkmark)
    expect(completedIndicator.tagName.toLowerCase()).toBe("svg");
  });

  // =========================================================================
  // Track progress counts
  // =========================================================================

  it("shows 0/6 for empty 6-lesson tracks", () => {
    render(<LessonSidebar />);
    // Tracks 1 and 3 both have 6 lessons
    const zeroOfSix = screen.getAllByText("0/6");
    expect(zeroOfSix.length).toBe(2); // Tracks 1, 3
  });

  it("shows 1/6 after completing one lesson", () => {
    markLessonComplete("first-session", "installing-droid");
    render(<LessonSidebar />);
    // First Session should now show "1/6"
    const oneOfSix = screen.getAllByText("1/6");
    expect(oneOfSix.length).toBeGreaterThan(0);
    // And there should be fewer "0/6" (only 1 now: Track 3)
    const zeroOfSix = screen.getAllByText("0/6");
    expect(zeroOfSix.length).toBe(1);
  });

  it("shows 0/5 for 5-lesson tracks", () => {
    render(<LessonSidebar />);
    // Tracks 2, 4, 5 all have 5 lessons
    const zeroOfFive = screen.getAllByText("0/5");
    expect(zeroOfFive.length).toBe(3);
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
    const firstSessionToggle = screen.getByText("First Session").closest("button");
    expect(firstSessionToggle).toHaveAttribute("aria-expanded", "true");

    await user.click(firstSessionToggle!);
    expect(firstSessionToggle).toHaveAttribute("aria-expanded", "false");
    // Lessons should no longer be visible
    expect(screen.queryByText("Installing Droid")).not.toBeInTheDocument();
  });

  it("re-expands a track when its header is clicked again", async () => {
    const user = userEvent.setup();
    render(<LessonSidebar />);
    const toggle = screen.getByText("First Session").closest("button");

    // Collapse
    await user.click(toggle!);
    expect(screen.queryByText("Installing Droid")).not.toBeInTheDocument();

    // Expand
    await user.click(toggle!);
    expect(screen.getByText("Installing Droid")).toBeInTheDocument();
  });

  // =========================================================================
  // Lesson links navigate correctly
  // =========================================================================

  it("has correct href for lesson links", () => {
    render(<LessonSidebar />);
    const link = screen.getByText("Installing Droid").closest("a");
    expect(link).toHaveAttribute(
      "href",
      "/tracks/first-session/installing-droid",
    );
  });

  it("has correct href for lessons in other tracks", () => {
    render(<LessonSidebar />);
    const link = screen.getByText("AGENTS.md").closest("a");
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
