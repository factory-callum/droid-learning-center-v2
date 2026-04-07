import { describe, it, expect, vi, beforeEach } from "vitest";

// Create the mock function FIRST (hoisted)
const mockConvertToMarkdown = vi.fn();

// Mock mammoth module - this intercepts dynamic import("mammoth")
vi.mock("mammoth", () => ({
  default: {
    convertToMarkdown: mockConvertToMarkdown,
  },
  convertToMarkdown: mockConvertToMarkdown,
}));

// Import AFTER mock setup
import { parseDocx } from "../parseDocx";

describe("parseDocx", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("successful parsing", () => {
    it("converts docx to markdown and parses", async () => {
      mockConvertToMarkdown.mockResolvedValue({
        value: "# Lesson Title\n\nSome content here.\n\n## Section\n\nMore content.",
        messages: [],
      });

      const buffer = Buffer.from("fake docx content");
      const result = await parseDocx(buffer);

      expect(result.title).toBe("Lesson Title");
      expect(result.description).toBe("Some content here.");
      expect(result.sections.length).toBeGreaterThan(0);
      expect(result.warnings).toHaveLength(0);
    });

    it("preserves inline code formatting from docx", async () => {
      mockConvertToMarkdown.mockResolvedValue({
        value: "# Title\n\nRun `npm install` to set up.",
        messages: [],
      });

      const result = await parseDocx(Buffer.from("fake"));
      const paragraphs = result.sections.filter((b) => b.type === "paragraph");
      expect(paragraphs.length).toBeGreaterThan(0);
      // Inline code should be preserved as backtick-wrapped text
      expect(paragraphs[0].text).toContain("`npm install`");
    });

    it("preserves code blocks from docx", async () => {
      mockConvertToMarkdown.mockResolvedValue({
        value: "# Title\n\n```bash\nnpm install\n```",
        messages: [],
      });

      const result = await parseDocx(Buffer.from("fake"));
      const codes = result.sections.filter((b) => b.type === "code");
      expect(codes).toHaveLength(1);
      expect(codes[0].language).toBe("bash");
      expect(codes[0].code).toBe("npm install");
    });

    it("preserves heading hierarchy from docx", async () => {
      mockConvertToMarkdown.mockResolvedValue({
        value: "# Title\n\n## Section 1\n\n### Subsection\n\nContent.",
        messages: [],
      });

      const result = await parseDocx(Buffer.from("fake"));
      expect(result.title).toBe("Title");
      const headings = result.sections.filter((b) => b.type === "heading");
      expect(headings).toHaveLength(2);
      expect(headings[0].level).toBe(2);
      expect(headings[1].level).toBe(3);
    });
  });

  describe("conversion warnings", () => {
    it("includes mammoth conversion warnings", async () => {
      mockConvertToMarkdown.mockResolvedValue({
        value: "# Title\n\nContent.",
        messages: [
          { type: "warning", message: "Unrecognized style" },
        ],
      });

      const result = await parseDocx(Buffer.from("fake"));
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0].message).toContain("Docx conversion");
      expect(result.warnings[0].message).toContain("Unrecognized style");
    });

    it("merges mammoth and parser warnings", async () => {
      mockConvertToMarkdown.mockResolvedValue({
        value: "# Title\n\n[quiz]\nQ: No correct answer\nA: One\nA: Two\nE: Exp\n[/quiz]",
        messages: [
          { type: "warning", message: "Style issue" },
        ],
      });

      const result = await parseDocx(Buffer.from("fake"));
      // At least mammoth warning + parser warning about no correct answer
      expect(result.warnings.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe("edge cases", () => {
    it("handles empty buffer", async () => {
      const result = await parseDocx(Buffer.alloc(0));
      expect(result.title).toBe("");
      expect(result.sections).toEqual([]);
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0].message).toContain("Empty");
    });

    it("handles mammoth conversion error", async () => {
      mockConvertToMarkdown.mockRejectedValue(
        new Error("Invalid docx file")
      );

      const result = await parseDocx(Buffer.from("not a real docx"));
      expect(result.title).toBe("");
      expect(result.sections).toEqual([]);
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0].message).toContain("Failed to parse docx");
      expect(result.warnings[0].message).toContain("Invalid docx file");
    });

    it("handles empty markdown output from mammoth", async () => {
      mockConvertToMarkdown.mockResolvedValue({
        value: "",
        messages: [],
      });

      const result = await parseDocx(Buffer.from("fake"));
      expect(result.title).toBe("");
      expect(result.sections).toEqual([]);
      expect(result.warnings.some((w) => w.message.includes("no markdown content"))).toBe(true);
    });

    it("handles whitespace-only markdown from mammoth", async () => {
      mockConvertToMarkdown.mockResolvedValue({
        value: "   \n\n   ",
        messages: [],
      });

      const result = await parseDocx(Buffer.from("fake"));
      expect(result.title).toBe("");
    });
  });

  describe("quiz extraction from docx", () => {
    it("extracts quiz blocks from docx-converted markdown", async () => {
      mockConvertToMarkdown.mockResolvedValue({
        value: [
          "# Lesson",
          "",
          "[quiz]",
          "Q: What is the answer?",
          "A: Wrong",
          "*A: Right",
          "A: Also wrong",
          "A: Nope",
          "E: Because it is right.",
          "[/quiz]",
        ].join("\n"),
        messages: [],
      });

      const result = await parseDocx(Buffer.from("fake"));
      const quizzes = result.sections.filter((b) => b.type === "quiz");
      expect(quizzes).toHaveLength(1);
      expect(quizzes[0].question).toBe("What is the answer?");
      expect(quizzes[0].correctIndex).toBe(1);
    });
  });
});
