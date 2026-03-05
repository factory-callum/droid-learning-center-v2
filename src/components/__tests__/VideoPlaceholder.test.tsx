import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { VideoPlaceholder } from "@/components/VideoPlaceholder";

describe("VideoPlaceholder", () => {
  it("renders with the 'Video coming soon' text", () => {
    render(<VideoPlaceholder />);
    expect(screen.getByText("Video coming soon")).toBeInTheDocument();
  });

  it("renders a play icon SVG with aria-hidden", () => {
    const { container } = render(<VideoPlaceholder />);
    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it("has the data-testid attribute for testing", () => {
    render(<VideoPlaceholder />);
    expect(screen.getByTestId("video-placeholder")).toBeInTheDocument();
  });

  it("uses dashed border styling", () => {
    render(<VideoPlaceholder />);
    const container = screen.getByTestId("video-placeholder");
    expect(container.className).toContain("border-dashed");
  });

  it("uses dark background matching design system", () => {
    render(<VideoPlaceholder />);
    const container = screen.getByTestId("video-placeholder");
    expect(container.className).toContain("bg-dark-base-secondary");
  });

  it("is full width with responsive height", () => {
    render(<VideoPlaceholder />);
    const container = screen.getByTestId("video-placeholder");
    expect(container.className).toContain("w-full");
    expect(container.className).toContain("sm:h-[200px]");
  });

  it("contains a circle element in the play icon SVG", () => {
    const { container } = render(<VideoPlaceholder />);
    const circle = container.querySelector("svg circle");
    expect(circle).toBeInTheDocument();
  });

  it("contains a polygon (play triangle) in the SVG", () => {
    const { container } = render(<VideoPlaceholder />);
    const polygon = container.querySelector("svg polygon");
    expect(polygon).toBeInTheDocument();
  });
});
