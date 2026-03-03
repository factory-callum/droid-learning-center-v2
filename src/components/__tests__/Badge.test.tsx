import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Badge } from "@/components/Badge";

describe("Badge", () => {
  it("renders the label text", () => {
    render(<Badge label="Getting Started" unlocked={false} />);
    expect(screen.getByText("Getting Started")).toBeInTheDocument();
  });

  it("renders locked state with data-badge-state='locked'", () => {
    const { container } = render(
      <Badge label="Test Badge" unlocked={false} />
    );
    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveAttribute("data-badge-state", "locked");
  });

  it("renders unlocked state with data-badge-state='unlocked'", () => {
    const { container } = render(
      <Badge label="Test Badge" unlocked={true} />
    );
    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveAttribute("data-badge-state", "unlocked");
  });

  it("renders an SVG element", () => {
    const { container } = render(
      <Badge label="Test Badge" unlocked={false} />
    );
    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
  });

  it("SVG has aria-hidden='true'", () => {
    const { container } = render(
      <Badge label="Test Badge" unlocked={true} />
    );
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it("uses default size of 80", () => {
    const { container } = render(
      <Badge label="Test Badge" unlocked={true} />
    );
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("width", "80");
    expect(svg).toHaveAttribute("height", "80");
  });

  it("accepts custom size prop", () => {
    const { container } = render(
      <Badge label="Test Badge" unlocked={false} size={120} />
    );
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("width", "120");
    expect(svg).toHaveAttribute("height", "120");
  });

  it("renders LOCKED text in locked state SVG", () => {
    const { container } = render(
      <Badge label="Test Badge" unlocked={false} />
    );
    const svgText = container.querySelector("svg text");
    expect(svgText?.textContent).toBe("LOCKED");
  });

  it("renders EARNED text in unlocked state SVG", () => {
    const { container } = render(
      <Badge label="Test Badge" unlocked={true} />
    );
    const svgText = container.querySelector("svg text");
    expect(svgText?.textContent).toBe("EARNED");
  });

  it("locked label uses muted text color class", () => {
    render(<Badge label="Locked Badge" unlocked={false} />);
    const label = screen.getByText("Locked Badge");
    expect(label.className).toContain("text-neutral-500");
  });

  it("unlocked label uses accent text color class", () => {
    render(<Badge label="Unlocked Badge" unlocked={true} />);
    const label = screen.getByText("Unlocked Badge");
    expect(label.className).toContain("text-accent-100");
  });

  it("locked state renders a lock shape (rect in SVG)", () => {
    const { container } = render(
      <Badge label="Test Badge" unlocked={false} />
    );
    // Lock body is a rect element
    const rects = container.querySelectorAll("svg rect");
    expect(rects.length).toBeGreaterThanOrEqual(2); // lock body + banner
  });

  it("unlocked state renders a star path in SVG", () => {
    const { container } = render(
      <Badge label="Test Badge" unlocked={true} />
    );
    // Star path starts with specific coordinates
    const paths = container.querySelectorAll("svg path");
    expect(paths.length).toBeGreaterThanOrEqual(1);
  });
});
