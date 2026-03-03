import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ProgressBar } from "@/components/ProgressBar";

describe("ProgressBar", () => {
  it("renders with correct role and aria attributes", () => {
    render(<ProgressBar percent={50} />);
    const progressbar = screen.getByRole("progressbar");
    expect(progressbar).toBeInTheDocument();
    expect(progressbar).toHaveAttribute("aria-valuenow", "50");
    expect(progressbar).toHaveAttribute("aria-valuemin", "0");
    expect(progressbar).toHaveAttribute("aria-valuemax", "100");
  });

  it("renders at 0%", () => {
    render(<ProgressBar percent={0} />);
    const progressbar = screen.getByRole("progressbar");
    expect(progressbar).toHaveAttribute("aria-valuenow", "0");
    expect(progressbar).toHaveAttribute(
      "aria-label",
      "0% complete"
    );

    const fill = progressbar.firstElementChild as HTMLElement;
    expect(fill.style.width).toBe("0%");
  });

  it("renders at 50%", () => {
    render(<ProgressBar percent={50} />);
    const progressbar = screen.getByRole("progressbar");
    expect(progressbar).toHaveAttribute("aria-valuenow", "50");

    const fill = progressbar.firstElementChild as HTMLElement;
    expect(fill.style.width).toBe("50%");
  });

  it("renders at 100%", () => {
    render(<ProgressBar percent={100} />);
    const progressbar = screen.getByRole("progressbar");
    expect(progressbar).toHaveAttribute("aria-valuenow", "100");

    const fill = progressbar.firstElementChild as HTMLElement;
    expect(fill.style.width).toBe("100%");
  });

  it("clamps values below 0 to 0", () => {
    render(<ProgressBar percent={-10} />);
    const progressbar = screen.getByRole("progressbar");
    expect(progressbar).toHaveAttribute("aria-valuenow", "0");

    const fill = progressbar.firstElementChild as HTMLElement;
    expect(fill.style.width).toBe("0%");
  });

  it("clamps values above 100 to 100", () => {
    render(<ProgressBar percent={150} />);
    const progressbar = screen.getByRole("progressbar");
    expect(progressbar).toHaveAttribute("aria-valuenow", "100");

    const fill = progressbar.firstElementChild as HTMLElement;
    expect(fill.style.width).toBe("100%");
  });

  it("defaults to md size", () => {
    const { container } = render(<ProgressBar percent={50} />);
    const outer = container.querySelector("[role='progressbar']");
    expect(outer?.className).toContain("h-2");
  });

  it("renders sm size variant", () => {
    const { container } = render(<ProgressBar percent={50} size="sm" />);
    const outer = container.querySelector("[role='progressbar']");
    expect(outer?.className).toContain("h-1");
  });

  it("renders md size variant", () => {
    const { container } = render(<ProgressBar percent={50} size="md" />);
    const outer = container.querySelector("[role='progressbar']");
    expect(outer?.className).toContain("h-2");
  });

  it("fill element uses accent orange background class", () => {
    const { container } = render(<ProgressBar percent={75} />);
    const progressbar = container.querySelector("[role='progressbar']");
    const fill = progressbar?.firstElementChild;
    expect(fill?.className).toContain("bg-accent-100");
  });

  it("has accessible label", () => {
    render(<ProgressBar percent={33} />);
    const progressbar = screen.getByRole("progressbar");
    expect(progressbar).toHaveAttribute("aria-label", "33% complete");
  });
});
