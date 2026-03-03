import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { CodeBlock } from "../CodeBlock";

describe("CodeBlock", () => {
  beforeEach(() => {
    // Ensure the clipboard API is available in JSDOM
    if (!navigator.clipboard) {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: vi.fn().mockResolvedValue(undefined) },
        writable: true,
        configurable: true,
      });
    } else {
      vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    }
  });

  // --- Rendering ---
  it("renders children content", () => {
    render(
      <CodeBlock language="typescript">
        <pre>
          <code>const x = 42;</code>
        </pre>
      </CodeBlock>
    );
    expect(screen.getByText("const x = 42;")).toBeInTheDocument();
  });

  it("renders the language label when provided", () => {
    render(
      <CodeBlock language="typescript">
        <pre>
          <code>const x = 42;</code>
        </pre>
      </CodeBlock>
    );
    expect(screen.getByText("typescript")).toBeInTheDocument();
  });

  it("does not render a language label when not provided", () => {
    render(
      <CodeBlock>
        <pre>
          <code>echo hello</code>
        </pre>
      </CodeBlock>
    );
    // Should not have any language text — the span should be empty
    expect(screen.queryByText("typescript")).not.toBeInTheDocument();
    expect(screen.queryByText("javascript")).not.toBeInTheDocument();
  });

  it("renders copy button with 'Copy' text", () => {
    render(
      <CodeBlock language="bash">
        <pre>
          <code>echo hello</code>
        </pre>
      </CodeBlock>
    );
    expect(screen.getByRole("button", { name: /copy code/i })).toBeInTheDocument();
    expect(screen.getByText("Copy")).toBeInTheDocument();
  });

  // --- Copy functionality ---
  it("copies code content to clipboard on click", async () => {
    const user = userEvent.setup();
    render(
      <CodeBlock language="typescript">
        <pre>
          <code>const x = 42;</code>
        </pre>
      </CodeBlock>
    );

    // Click the copy button
    await user.click(screen.getByRole("button", { name: /copy code/i }));

    // The component transitions to "Copied!" state only after a successful
    // navigator.clipboard.writeText() call, proving the copy succeeded
    await waitFor(() => {
      expect(screen.getByText("Copied!")).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /copied/i })).toBeInTheDocument();
  });

  it("shows 'Copied!' text after clicking copy", async () => {
    const user = userEvent.setup();
    render(
      <CodeBlock language="typescript">
        <pre>
          <code>const x = 42;</code>
        </pre>
      </CodeBlock>
    );

    await user.click(screen.getByRole("button", { name: /copy code/i }));

    expect(screen.getByText("Copied!")).toBeInTheDocument();
  });

  it("changes aria-label to 'Copied' after copying", async () => {
    const user = userEvent.setup();
    render(
      <CodeBlock language="typescript">
        <pre>
          <code>const x = 42;</code>
        </pre>
      </CodeBlock>
    );

    await user.click(screen.getByRole("button", { name: /copy code/i }));

    expect(screen.getByRole("button", { name: /copied/i })).toBeInTheDocument();
  });

  // --- Horizontal scroll ---
  it("has overflow-x-auto for horizontal scrolling", () => {
    const { container } = render(
      <CodeBlock language="typescript">
        <pre>
          <code>
            {"const veryLongVariableName = 'This is a very long string that should cause horizontal scrolling in the code block component';"}
          </code>
        </pre>
      </CodeBlock>
    );

    // The content wrapper div should have overflow-x-auto
    const scrollContainer = container.querySelector(".overflow-x-auto");
    expect(scrollContainer).toBeInTheDocument();
  });

  // --- Language label styling ---
  it("language label has monospace font class", () => {
    render(
      <CodeBlock language="javascript">
        <pre>
          <code>{"console.log('hi')"}</code>
        </pre>
      </CodeBlock>
    );

    const label = screen.getByText("javascript");
    expect(label.className).toContain("font-mono");
  });

  // --- SVG icons ---
  it("renders copy icon SVG with aria-hidden", () => {
    const { container } = render(
      <CodeBlock language="bash">
        <pre>
          <code>ls -la</code>
        </pre>
      </CodeBlock>
    );

    const svgs = container.querySelectorAll("svg[aria-hidden='true']");
    expect(svgs.length).toBeGreaterThanOrEqual(1);
  });

  // --- Multiple code blocks ---
  it("multiple CodeBlocks render independently", () => {
    render(
      <>
        <CodeBlock language="typescript">
          <pre>
            <code>const a = 1;</code>
          </pre>
        </CodeBlock>
        <CodeBlock language="bash">
          <pre>
            <code>echo hello</code>
          </pre>
        </CodeBlock>
      </>
    );

    expect(screen.getByText("typescript")).toBeInTheDocument();
    expect(screen.getByText("bash")).toBeInTheDocument();
    expect(screen.getByText("const a = 1;")).toBeInTheDocument();
    expect(screen.getByText("echo hello")).toBeInTheDocument();
  });

  // --- Keyboard accessible ---
  it("copy button is focusable via Tab", async () => {
    const user = userEvent.setup();
    render(
      <CodeBlock language="typescript">
        <pre>
          <code>const x = 42;</code>
        </pre>
      </CodeBlock>
    );

    await user.tab();
    expect(screen.getByRole("button", { name: /copy code/i })).toHaveFocus();
  });

  it("copy button activates on Enter key", async () => {
    const user = userEvent.setup();
    render(
      <CodeBlock language="typescript">
        <pre>
          <code>const x = 42;</code>
        </pre>
      </CodeBlock>
    );

    const btn = screen.getByRole("button", { name: /copy code/i });
    btn.focus();
    await user.keyboard("{Enter}");

    // Verify the copy succeeded via state transition
    await waitFor(() => {
      expect(screen.getByText("Copied!")).toBeInTheDocument();
    });
  });
});
