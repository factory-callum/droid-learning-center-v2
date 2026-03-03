import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CalloutBox } from "@/components/CalloutBox";
import type { CalloutVariant } from "@/components/CalloutBox";

describe("CalloutBox", () => {
  const variants: CalloutVariant[] = ["tip", "warning", "info", "try"];

  it("renders children content", () => {
    render(<CalloutBox type="tip">Hello world</CalloutBox>);
    expect(screen.getByText("Hello world")).toBeInTheDocument();
  });

  it.each(variants)("renders the %s variant with correct label", (variant) => {
    const labels: Record<CalloutVariant, string> = {
      tip: "Tip",
      warning: "Warning",
      info: "Info",
      try: "Try It",
    };
    render(
      <CalloutBox type={variant}>Content for {variant}</CalloutBox>
    );
    expect(screen.getByText(labels[variant])).toBeInTheDocument();
  });

  it.each(variants)(
    "renders the %s variant with correct data-callout-type",
    (variant) => {
      render(
        <CalloutBox type={variant}>Content</CalloutBox>
      );
      const aside = screen.getByRole("note");
      expect(aside).toHaveAttribute("data-callout-type", variant);
    }
  );

  it("renders with role='note' for accessibility", () => {
    render(<CalloutBox type="info">Accessible callout</CalloutBox>);
    expect(screen.getByRole("note")).toBeInTheDocument();
  });

  it("renders SVG icons with aria-hidden", () => {
    const { container } = render(
      <CalloutBox type="tip">With icon</CalloutBox>
    );
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it("renders nested code elements correctly", () => {
    render(
      <CalloutBox type="info">
        Use the <code>npx factory init</code> command to start.
      </CalloutBox>
    );
    expect(screen.getByText("npx factory init")).toBeInTheDocument();
  });

  it("renders nested lists correctly", () => {
    render(
      <CalloutBox type="tip">
        <ul>
          <li>First item</li>
          <li>Second item</li>
        </ul>
      </CalloutBox>
    );
    expect(screen.getByText("First item")).toBeInTheDocument();
    expect(screen.getByText("Second item")).toBeInTheDocument();
  });

  it("renders nested links correctly", () => {
    render(
      <CalloutBox type="warning">
        Visit <a href="https://factory.ai">Factory</a> for more info.
      </CalloutBox>
    );
    const link = screen.getByRole("link", { name: "Factory" });
    expect(link).toHaveAttribute("href", "https://factory.ai");
  });

  it("applies distinct border color classes per variant", () => {
    const { container: tipContainer } = render(
      <CalloutBox type="tip">Tip</CalloutBox>
    );
    const { container: warningContainer } = render(
      <CalloutBox type="warning">Warning</CalloutBox>
    );
    const { container: infoContainer } = render(
      <CalloutBox type="info">Info</CalloutBox>
    );
    const { container: tryContainer } = render(
      <CalloutBox type="try">Try</CalloutBox>
    );

    const tipAside = tipContainer.querySelector("aside");
    const warningAside = warningContainer.querySelector("aside");
    const infoAside = infoContainer.querySelector("aside");
    const tryAside = tryContainer.querySelector("aside");

    // Each variant should have a different border color class
    expect(tipAside?.className).toContain("border-l-[var(--color-success)]");
    expect(warningAside?.className).toContain(
      "border-l-[var(--color-warning)]"
    );
    expect(infoAside?.className).toContain("border-l-[var(--color-info)]");
    expect(tryAside?.className).toContain("border-l-[var(--color-try)]");
  });

  it("applies distinct background color classes per variant", () => {
    const { container } = render(
      <CalloutBox type="tip">Tip content</CalloutBox>
    );
    const aside = container.querySelector("aside");
    expect(aside?.className).toContain("bg-[rgba(34,197,94,0.08)]");
  });
});
