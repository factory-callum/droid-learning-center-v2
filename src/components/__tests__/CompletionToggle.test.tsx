/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CompletionToggle } from "@/components/CompletionToggle";
import {
  markLessonComplete,
  isLessonComplete,
} from "@/lib/progress";

describe("CompletionToggle", () => {
  beforeEach(() => {
    window.localStorage.removeItem("dlc-progress");
  });

  it("renders 'Mark as Complete' button for an incomplete lesson", () => {
    render(
      <CompletionToggle
        trackSlug="getting-started"
        lessonSlug="what-is-factory"
      />,
    );

    expect(screen.getByRole("button")).toHaveTextContent("Mark as Complete");
  });

  it("renders 'Completed ✓' button for a completed lesson", () => {
    markLessonComplete("getting-started", "what-is-factory");

    render(
      <CompletionToggle
        trackSlug="getting-started"
        lessonSlug="what-is-factory"
      />,
    );

    expect(screen.getByRole("button")).toHaveTextContent("Completed ✓");
  });

  it("has aria-pressed=false for incomplete lesson", () => {
    render(
      <CompletionToggle
        trackSlug="getting-started"
        lessonSlug="what-is-factory"
      />,
    );

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "false");
  });

  it("has aria-pressed=true for completed lesson", () => {
    markLessonComplete("getting-started", "what-is-factory");

    render(
      <CompletionToggle
        trackSlug="getting-started"
        lessonSlug="what-is-factory"
      />,
    );

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("marks lesson complete on click and updates visual state", async () => {
    const user = userEvent.setup();
    render(
      <CompletionToggle
        trackSlug="getting-started"
        lessonSlug="what-is-factory"
      />,
    );

    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("Mark as Complete");
    expect(button).toHaveAttribute("aria-pressed", "false");

    await user.click(button);

    expect(button).toHaveTextContent("Completed ✓");
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(isLessonComplete("getting-started", "what-is-factory")).toBe(true);
  });

  it("marks lesson incomplete on click when already completed", async () => {
    markLessonComplete("getting-started", "what-is-factory");

    const user = userEvent.setup();
    render(
      <CompletionToggle
        trackSlug="getting-started"
        lessonSlug="what-is-factory"
      />,
    );

    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("Completed ✓");

    await user.click(button);

    expect(button).toHaveTextContent("Mark as Complete");
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(isLessonComplete("getting-started", "what-is-factory")).toBe(false);
  });

  it("updates localStorage when toggling", async () => {
    const user = userEvent.setup();
    render(
      <CompletionToggle
        trackSlug="getting-started"
        lessonSlug="what-is-factory"
      />,
    );

    await user.click(screen.getByRole("button"));

    const stored = JSON.parse(
      window.localStorage.getItem("dlc-progress") ?? "{}",
    );
    expect(stored["getting-started"]).toContain("what-is-factory");
  });

  it("can toggle complete then incomplete in sequence", async () => {
    const user = userEvent.setup();
    render(
      <CompletionToggle
        trackSlug="getting-started"
        lessonSlug="what-is-factory"
      />,
    );

    const button = screen.getByRole("button");

    // Complete
    await user.click(button);
    expect(button).toHaveTextContent("Completed ✓");
    expect(isLessonComplete("getting-started", "what-is-factory")).toBe(true);

    // Incomplete
    await user.click(button);
    expect(button).toHaveTextContent("Mark as Complete");
    expect(isLessonComplete("getting-started", "what-is-factory")).toBe(false);
  });

  it("renders a checkmark SVG when completed", () => {
    markLessonComplete("getting-started", "what-is-factory");

    const { container } = render(
      <CompletionToggle
        trackSlug="getting-started"
        lessonSlug="what-is-factory"
      />,
    );

    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it("does not render SVG when incomplete", () => {
    const { container } = render(
      <CompletionToggle
        trackSlug="getting-started"
        lessonSlug="what-is-factory"
      />,
    );

    const svg = container.querySelector("svg");
    expect(svg).not.toBeInTheDocument();
  });

  it("renders as a button element of type='button'", () => {
    render(
      <CompletionToggle
        trackSlug="getting-started"
        lessonSlug="what-is-factory"
      />,
    );

    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("type", "button");
  });
});
