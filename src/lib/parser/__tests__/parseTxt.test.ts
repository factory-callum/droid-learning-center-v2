import { describe, it, expect } from "vitest";
import { parseTxt } from "../parseTxt";

describe("parseTxt", () => {
  describe("title extraction", () => {
    it("extracts H1 as document title", () => {
      const result = parseTxt("# My Lesson\n\nSome content.");
      expect(result.title).toBe("My Lesson");
    });

    it("uses first H1 only", () => {
      const result = parseTxt("# First\n\n# Second\n\nContent.");
      expect(result.title).toBe("First");
    });

    it("returns empty title when no H1 present", () => {
      const result = parseTxt("## Section\n\nContent.");
      expect(result.title).toBe("");
    });
  });

  describe("description extraction", () => {
    it("extracts first paragraph as description", () => {
      const result = parseTxt("# Title\n\nThis is the description.\n\nMore text.");
      expect(result.description).toBe("This is the description.");
    });

    it("truncates long descriptions to 200 chars", () => {
      const longText = "A".repeat(250);
      const result = parseTxt(`# Title\n\n${longText}`);
      expect(result.description.length).toBeLessThanOrEqual(200);
      expect(result.description.endsWith("...")).toBe(true);
    });
  });

  describe("headings", () => {
    it("parses H2-H6 headings", () => {
      const txt = "# Title\n## Section\n### Sub\n#### Deep\n##### Deeper\n###### Deepest";
      const result = parseTxt(txt);
      const headings = result.sections.filter((b) => b.type === "heading");
      expect(headings).toHaveLength(5);
      expect(headings[0]).toEqual({ type: "heading", level: 2, text: "Section" });
      expect(headings[4]).toEqual({ type: "heading", level: 6, text: "Deepest" });
    });
  });

  describe("code blocks", () => {
    it("parses fenced code blocks with language", () => {
      const txt = "# Title\n\n```bash\nnpm install\n```";
      const result = parseTxt(txt);
      const codes = result.sections.filter((b) => b.type === "code");
      expect(codes).toHaveLength(1);
      expect(codes[0].language).toBe("bash");
      expect(codes[0].code).toBe("npm install");
    });

    it("parses code blocks without language", () => {
      const txt = "# Title\n\n```\nsome code\n```";
      const result = parseTxt(txt);
      const codes = result.sections.filter((b) => b.type === "code");
      expect(codes).toHaveLength(1);
      expect(codes[0].language).toBe("");
    });

    it("warns about unclosed code blocks", () => {
      const txt = "# Title\n\n```bash\nunclosed code";
      const result = parseTxt(txt);
      const codes = result.sections.filter((b) => b.type === "code");
      expect(codes).toHaveLength(1);
      expect(codes[0].code).toBe("unclosed code");
      expect(result.warnings.some((w) => w.message.includes("Unclosed code block"))).toBe(true);
    });

    it("preserves multi-line code", () => {
      const txt = "# Title\n\n```js\nconst a = 1;\nconst b = 2;\n```";
      const result = parseTxt(txt);
      const codes = result.sections.filter((b) => b.type === "code");
      expect(codes[0].code).toBe("const a = 1;\nconst b = 2;");
    });
  });

  describe("quiz blocks", () => {
    it("parses quiz blocks with correct format", () => {
      const txt = [
        "# Title",
        "",
        "[quiz]",
        "Q: What is Droid?",
        "A: A robot",
        "*A: An AI coding agent",
        "A: A text editor",
        "A: A database",
        "E: Droid is Factory's AI coding agent.",
        "[/quiz]",
      ].join("\n");

      const result = parseTxt(txt);
      const quizzes = result.sections.filter((b) => b.type === "quiz");
      expect(quizzes).toHaveLength(1);
      expect(quizzes[0].question).toBe("What is Droid?");
      expect(quizzes[0].options).toEqual([
        "A robot",
        "An AI coding agent",
        "A text editor",
        "A database",
      ]);
      expect(quizzes[0].correctIndex).toBe(1);
      expect(quizzes[0].explanation).toBe("Droid is Factory's AI coding agent.");
    });

    it("handles * A: format for correct answer", () => {
      const txt = [
        "[quiz]",
        "Q: Question?",
        "A: Wrong",
        "* A: Correct",
        "A: Also wrong",
        "E: Explanation.",
        "[/quiz]",
      ].join("\n");

      const result = parseTxt(txt);
      const quizzes = result.sections.filter((b) => b.type === "quiz");
      expect(quizzes[0].correctIndex).toBe(1);
    });

    it("warns about unclosed quiz blocks", () => {
      const txt = "[quiz]\nQ: Question?\nA: Answer\n*A: Correct";
      const result = parseTxt(txt);
      expect(result.warnings.some((w) => w.message.includes("Unclosed [quiz]"))).toBe(true);
    });

    it("warns about quiz with no question", () => {
      const txt = "[quiz]\nA: Answer\n*A: Correct\n[/quiz]";
      const result = parseTxt(txt);
      expect(result.warnings.some((w) => w.message.includes("no question"))).toBe(true);
    });

    it("warns when no correct answer marked", () => {
      const txt = "[quiz]\nQ: Question?\nA: Option 1\nA: Option 2\nE: Explanation\n[/quiz]";
      const result = parseTxt(txt);
      const quizzes = result.sections.filter((b) => b.type === "quiz");
      expect(quizzes[0].correctIndex).toBe(0); // Defaults to 0
      expect(result.warnings.some((w) => w.message.includes("no correct answer"))).toBe(true);
    });
  });

  describe("callout blocks", () => {
    it("parses multi-line callout blocks", () => {
      const txt = "[tip]\nThis is a helpful tip.\nWith multiple lines.\n[/tip]";
      const result = parseTxt(txt);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(1);
      expect(callouts[0].calloutType).toBe("tip");
      expect(callouts[0].text).toContain("helpful tip");
    });

    it("parses inline callout blocks", () => {
      const txt = "[warning] Be careful with this setting.";
      const result = parseTxt(txt);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(1);
      expect(callouts[0].calloutType).toBe("warning");
      expect(callouts[0].text).toBe("Be careful with this setting.");
    });

    it("supports all callout types", () => {
      const txt = [
        "[tip] A tip",
        "[warning] A warning",
        "[info] An info",
        "[try] A try",
      ].join("\n");
      const result = parseTxt(txt);
      const callouts = result.sections.filter((b) => b.type === "callout");
      expect(callouts).toHaveLength(4);
      expect(callouts.map((c) => c.calloutType)).toEqual([
        "tip",
        "warning",
        "info",
        "try",
      ]);
    });

    it("warns about unclosed callout blocks", () => {
      const txt = "[tip]\nUnclosed callout";
      const result = parseTxt(txt);
      expect(result.warnings.some((w) => w.message.includes("Unclosed [tip]"))).toBe(true);
    });
  });

  describe("lists", () => {
    it("parses unordered lists with - prefix", () => {
      const txt = "# Title\n\n- First item\n- Second item\n- Third item";
      const result = parseTxt(txt);
      const lists = result.sections.filter((b) => b.type === "list");
      expect(lists).toHaveLength(1);
      expect(lists[0].ordered).toBe(false);
      expect(lists[0].items).toEqual(["First item", "Second item", "Third item"]);
    });

    it("parses ordered lists", () => {
      const txt = "# Title\n\n1. First\n2. Second\n3. Third";
      const result = parseTxt(txt);
      const lists = result.sections.filter((b) => b.type === "list");
      expect(lists).toHaveLength(1);
      expect(lists[0].ordered).toBe(true);
      expect(lists[0].items).toEqual(["First", "Second", "Third"]);
    });

    it("parses unordered lists with * prefix", () => {
      const txt = "# Title\n\n* First\n* Second";
      const result = parseTxt(txt);
      const lists = result.sections.filter((b) => b.type === "list");
      expect(lists).toHaveLength(1);
      expect(lists[0].ordered).toBe(false);
    });
  });

  describe("paragraphs", () => {
    it("parses plain text as paragraphs", () => {
      const txt = "# Title\n\nThis is a paragraph.\n\nAnother paragraph.";
      const result = parseTxt(txt);
      const paras = result.sections.filter((b) => b.type === "paragraph");
      expect(paras).toHaveLength(2);
      expect(paras[0].text).toBe("This is a paragraph.");
      expect(paras[1].text).toBe("Another paragraph.");
    });

    it("joins consecutive non-blank lines into one paragraph", () => {
      const txt = "# Title\n\nLine one\nline two\nline three.";
      const result = parseTxt(txt);
      const paras = result.sections.filter((b) => b.type === "paragraph");
      expect(paras).toHaveLength(1);
      expect(paras[0].text).toBe("Line one line two line three.");
    });
  });

  describe("edge cases", () => {
    it("handles empty content", () => {
      const result = parseTxt("");
      expect(result.title).toBe("");
      expect(result.sections).toEqual([]);
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0].message).toContain("Empty");
    });

    it("handles whitespace-only content", () => {
      const result = parseTxt("   \n\n   \n");
      expect(result.title).toBe("");
      expect(result.sections).toEqual([]);
    });

    it("preserves unicode and emoji characters", () => {
      const txt = "# 🚀 Rocket Launch\n\nCafé culture and naïve approaches.";
      const result = parseTxt(txt);
      expect(result.title).toBe("🚀 Rocket Launch");
      const paras = result.sections.filter((b) => b.type === "paragraph");
      expect(paras[0].text).toContain("Café");
      expect(paras[0].text).toContain("naïve");
    });

    it("strips script tags for XSS prevention", () => {
      const txt = '# Title\n\nHello <script>alert("xss")</script> world.';
      const result = parseTxt(txt);
      const paras = result.sections.filter((b) => b.type === "paragraph");
      expect(paras[0].text).not.toContain("<script>");
      expect(paras[0].text).not.toContain("alert");
    });

    it("decodes HTML entities", () => {
      const txt = "# Title\n\nUse &amp; for &lt;ampersand&gt;.";
      const result = parseTxt(txt);
      const paras = result.sections.filter((b) => b.type === "paragraph");
      expect(paras[0].text).toContain("&");
      expect(paras[0].text).toContain("<ampersand>");
    });

    it("handles Windows line endings (CRLF)", () => {
      const txt = "# Title\r\n\r\nParagraph.\r\n\r\n## Section";
      const result = parseTxt(txt);
      expect(result.title).toBe("Title");
      expect(result.sections.filter((b) => b.type === "paragraph")).toHaveLength(1);
      expect(result.sections.filter((b) => b.type === "heading")).toHaveLength(1);
    });

    it("handles document with no quizzes", () => {
      const txt = "# Title\n\n## Section\n\nJust text.";
      const result = parseTxt(txt);
      expect(result.sections.filter((b) => b.type === "quiz")).toHaveLength(0);
    });
  });

  describe("full document parsing", () => {
    it("parses a complete document with all block types", () => {
      const txt = [
        "# My Lesson",
        "",
        "Introduction to the topic.",
        "",
        "## Getting Started",
        "",
        "Follow these steps:",
        "",
        "1. Install the tool",
        "2. Configure settings",
        "3. Run the command",
        "",
        "```bash",
        "npm install example",
        "```",
        "",
        "[tip] Always check the docs first.",
        "",
        "[quiz]",
        "Q: What command installs the tool?",
        "A: pip install",
        "*A: npm install",
        "A: brew install",
        "A: cargo install",
        "E: npm is the Node.js package manager.",
        "[/quiz]",
        "",
        "## Summary",
        "",
        "- Step one",
        "- Step two",
        "- Step three",
      ].join("\n");

      const result = parseTxt(txt);

      expect(result.title).toBe("My Lesson");
      expect(result.description).toBe("Introduction to the topic.");
      expect(result.duration).toBeGreaterThanOrEqual(1);

      const types = result.sections.map((b) => b.type);
      expect(types).toContain("paragraph");
      expect(types).toContain("heading");
      expect(types).toContain("list");
      expect(types).toContain("code");
      expect(types).toContain("callout");
      expect(types).toContain("quiz");

      const quiz = result.sections.find((b) => b.type === "quiz");
      expect(quiz?.question).toBe("What command installs the tool?");
      expect(quiz?.correctIndex).toBe(1);
      expect(quiz?.options).toHaveLength(4);

      expect(result.warnings).toHaveLength(0);
    });
  });
});
