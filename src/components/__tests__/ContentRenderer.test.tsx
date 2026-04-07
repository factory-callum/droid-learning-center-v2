/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ContentRenderer } from "@/components/ContentRenderer";
import type { ContentBlock } from "@/types";

// Mock next/link (used by some child components indirectly)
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

describe("ContentRenderer", () => {
  it("renders nothing for an empty content array", () => {
    const { container } = render(<ContentRenderer content={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders a VideoPlaceholder for video blocks", () => {
    const content: ContentBlock[] = [{ type: "video" }];
    render(<ContentRenderer content={content} />);
    expect(screen.getByTestId("video-placeholder")).toBeInTheDocument();
  });

  it("renders paragraph text", () => {
    const content: ContentBlock[] = [
      { type: "paragraph", text: "Hello, world!" },
    ];
    render(<ContentRenderer content={content} />);
    expect(screen.getByText("Hello, world!")).toBeInTheDocument();
  });

  it("renders inline code in paragraphs with monospace styling class", () => {
    const content: ContentBlock[] = [
      { type: "paragraph", text: "Run `droid --version` to check." },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    const code = container.querySelector("code");
    expect(code).toBeInTheDocument();
    expect(code?.textContent).toBe("droid --version");
    expect(code).toHaveClass("inline-code");
  });

  it("renders bold text in paragraphs", () => {
    const content: ContentBlock[] = [
      { type: "paragraph", text: "Press **Enter** to send." },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    const strong = container.querySelector("strong");
    expect(strong).toBeInTheDocument();
    expect(strong?.textContent).toBe("Enter");
  });

  it("renders h2 headings", () => {
    const content: ContentBlock[] = [
      { type: "heading", level: 2, text: "Installation" },
    ];
    render(<ContentRenderer content={content} />);
    expect(
      screen.getByRole("heading", { level: 2, name: "Installation" })
    ).toBeInTheDocument();
  });

  it("renders h3 headings", () => {
    const content: ContentBlock[] = [
      { type: "heading", level: 3, text: "Sub-section" },
    ];
    render(<ContentRenderer content={content} />);
    expect(
      screen.getByRole("heading", { level: 3, name: "Sub-section" })
    ).toBeInTheDocument();
  });

  it("renders code blocks with language label", () => {
    const content: ContentBlock[] = [
      { type: "code", language: "bash", code: "npm install droid" },
    ];
    render(<ContentRenderer content={content} />);
    expect(screen.getByText("bash")).toBeInTheDocument();
    expect(screen.getByText("npm install droid")).toBeInTheDocument();
  });

  it("renders code blocks with copy button", () => {
    const content: ContentBlock[] = [
      { type: "code", language: "bash", code: "npm install droid" },
    ];
    render(<ContentRenderer content={content} />);
    expect(screen.getByLabelText("Copy code")).toBeInTheDocument();
  });

  it("renders code blocks with language class on code element", () => {
    const content: ContentBlock[] = [
      { type: "code", language: "typescript", code: "const x = 42;" },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    const codeEl = container.querySelector("code");
    expect(codeEl).toBeInTheDocument();
    expect(codeEl).toHaveClass("language-typescript");
  });

  it("renders code blocks without language class when no language specified", () => {
    const content: ContentBlock[] = [
      { type: "code", code: "echo hello" },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    const codeEl = container.querySelector("code");
    expect(codeEl).toBeInTheDocument();
    expect(codeEl?.className).toBe("");
  });

  it("renders quiz components with interactive behavior", async () => {
    const user = userEvent.setup();
    const content: ContentBlock[] = [
      {
        type: "quiz",
        question: "What is 1+1?",
        options: ["1", "2", "3"],
        correctIndex: 1,
        explanation: "Basic arithmetic.",
      },
    ];
    render(<ContentRenderer content={content} />);

    // Question is visible
    expect(screen.getByText("What is 1+1?")).toBeInTheDocument();

    // Options are visible
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();

    // Select correct answer and check
    await user.click(screen.getByText("2"));
    await user.click(screen.getByText("Check Answer"));
    expect(screen.getByText("✓ Correct!")).toBeInTheDocument();
    expect(screen.getByText("Basic arithmetic.")).toBeInTheDocument();

    // Reset
    await user.click(screen.getByText("Reset"));
    expect(screen.queryByText("✓ Correct!")).not.toBeInTheDocument();
  });

  it("renders callout boxes with correct type", () => {
    const content: ContentBlock[] = [
      {
        type: "callout",
        calloutType: "tip",
        text: "This is a tip.",
      },
    ];
    render(<ContentRenderer content={content} />);
    expect(screen.getByText("Tip")).toBeInTheDocument();
    expect(screen.getByText("This is a tip.")).toBeInTheDocument();
  });

  it("renders warning callouts", () => {
    const content: ContentBlock[] = [
      {
        type: "callout",
        calloutType: "warning",
        text: "Be careful!",
      },
    ];
    render(<ContentRenderer content={content} />);
    expect(screen.getByText("Warning")).toBeInTheDocument();
    expect(screen.getByText("Be careful!")).toBeInTheDocument();
  });

  it("renders unordered lists", () => {
    const content: ContentBlock[] = [
      {
        type: "list",
        items: ["Item one", "Item two", "Item three"],
        ordered: false,
      },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    const ul = container.querySelector("ul");
    expect(ul).toBeInTheDocument();
    const items = ul!.querySelectorAll("li");
    expect(items).toHaveLength(3);
    expect(items[0].textContent).toBe("Item one");
  });

  it("renders ordered lists", () => {
    const content: ContentBlock[] = [
      {
        type: "list",
        items: ["Step one", "Step two"],
        ordered: true,
      },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    const ol = container.querySelector("ol");
    expect(ol).toBeInTheDocument();
    const items = ol!.querySelectorAll("li");
    expect(items).toHaveLength(2);
  });

  it("renders list items with inline markdown", () => {
    const content: ContentBlock[] = [
      {
        type: "list",
        items: ["Install via `npm install`", "Run **droid start**"],
        ordered: false,
      },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    expect(container.querySelector("code")?.textContent).toBe("npm install");
    expect(container.querySelector("strong")?.textContent).toBe("droid start");
  });

  it("renders tables with headers and rows", () => {
    const content: ContentBlock[] = [
      {
        type: "table",
        headers: ["Command", "Purpose"],
        rows: [
          ["`/help`", "Display help information"],
          ["`/review`", "Run code review"],
        ],
      },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    const table = container.querySelector("table");
    expect(table).toBeInTheDocument();

    const headers = table!.querySelectorAll("th");
    expect(headers).toHaveLength(2);

    const rows = table!.querySelectorAll("tbody tr");
    expect(rows).toHaveLength(2);
  });

  it("renders table cells with inline markdown", () => {
    const content: ContentBlock[] = [
      {
        type: "table",
        headers: ["Shortcut", "Action"],
        rows: [["**Enter**", "Send prompt"]],
      },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    const strong = container.querySelector("td strong");
    expect(strong?.textContent).toBe("Enter");
  });

  it("renders multiple content blocks in order", () => {
    const content: ContentBlock[] = [
      { type: "video" },
      { type: "paragraph", text: "Welcome to the lesson." },
      { type: "heading", level: 2, text: "Getting Started" },
      { type: "code", language: "bash", code: "npm install" },
    ];
    render(<ContentRenderer content={content} />);

    expect(screen.getByTestId("video-placeholder")).toBeInTheDocument();
    expect(screen.getByText("Welcome to the lesson.")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Getting Started" })
    ).toBeInTheDocument();
    expect(screen.getByText("npm install")).toBeInTheDocument();
  });

  it("renders expandable blocks with title and nested content", async () => {
    const user = userEvent.setup();
    const content: ContentBlock[] = [
      {
        type: "expandable",
        title: "See a real example",
        children: [
          { type: "paragraph", text: "Inner content here." },
          { type: "code", language: "bash", code: "echo hello" },
        ],
      },
    ];
    render(<ContentRenderer content={content} />);

    // Title should be visible
    expect(screen.getByText("See a real example")).toBeInTheDocument();

    // The expandable should have aria-expanded
    const button = screen.getByRole("button", { name: /See a real example/ });
    expect(button).toHaveAttribute("aria-expanded", "false");

    // Click to expand
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");

    // Nested content should be rendered
    expect(screen.getByText("Inner content here.")).toBeInTheDocument();
    expect(screen.getByText("echo hello")).toBeInTheDocument();
  });

  it("ignores unknown block types", () => {
    const content = [
      { type: "unknown-block" as ContentBlock["type"], text: "Mystery content" },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    expect(container.innerHTML).toBe("");
  });

  // =========================================================================
  // XSS safety — content must be escaped, no raw HTML injection
  // =========================================================================

  it("does not render injected HTML tags in paragraph text (XSS prevention)", () => {
    const content: ContentBlock[] = [
      { type: "paragraph", text: '<script>alert("xss")</script>' },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    // The script tag must be rendered as escaped text, NOT as an actual element
    expect(container.querySelector("script")).toBeNull();
    expect(container.textContent).toContain('<script>alert("xss")</script>');
  });

  it("does not render injected HTML in list items (XSS prevention)", () => {
    const content: ContentBlock[] = [
      {
        type: "list",
        items: ['<img src=x onerror="alert(1)">', "Safe item"],
        ordered: false,
      },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror="alert(1)">');
  });

  it("does not render injected HTML in callout text (XSS prevention)", () => {
    const content: ContentBlock[] = [
      {
        type: "callout",
        calloutType: "warning",
        text: '<a href="javascript:alert(1)">click</a>',
      },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    // The anchor must not exist as a real element
    expect(container.querySelector("a[href]")).toBeNull();
    expect(container.textContent).toContain("click");
  });

  it("does not render injected HTML in table cells (XSS prevention)", () => {
    const content: ContentBlock[] = [
      {
        type: "table",
        headers: ["Header"],
        rows: [['<div onmouseover="alert(1)">hover</div>']],
      },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    expect(container.querySelector("div[onmouseover]")).toBeNull();
  });

  it("renders inline markdown without dangerouslySetInnerHTML for text blocks", () => {
    const content: ContentBlock[] = [
      { type: "paragraph", text: "Hello `world` **bold** *italic*" },
      { type: "callout", calloutType: "tip", text: "Tip text `code`" },
      { type: "list", items: ["Item **one**", "Item `two`"], ordered: false },
      { type: "table", headers: ["H1"], rows: [["Cell"]] },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    // All inline markdown should still render correctly without dangerouslySetInnerHTML
    expect(container.querySelector("code")?.textContent).toBe("world");
    expect(container.querySelector("strong")?.textContent).toBe("bold");
    expect(container.querySelector("em")?.textContent).toBe("italic");
  });

  // =========================================================================
  // Shiki syntax-highlighted code blocks
  // =========================================================================

  it("renders highlighted HTML when highlightedHtml is present on code blocks", () => {
    const content: ContentBlock[] = [
      {
        type: "code",
        language: "typescript",
        code: "const x = 42;",
        highlightedHtml:
          '<pre class="shiki github-dark-default"><code><span class="line"><span style="color:#79C0FF">const</span> <span style="color:#C9D1D9">x</span> <span style="color:#FF7B72">=</span> <span style="color:#79C0FF">42</span></span></code></pre>',
      },
    ];
    const { container } = render(<ContentRenderer content={content} />);
    // The Shiki-generated spans should be rendered
    const spans = container.querySelectorAll("span.line span");
    expect(spans.length).toBeGreaterThan(0);
    // The code text should still be extractable via textContent
    const codeEl = container.querySelector("code");
    expect(codeEl?.textContent).toContain("const");
    expect(codeEl?.textContent).toContain("42");
  });

  it("falls back to plain text when highlightedHtml is absent on code blocks", () => {
    const content: ContentBlock[] = [
      {
        type: "code",
        language: "bash",
        code: "echo hello",
      },
    ];
    render(<ContentRenderer content={content} />);
    expect(screen.getByText("echo hello")).toBeInTheDocument();
    expect(screen.getByText("bash")).toBeInTheDocument();
  });

  it("renders language label even with highlighted HTML", () => {
    const content: ContentBlock[] = [
      {
        type: "code",
        language: "typescript",
        code: "const x = 42;",
        highlightedHtml:
          '<pre class="shiki"><code><span>const x = 42;</span></code></pre>',
      },
    ];
    render(<ContentRenderer content={content} />);
    expect(screen.getByText("typescript")).toBeInTheDocument();
  });
});
