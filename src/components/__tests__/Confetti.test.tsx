/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { Confetti } from "@/components/Confetti";

describe("Confetti", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders nothing when active is false", () => {
    render(<Confetti active={false} />);
    expect(screen.queryByTestId("confetti-container")).not.toBeInTheDocument();
  });

  it("renders confetti container when active is true", () => {
    render(<Confetti active={true} />);
    expect(screen.getByTestId("confetti-container")).toBeInTheDocument();
  });

  it("renders multiple confetti pieces", () => {
    render(<Confetti active={true} />);
    const confettiContainer = screen.getByTestId("confetti-container");
    const pieces = confettiContainer.children;
    expect(pieces.length).toBeGreaterThan(0);
  });

  it("has aria-hidden=true for accessibility", () => {
    render(<Confetti active={true} />);
    const container = screen.getByTestId("confetti-container");
    expect(container).toHaveAttribute("aria-hidden", "true");
  });

  it("has pointer-events-none so it does not block clicks", () => {
    render(<Confetti active={true} />);
    const container = screen.getByTestId("confetti-container");
    expect(container.className).toContain("pointer-events-none");
  });

  it("auto-removes after the specified duration", () => {
    render(<Confetti active={true} duration={3000} />);
    expect(screen.getByTestId("confetti-container")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.queryByTestId("confetti-container")).not.toBeInTheDocument();
  });

  it("calls onComplete callback when animation ends", () => {
    const onComplete = vi.fn();
    render(<Confetti active={true} duration={2000} onComplete={onComplete} />);

    expect(onComplete).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("uses default 4000ms duration when not specified", () => {
    render(<Confetti active={true} />);
    expect(screen.getByTestId("confetti-container")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3999);
    });
    // Should still be visible at 3999ms
    expect(screen.getByTestId("confetti-container")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    // Should be gone at 4000ms
    expect(screen.queryByTestId("confetti-container")).not.toBeInTheDocument();
  });

  it("confetti pieces have color styles", () => {
    render(<Confetti active={true} />);
    const container = screen.getByTestId("confetti-container");
    const firstPiece = container.firstElementChild as HTMLElement;
    expect(firstPiece).toBeTruthy();
    expect(firstPiece.style.backgroundColor).toBeTruthy();
  });

  it("has fixed positioning with z-index for overlay", () => {
    render(<Confetti active={true} />);
    const container = screen.getByTestId("confetti-container");
    expect(container.className).toContain("fixed");
    expect(container.className).toContain("inset-0");
  });
});
