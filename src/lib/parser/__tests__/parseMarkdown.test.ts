import { describe, it, expect } from "vitest";
import { parseMarkdown } from "../parseMarkdown";

describe("parseMarkdown", () => {
  describe("title extraction", () => {
    it("extracts H1 as document title", () => {
      const result = parseMarkdown("# My Lesson Title\n\nSome content.");
      expect(result.title).toBe("My Lesson Title");
    });

    it("uses first H1 only", () => {
      const result = parseMarkdown(
        "# First Title\n\n# Second Title\n\nContent."
      );
      expect(result.title).toBe("First Title");
      // Second H1 should appear as a heading block
      const headings = result.sections.filter((b) => b.type === "heading");
      expect(headings).toHaveLength(1);
      expect(headings[0].text).toBe("Second Title");
    });

    it("returns empty title when no H1 present", () => {
      const result = parseMarkdown("## Section\n\nSome content.");
      expect(result.title).toBe("");
    });
  });

  describe("description extraction", () => {
    it("extracts first paragraph as description", () => {
      const result = parseMarkdown(
        "# Title\n\nThis is the description paragraph.\n\nAnother paragraph."
      );
      expect(result.description).toBe("This is the description paragraph.");
    });

    it("truncates long descriptions to 200 chars", () => {
      const longText = "A".repeat(250);
      const result = parseMarkdown(`# Title\n\n${longText}`);
      expect(result.description.length).toBeLessThanOrEqual(200);
      expect(result.description.endsWith("...")).toBe(true);
    });
  });

  describe("duration estimation", () => {
    it("estimates duration based on word count", () => {
      const words = Array(400).fill("word").join(" ");
      const result = parseMarkdown(`# Title\n\n${words}`);
      expect(result.duration).toBe(2); // 400 words / 200 wpm = 2 min
    });

    it("returns minimum 1 minute for short content", () => {
      const result = parseMarkdown("# Title\n\nShort.");
      expect(result.duration).toBeGreaterThanOrEqual(1);
    });
  });

  describe("headings", () => {
    it("parses H2-H6 as heading blocks", () => {
      const md = [
        "# Title",
        "## Section 1",
        "### Subsection",
        "#### Sub-subsection",
        "##### Deep heading",
        "###### Deepest heading",
      ].join("\n");

      const result = parseMarkdown(md);
      const headings = result.sections.filter((b) => b.type === "heading");
      expect(headings).toHaveLength(5);
      expect(headings[0]).toEqual({ type: "heading", level: 2, text: "Section 1" });
      expect(headings[4]).toEqual({ type: "heading", level: 6, text: "Deepest heading" });
    });
  });

  describe("paragraphs", () => {
    it("parses plain paragraphs", () => {
      const result = parseMarkdown("# Title\n\nThis is a paragraph.");
      const paras = result.sections.filter((b) => b.type === "paragraph");
      expect(paras).toHaveLength(1);
      expect(paras[0].text).toBe("This is a paragraph.");
    });

    it("preserves inline formatting in paragraphs", () => {
      const result = parseMarkdown(
        "# Title\n\nThis has **bold** and *italic* and `code`."
      );
      const paras = result.sections.filter((b) => b.type === "paragraph");
      expect(paras[0].text).toContain("**bold**");
      expect(paras[0].text).toContain("*italic*");
      expect(paras[0].text).toContain("`code`");
    });
  });

  describe("code blocks", () => {
    it("parses fenced code blocks with language", () => {
      const md = "# Title\n\n```bash\nnpm install droid\n```";
      const result = parseMarkdown(md);
      const codeBlocks = result.sections.filter((b) => b.type === "code");
      expect(codeBlocks).toHaveLength(1);
      expect(codeBlocks[0].language).toBe("bash");
      expect(codeBlocks[0].code).toBe("npm install droid");
    });

    it("parses code blocks without language", () => {
      const md = "# Title\n\n```\nsome code\n```";
      const result = parseMarkdown(md);
      const codeBlocks = result.sections.filter((b) => b.type === "code");
      expect(codeBlocks).toHaveLength(1);
      expect(codeBlocks[0].language).toBe("");
      expect(codeBlocks[0].code).toBe("some code");
    });

    it("preserves multi-line code content", () => {
      const md = "# Title\n\n```typescript\nconst x = 1;\nconst y = 2;\nconsole.log(x + y);\n```";
      const result = parseMarkdown(md);
      const codeBlocks = result.sections.filter((b) => b.type === "code");
      expect(codeBlocks[0].code).toContain("const x = 1;");
      expect(codeBlocks[0].code).toContain("console.log(x + y);");
    });
  });

  describe("tables", () => {
    it("parses GFM tables", () => {
      const md = [
        "# Title",
        "",
        "| Command | Description |",
        "| --- | --- |",
        "| /review | Review code |",
        "| /model | Switch model |",
      ].join("\n");

      const result = parseMarkdown(md);
      const tables = result.sections.filter((b) => b.type === "table");
      expect(tables).toHaveLength(1);
      expect(tables[0].headers).toEqual(["Command", "Description"]);
      expect(tables[0].rows).toHaveLength(2);
      expect(tables[0].rows![0]).toEqual(["/review", "Review code"]);
    });
  });

  describe("lists", () => {
    it("parses unordered lists", () => {
      const md = "# Title\n\n- Item one\n- Item two\n- Item three";
      const result = parseMarkdown(md);
      const lists = result.sections.filter((b) => b.type === "list");
      expect(lists).toHaveLength(1);
      expect(lists[0].ordered).toBe(false);
      expect(lists[0].items).toEqual(["Item one", "Item two", "Item three"]);
    });

    it("parses ordered lists", () => {
      const md = "# Title\n\n1. First\n2. Second\n3. Third";
      const result = parseMarkdown(md);
      const lists = result.sections.filter((b) => b.type === "list");
      expect(lists).toHaveLength(1);
      expect(lists[0].ordered).toBe(true);
      expect(lists[0].items).toEqual(["First", "Second", "Third"]);
    });
  });

  describe("callout blocks", () => {
    it("parses blockquote callouts with type prefix", () => {
      const md = "# Title\n\n> [tip] Use keyboard shortcuts for faster navigation.";
      const result = parseMarkdown(md);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(1);
      expect(callouts[0].calloutType).toBe("tip");
      expect(callouts[0].text).toContain("keyboard shortcuts");
    });

    it("parses warning callouts", () => {
      const md = "# Title\n\n> [warning] Be careful with this setting.";
      const result = parseMarkdown(md);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(1);
      expect(callouts[0].calloutType).toBe("warning");
    });

    it("treats plain blockquotes as info callouts", () => {
      const md = "# Title\n\n> Just a regular quote.";
      const result = parseMarkdown(md);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(1);
      expect(callouts[0].calloutType).toBe("info");
    });

    it("does NOT classify blockquote starting with 'warning' (no brackets) as callout type", () => {
      const md = "# Title\n\n> warning about something important.";
      const result = parseMarkdown(md);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(1);
      // Should be treated as a plain blockquote → info callout, not a "warning" callout
      expect(callouts[0].calloutType).toBe("info");
      expect(callouts[0].text).toContain("warning about something important");
    });

    it("does NOT classify blockquote starting with 'tip' (no brackets) as tip callout", () => {
      const md = "# Title\n\n> tip of the iceberg is visible.";
      const result = parseMarkdown(md);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(1);
      expect(callouts[0].calloutType).toBe("info");
      expect(callouts[0].text).toContain("tip of the iceberg");
    });

    it("does NOT classify blockquote starting with 'info' (no brackets) as info-typed callout", () => {
      const md = "# Title\n\n> info about this topic is scarce.";
      const result = parseMarkdown(md);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(1);
      // Even though the default for plain blockquotes is "info", the text should be the full line
      expect(callouts[0].calloutType).toBe("info");
      expect(callouts[0].text).toContain("info about this topic");
    });

    it("correctly parses blockquote with explicit [warning] bracket syntax", () => {
      const md = "# Title\n\n> [warning] Do not run this in production.";
      const result = parseMarkdown(md);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(1);
      expect(callouts[0].calloutType).toBe("warning");
      expect(callouts[0].text).toContain("Do not run this in production");
    });
  });

  describe("paragraph callout regression - plain prose not misclassified", () => {
    it("does NOT classify paragraph starting with 'warning' as a callout", () => {
      const md = "# Title\n\nwarning signs were everywhere in the codebase.";
      const result = parseMarkdown(md);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(0);
      const paras = result.sections.filter((b) => b.type === "paragraph");
      expect(paras.some((p) => p.text?.includes("warning signs"))).toBe(true);
    });

    it("does NOT classify paragraph starting with 'info' as a callout", () => {
      const md = "# Title\n\ninfo about the deployment process is critical.";
      const result = parseMarkdown(md);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(0);
      const paras = result.sections.filter((b) => b.type === "paragraph");
      expect(paras.some((p) => p.text?.includes("info about the deployment"))).toBe(true);
    });

    it("does NOT classify paragraph starting with 'tip' as a callout", () => {
      const md = "# Title\n\ntip your waiter generously when visiting restaurants.";
      const result = parseMarkdown(md);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(0);
      const paras = result.sections.filter((b) => b.type === "paragraph");
      expect(paras.some((p) => p.text?.includes("tip your waiter"))).toBe(true);
    });

    it("does NOT classify paragraph starting with 'try' as a callout", () => {
      const md = "# Title\n\ntry running the command with sudo if it fails.";
      const result = parseMarkdown(md);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(0);
      const paras = result.sections.filter((b) => b.type === "paragraph");
      expect(paras.some((p) => p.text?.includes("try running the command"))).toBe(true);
    });

    it("still correctly classifies paragraph with [tip] bracket syntax as callout", () => {
      const md = "# Title\n\n[tip] Use keyboard shortcuts for faster navigation.";
      const result = parseMarkdown(md);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(1);
      expect(callouts[0].calloutType).toBe("tip");
      expect(callouts[0].text).toContain("keyboard shortcuts");
    });

    it("still correctly classifies paragraph with [info] bracket syntax as callout", () => {
      const md = "# Title\n\n[info] This feature was added in version 2.0.";
      const result = parseMarkdown(md);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(1);
      expect(callouts[0].calloutType).toBe("info");
      expect(callouts[0].text).toContain("This feature was added");
    });

    it("still correctly classifies paragraph with [warning] bracket syntax as callout", () => {
      const md = "# Title\n\n[warning] Do not run this in production.";
      const result = parseMarkdown(md);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(1);
      expect(callouts[0].calloutType).toBe("warning");
      expect(callouts[0].text).toContain("Do not run this in production");
    });
  });

  describe("quiz blocks", () => {
    it("parses quiz blocks with correct format", () => {
      const md = [
        "# Title",
        "",
        "[quiz]",
        "Q: What is the shortcut for Spec Mode?",
        "A: Ctrl+S",
        "*A: Ctrl+Shift+P",
        "A: Alt+M",
        "A: Ctrl+Q",
        "E: Ctrl+Shift+P opens the command palette in Spec Mode.",
        "[/quiz]",
      ].join("\n");

      const result = parseMarkdown(md);
      const quizzes = result.sections.filter((b) => b.type === "quiz");
      expect(quizzes).toHaveLength(1);
      expect(quizzes[0].question).toBe(
        "What is the shortcut for Spec Mode?"
      );
      expect(quizzes[0].options).toEqual([
        "Ctrl+S",
        "Ctrl+Shift+P",
        "Alt+M",
        "Ctrl+Q",
      ]);
      expect(quizzes[0].correctIndex).toBe(1);
      expect(quizzes[0].explanation).toBe(
        "Ctrl+Shift+P opens the command palette in Spec Mode."
      );
    });

    it("handles quiz with no correct answer (defaults to 0)", () => {
      const md = [
        "# Title",
        "",
        "[quiz]",
        "Q: Question?",
        "A: Option 1",
        "A: Option 2",
        "E: Explanation",
        "[/quiz]",
      ].join("\n");

      const result = parseMarkdown(md);
      const quizzes = result.sections.filter((b) => b.type === "quiz");
      expect(quizzes).toHaveLength(1);
      expect(quizzes[0].correctIndex).toBe(0);
      expect(result.warnings.length).toBeGreaterThan(0);
    });
  });

  describe("edge cases", () => {
    it("handles empty content", () => {
      const result = parseMarkdown("");
      expect(result.title).toBe("");
      expect(result.sections).toEqual([]);
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0].message).toContain("Empty");
    });

    it("handles whitespace-only content", () => {
      const result = parseMarkdown("   \n\n   \n");
      expect(result.title).toBe("");
      expect(result.sections).toEqual([]);
      expect(result.warnings).toHaveLength(1);
    });

    it("preserves unicode and emoji characters", () => {
      const md = "# 🚀 Getting Started\n\nThis lesson covers café, naïve, and über topics.";
      const result = parseMarkdown(md);
      expect(result.title).toBe("🚀 Getting Started");
      const paras = result.sections.filter((b) => b.type === "paragraph");
      expect(paras[0].text).toContain("café");
      expect(paras[0].text).toContain("naïve");
      expect(paras[0].text).toContain("über");
    });

    it("strips script tags for XSS prevention", () => {
      const md = '# Title\n\nHello <script>alert("xss")</script> world.';
      const result = parseMarkdown(md);
      const paras = result.sections.filter((b) => b.type === "paragraph");
      expect(paras[0].text).not.toContain("<script>");
      expect(paras[0].text).not.toContain("alert");
    });

    it("decodes HTML entities", () => {
      const md = "# Title\n\nUse &amp; for &lt;ampersand&gt;.";
      const result = parseMarkdown(md);
      const paras = result.sections.filter((b) => b.type === "paragraph");
      expect(paras[0].text).toContain("&");
      expect(paras[0].text).toContain("<ampersand>");
    });

    it("handles malformed markdown gracefully", () => {
      // Unclosed code block, broken heading, etc.
      const md = "# Title\n\n```python\nprint('hello')\n\n## Next Section\n\nContent.";
      const result = parseMarkdown(md);
      // Should not crash
      expect(result.title).toBe("Title");
      expect(result.sections.length).toBeGreaterThan(0);
    });

    it("handles document with no quizzes", () => {
      const md = "# Title\n\n## Section\n\nJust text.";
      const result = parseMarkdown(md);
      const quizzes = result.sections.filter((b) => b.type === "quiz");
      expect(quizzes).toHaveLength(0);
      expect(result.warnings).toHaveLength(0);
    });
  });

  describe("full document parsing", () => {
    it("parses a rich document with multiple block types", () => {
      const md = [
        "# Installing Droid",
        "",
        "Learn how to install Droid on your machine.",
        "",
        "## Prerequisites",
        "",
        "- Node.js 18+",
        "- VS Code or Cursor",
        "",
        "## Installation",
        "",
        "Run the following command:",
        "",
        "```bash",
        "npm install -g @factory/droid",
        "```",
        "",
        "> [tip] Make sure your PATH includes the npm global bin directory.",
        "",
        "[quiz]",
        "Q: What package manager is used to install Droid?",
        "A: pip",
        "*A: npm",
        "A: brew",
        "A: cargo",
        "E: Droid is installed via npm with the -g (global) flag.",
        "[/quiz]",
        "",
        "## Summary",
        "",
        "1. Install Node.js",
        "2. Run the install command",
        "3. Verify with `droid --version`",
      ].join("\n");

      const result = parseMarkdown(md);

      expect(result.title).toBe("Installing Droid");
      expect(result.description).toBe(
        "Learn how to install Droid on your machine."
      );
      expect(result.duration).toBeGreaterThanOrEqual(1);

      // Verify all block types are present
      const types = result.sections.map((b) => b.type);
      expect(types).toContain("paragraph");
      expect(types).toContain("heading");
      expect(types).toContain("list");
      expect(types).toContain("code");
      expect(types).toContain("callout");
      expect(types).toContain("quiz");

      // Verify quiz content
      const quiz = result.sections.find((b) => b.type === "quiz");
      expect(quiz?.question).toBe(
        "What package manager is used to install Droid?"
      );
      expect(quiz?.correctIndex).toBe(1);
      expect(quiz?.options).toHaveLength(4);

      // Verify code block
      const code = result.sections.find((b) => b.type === "code");
      expect(code?.language).toBe("bash");
      expect(code?.code).toBe("npm install -g @factory/droid");

      // No warnings for well-formed content
      expect(result.warnings).toHaveLength(0);
    });
  });
});
