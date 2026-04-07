import type { ContentBlock } from "@/types";
import type { ParsedDocument, ParseWarning } from "./types";
import { sanitize, estimateDuration } from "./sanitize";

/**
 * Parse a .txt file using a convention-based format.
 *
 * Document format conventions:
 * - H1 = title: Lines starting with `# ` (single hash)
 * - H2 = sections: Lines starting with `## `
 * - H3-H6: Lines starting with `###` to `######`
 * - Code blocks: Lines between triple backticks (```language ... ```)
 * - Quiz blocks: Lines between [quiz] ... [/quiz]
 *   - Q: question text
 *   - A: answer option
 *   - *A: correct answer option (or * A:)
 *   - E: explanation text
 * - Callout blocks: Lines between [tip], [warning], [info], or [try] markers
 *   - [tip] text or [tip]\n...\n[/tip]
 * - Ordered lists: Lines starting with `1.`, `2.`, etc.
 * - Unordered lists: Lines starting with `- ` or `* ` (but not `**`)
 * - Everything else = paragraph text (consecutive non-blank lines)
 */
export function parseTxt(content: string): ParsedDocument {
  const warnings: ParseWarning[] = [];

  // Handle empty content
  if (!content || content.trim().length === 0) {
    warnings.push({ message: "Empty file provided" });
    return {
      title: "",
      description: "",
      duration: 0,
      sections: [],
      warnings,
    };
  }

  // Normalize line endings
  const normalizedContent = content.replace(/\r\n/g, "\n");
  const lines = normalizedContent.split("\n");

  const blocks: ContentBlock[] = [];
  let title = "";
  let description = "";
  let firstParagraphFound = false;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Skip empty lines
    if (trimmed === "") {
      i++;
      continue;
    }

    // --- Heading ---
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = sanitize(headingMatch[2].trim());

      if (level === 1 && !title) {
        title = headingText;
      } else {
        blocks.push({
          type: "heading",
          level,
          text: headingText,
        });
      }
      i++;
      continue;
    }

    // --- Code block ---
    if (trimmed.startsWith("```")) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      let closed = false;

      while (i < lines.length) {
        if (lines[i].trim() === "```") {
          closed = true;
          i++;
          break;
        }
        codeLines.push(lines[i]);
        i++;
      }

      if (!closed) {
        warnings.push({
          line: i,
          message: "Unclosed code block (missing closing ```)",
        });
      }

      blocks.push({
        type: "code",
        language: language || "",
        code: codeLines.join("\n"),
      });
      continue;
    }

    // --- Quiz block ---
    if (trimmed.toLowerCase() === "[quiz]") {
      const quizLines: string[] = [];
      i++;
      let closed = false;

      while (i < lines.length) {
        if (lines[i].trim().toLowerCase() === "[/quiz]") {
          closed = true;
          i++;
          break;
        }
        quizLines.push(lines[i]);
        i++;
      }

      if (!closed) {
        warnings.push({
          line: i,
          message: "Unclosed [quiz] block (missing [/quiz])",
        });
      }

      const quizResult = parseQuizLines(quizLines, warnings);
      if (quizResult) {
        blocks.push(quizResult);
      }
      continue;
    }

    // --- Callout block (multi-line) ---
    const calloutStartMatch = trimmed.match(
      /^\[(tip|warning|info|try)\]\s*$/i
    );
    if (calloutStartMatch) {
      const calloutType = calloutStartMatch[1].toLowerCase();
      const calloutLines: string[] = [];
      const closingTag = `[/${calloutType}]`;
      i++;
      let closed = false;

      while (i < lines.length) {
        if (lines[i].trim().toLowerCase() === closingTag) {
          closed = true;
          i++;
          break;
        }
        calloutLines.push(lines[i]);
        i++;
      }

      if (!closed) {
        warnings.push({
          line: i,
          message: `Unclosed [${calloutType}] block (missing [/${calloutType}])`,
        });
      }

      blocks.push({
        type: "callout",
        calloutType,
        text: sanitize(calloutLines.join("\n").trim()),
      });
      continue;
    }

    // --- Callout block (inline: [tip] Some text) ---
    const calloutInlineMatch = trimmed.match(
      /^\[(tip|warning|info|try)\]\s+(.+)/i
    );
    if (calloutInlineMatch) {
      blocks.push({
        type: "callout",
        calloutType: calloutInlineMatch[1].toLowerCase(),
        text: sanitize(calloutInlineMatch[2].trim()),
      });
      i++;
      continue;
    }

    // --- Ordered list ---
    if (/^\d+\.\s/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const listLine = lines[i].trim();
        const listMatch = listLine.match(/^\d+\.\s+(.+)/);
        if (listMatch) {
          items.push(sanitize(listMatch[1]));
          i++;
        } else if (listLine === "") {
          // Empty line breaks the list
          break;
        } else {
          break;
        }
      }
      blocks.push({
        type: "list",
        items,
        ordered: true,
      });
      continue;
    }

    // --- Unordered list (- or * prefix, but not **) ---
    if (/^[-*]\s(?!\*)/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const listLine = lines[i].trim();
        const listMatch = listLine.match(/^[-*]\s+(.+)/);
        if (listMatch) {
          items.push(sanitize(listMatch[1]));
          i++;
        } else if (listLine === "") {
          break;
        } else {
          break;
        }
      }
      blocks.push({
        type: "list",
        items,
        ordered: false,
      });
      continue;
    }

    // --- Paragraph (consecutive non-blank, non-special lines) ---
    const paraLines: string[] = [];
    while (i < lines.length) {
      const paraLine = lines[i].trim();
      if (paraLine === "") break;
      // Stop at any special syntax
      if (
        paraLine.startsWith("#") ||
        paraLine.startsWith("```") ||
        paraLine.toLowerCase() === "[quiz]" ||
        /^\[(tip|warning|info|try)\]/i.test(paraLine) ||
        /^\d+\.\s/.test(paraLine) ||
        /^[-*]\s(?!\*)/.test(paraLine)
      ) {
        break;
      }
      paraLines.push(paraLine);
      i++;
    }

    if (paraLines.length > 0) {
      const paraText = sanitize(paraLines.join(" "));

      if (!firstParagraphFound && paraText.length > 0) {
        firstParagraphFound = true;
        description =
          paraText.length > 200
            ? paraText.slice(0, 197) + "..."
            : paraText;
      }

      blocks.push({
        type: "paragraph",
        text: paraText,
      });
    }
  }

  const duration = estimateDuration(content);

  return {
    title,
    description,
    duration,
    sections: blocks,
    warnings,
  };
}

/**
 * Parse quiz lines into a ContentBlock.
 * Expected format:
 *   Q: Question text
 *   A: Option one
 *   A: Option two
 *   *A: Correct option (marked with asterisk)
 *   A: Option four
 *   E: Explanation text
 */
function parseQuizLines(
  lines: string[],
  warnings: ParseWarning[]
): ContentBlock | null {
  let question = "";
  const options: string[] = [];
  let correctIndex = -1;
  let explanation = "";

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (trimmed.startsWith("Q:")) {
      question = sanitize(trimmed.slice(2).trim());
    } else if (trimmed.startsWith("*A:") || trimmed.startsWith("* A:")) {
      correctIndex = options.length;
      const answerText = trimmed.startsWith("*A:")
        ? trimmed.slice(3).trim()
        : trimmed.slice(4).trim();
      options.push(sanitize(answerText));
    } else if (trimmed.startsWith("A:")) {
      options.push(sanitize(trimmed.slice(2).trim()));
    } else if (trimmed.startsWith("E:")) {
      explanation = sanitize(trimmed.slice(2).trim());
    }
  }

  if (!question) {
    warnings.push({ message: "Quiz block has no question (Q: line)" });
    return null;
  }

  if (options.length === 0) {
    warnings.push({
      message: `Quiz "${question}" has no answer options`,
    });
  }

  if (correctIndex === -1) {
    warnings.push({
      message: `Quiz "${question}" has no correct answer marked (use *A: prefix)`,
    });
    correctIndex = 0;
  }

  return {
    type: "quiz",
    question,
    options,
    correctIndex,
    explanation,
  };
}
