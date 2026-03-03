import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import { ExpandableExample } from "../ExpandableExample";

describe("ExpandableExample", () => {
  // --- Default collapsed state ---
  it("renders the title text", () => {
    render(
      <ExpandableExample title="Example Session">
        <p>Content inside</p>
      </ExpandableExample>
    );
    expect(screen.getByText("Example Session")).toBeInTheDocument();
  });

  it("starts collapsed by default", () => {
    render(
      <ExpandableExample title="Example Session">
        <p>Hidden content</p>
      </ExpandableExample>
    );

    const trigger = screen.getByRole("button", { name: /example session/i });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("content container has max-h-0 when collapsed", () => {
    render(
      <ExpandableExample title="Example Session">
        <p>Hidden content</p>
      </ExpandableExample>
    );

    const trigger = screen.getByRole("button", { name: /example session/i });
    const contentId = trigger.getAttribute("aria-controls");
    expect(contentId).toBeTruthy();

    const content = document.getElementById(contentId!);
    expect(content).toBeInTheDocument();
    expect(content?.className).toContain("max-h-0");
  });

  it("renders a chevron indicator", () => {
    const { container } = render(
      <ExpandableExample title="Example Session">
        <p>Content</p>
      </ExpandableExample>
    );

    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  // --- Expand behavior ---
  it("expands on click", async () => {
    const user = userEvent.setup();
    render(
      <ExpandableExample title="Example Session">
        <p>Now visible content</p>
      </ExpandableExample>
    );

    const trigger = screen.getByRole("button", { name: /example session/i });
    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const contentId = trigger.getAttribute("aria-controls")!;
    const content = document.getElementById(contentId);
    expect(content?.className).not.toContain("max-h-0");
  });

  it("chevron rotates when expanded", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ExpandableExample title="Example Session">
        <p>Content</p>
      </ExpandableExample>
    );

    const svg = container.querySelector("svg")!;
    expect(svg.className.baseVal || svg.getAttribute("class") || "").toContain("rotate-0");

    await user.click(screen.getByRole("button"));
    expect(svg.className.baseVal || svg.getAttribute("class") || "").toContain("rotate-180");
  });

  // --- Collapse behavior ---
  it("collapses on second click", async () => {
    const user = userEvent.setup();
    render(
      <ExpandableExample title="Example Session">
        <p>Content</p>
      </ExpandableExample>
    );

    const trigger = screen.getByRole("button", { name: /example session/i });

    // Expand
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    // Collapse
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    const contentId = trigger.getAttribute("aria-controls")!;
    const content = document.getElementById(contentId);
    expect(content?.className).toContain("max-h-0");
  });

  // --- Independence ---
  it("multiple instances operate independently", async () => {
    const user = userEvent.setup();
    render(
      <>
        <ExpandableExample title="First Example">
          <p>First content</p>
        </ExpandableExample>
        <ExpandableExample title="Second Example">
          <p>Second content</p>
        </ExpandableExample>
        <ExpandableExample title="Third Example">
          <p>Third content</p>
        </ExpandableExample>
      </>
    );

    const triggers = screen.getAllByRole("button");
    expect(triggers).toHaveLength(3);

    // All start collapsed
    for (const trigger of triggers) {
      expect(trigger).toHaveAttribute("aria-expanded", "false");
    }

    // Expand first only
    await user.click(triggers[0]);
    expect(triggers[0]).toHaveAttribute("aria-expanded", "true");
    expect(triggers[1]).toHaveAttribute("aria-expanded", "false");
    expect(triggers[2]).toHaveAttribute("aria-expanded", "false");

    // Expand second — first stays expanded
    await user.click(triggers[1]);
    expect(triggers[0]).toHaveAttribute("aria-expanded", "true");
    expect(triggers[1]).toHaveAttribute("aria-expanded", "true");
    expect(triggers[2]).toHaveAttribute("aria-expanded", "false");
  });

  // --- Keyboard accessibility ---
  it("trigger is focusable via Tab", async () => {
    const user = userEvent.setup();
    render(
      <ExpandableExample title="Example Session">
        <p>Content</p>
      </ExpandableExample>
    );

    await user.tab();
    expect(screen.getByRole("button", { name: /example session/i })).toHaveFocus();
  });

  it("toggles on Enter key", async () => {
    const user = userEvent.setup();
    render(
      <ExpandableExample title="Example Session">
        <p>Content</p>
      </ExpandableExample>
    );

    const trigger = screen.getByRole("button", { name: /example session/i });
    trigger.focus();

    await user.keyboard("{Enter}");
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.keyboard("{Enter}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("toggles on Space key", async () => {
    const user = userEvent.setup();
    render(
      <ExpandableExample title="Example Session">
        <p>Content</p>
      </ExpandableExample>
    );

    const trigger = screen.getByRole("button", { name: /example session/i });
    trigger.focus();

    await user.keyboard(" ");
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.keyboard(" ");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  // --- Nested content ---
  it("renders nested MDX content when expanded", async () => {
    const user = userEvent.setup();
    render(
      <ExpandableExample title="Code Example">
        <p>Here is some code:</p>
        <pre>
          <code>const x = 42;</code>
        </pre>
      </ExpandableExample>
    );

    await user.click(screen.getByRole("button", { name: /code example/i }));
    expect(screen.getByText("Here is some code:")).toBeInTheDocument();
    expect(screen.getByText("const x = 42;")).toBeInTheDocument();
  });

  // --- aria-expanded attribute ---
  it("has aria-expanded attribute", () => {
    render(
      <ExpandableExample title="Example">
        <p>Content</p>
      </ExpandableExample>
    );

    const trigger = screen.getByRole("button");
    expect(trigger).toHaveAttribute("aria-expanded");
  });

  it("has aria-controls pointing to content region", () => {
    render(
      <ExpandableExample title="Example">
        <p>Content</p>
      </ExpandableExample>
    );

    const trigger = screen.getByRole("button");
    const controlsId = trigger.getAttribute("aria-controls");
    expect(controlsId).toBeTruthy();

    const region = document.getElementById(controlsId!);
    expect(region).toBeInTheDocument();
    expect(region).toHaveAttribute("role", "region");
  });
});
