import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import type { Root, Content, Table, List, Code, Heading, Paragraph } from "mdast";
import { toString } from "mdast-util-to-string";
import type { ContentBlock } from "@/types";
import type { ParsedDocument, ParseWarning } from "./types";
import { sanitize, estimateDuration } from "./sanitize";

/**
 * Serialize an mdast inline node tree to markdown-style text.
 * Preserves bold (**), italic (*), and inline code (`) formatting.
 */
function serializeInline(node: Content): string {
  switch (node.type) {
    case "text":
      return sanitize(node.value);
    case "inlineCode":
      return `\`${node.value}\``;
    case "strong":
      return `**${(node.children ?? []).map(serializeInline).join("")}**`;
    case "emphasis":
      return `*${(node.children ?? []).map(serializeInline).join("")}*`;
    case "link":
      return (node.children ?? []).map(serializeInline).join("");
    case "delete":
      return `~~${(node.children ?? []).map(serializeInline).join("")}~~`;
    default: {
      // For nodes with children, recurse
      const n = node as Content & { children?: Content[] };
      if (n.children) {
        return n.children.map(serializeInline).join("");
      }
      return toString(node);
    }
  }
}

/**
 * Serialize all children of a parent node to a single string with
 * inline markdown formatting preserved.
 */
function serializeChildren(children: Content[]): string {
  return children.map(serializeInline).join("");
}

/**
 * Extract quiz blocks from a markdown document.
 *
 * Quiz syntax (convention):
 * ```
 * [quiz]
 * Q: What is the answer?
 * A: Option one
 * A: Option two
 * *A: Correct option
 * A: Option four
 * E: Explanation text here
 * [/quiz]
 * ```
 */
function extractQuizFromText(text: string): {
  block: ContentBlock;
  warnings: ParseWarning[];
} | null {
  const warnings: ParseWarning[] = [];
  const lines = text.split("\n").map((l) => l.trim());

  let question = "";
  const options: string[] = [];
  let correctIndex = -1;
  let explanation = "";

  for (const line of lines) {
    if (line.startsWith("Q:")) {
      question = sanitize(line.slice(2).trim());
    } else if (line.startsWith("*A:") || line.startsWith("* A:")) {
      // Correct answer (marked with *)
      correctIndex = options.length;
      const answerText = line.startsWith("*A:")
        ? line.slice(3).trim()
        : line.slice(4).trim();
      options.push(sanitize(answerText));
    } else if (line.startsWith("A:")) {
      options.push(sanitize(line.slice(2).trim()));
    } else if (line.startsWith("E:")) {
      explanation = sanitize(line.slice(2).trim());
    }
  }

  if (!question) {
    return null;
  }

  if (options.length === 0) {
    warnings.push({ message: "Quiz has no answer options" });
  }

  if (correctIndex === -1) {
    warnings.push({
      message: `Quiz "${question}" has no correct answer marked (use *A: prefix)`,
    });
    correctIndex = 0; // Default to first option
  }

  return {
    block: {
      type: "quiz",
      question,
      options,
      correctIndex,
      explanation,
    },
    warnings,
  };
}

/**
 * Parse a markdown string into a ParsedDocument with structured ContentBlocks.
 *
 * Uses remark (unified + remark-parse + remark-gfm) to parse into an AST,
 * then walks the AST to extract structured content blocks compatible with
 * the ContentRenderer component.
 *
 * Supports:
 * - Headings (H1 = title, H2-H6 = section headings)
 * - Paragraphs with inline formatting (bold, italic, code)
 * - Fenced code blocks with language
 * - Tables (GFM)
 * - Lists (ordered and unordered)
 * - Callout blocks via [tip], [warning], [info] syntax in blockquotes or paragraphs
 * - Quiz blocks via [quiz]...[/quiz] syntax
 * - HTML blocks (sanitized)
 */
export function parseMarkdown(content: string): ParsedDocument {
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

  // Sanitize the entire content for XSS
  const sanitizedContent = sanitize(content);

  // Parse with remark
  const tree = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .parse(sanitizedContent) as Root;

  const blocks: ContentBlock[] = [];
  let title = "";
  let description = "";
  let firstParagraphFound = false;

  // Track which paragraphs are part of quiz blocks (to skip them during AST walk)
  let inQuizBlock = false;
  let quizAccumulator = "";

  for (const node of tree.children) {
    // Check if this node's text starts or contains a quiz block marker
    const nodeText = toString(node).trim();

    // Handle complete quiz block within a single paragraph
    // (remark may merge [quiz]...[/quiz] into one paragraph node)
    const completeQuizMatch = nodeText.match(
      /\[quiz\]\s*\n?([\s\S]*?)\s*\[\/quiz\]/i
    );
    if (completeQuizMatch) {
      const quizResult = extractQuizFromText(completeQuizMatch[1]);
      if (quizResult) {
        blocks.push(quizResult.block);
        warnings.push(...quizResult.warnings);
      } else {
        warnings.push({ message: "Malformed quiz block skipped" });
      }
      continue;
    }

    // Handle [quiz] start (split across multiple paragraphs)
    if (
      nodeText === "[quiz]" ||
      (nodeText.startsWith("[quiz]") && !nodeText.includes("[/quiz]"))
    ) {
      inQuizBlock = true;
      quizAccumulator = nodeText.replace(/^\[quiz\]\s*/, "");
      continue;
    }

    // Handle [/quiz] end
    if (inQuizBlock) {
      if (nodeText === "[/quiz]" || nodeText.endsWith("[/quiz]")) {
        quizAccumulator += "\n" + nodeText.replace(/\[\/quiz\]\s*$/, "");
        const quizResult = extractQuizFromText(quizAccumulator);
        if (quizResult) {
          blocks.push(quizResult.block);
          warnings.push(...quizResult.warnings);
        } else {
          warnings.push({ message: "Malformed quiz block skipped" });
        }
        inQuizBlock = false;
        quizAccumulator = "";
      } else {
        quizAccumulator += "\n" + nodeText;
      }
      continue;
    }

    // Process callout blocks from blockquotes: > [tip] text
    if (node.type === "blockquote") {
      const bqText = serializeChildren(node.children as Content[]);
      const calloutMatch = bqText.match(
        /^\[?(tip|warning|info|try)\]?\s*([\s\S]*)/i
      );
      if (calloutMatch) {
        blocks.push({
          type: "callout",
          calloutType: calloutMatch[1].toLowerCase(),
          text: calloutMatch[2].trim(),
        });
        continue;
      }
      // Regular blockquote — treat as a callout of type "info"
      blocks.push({
        type: "callout",
        calloutType: "info",
        text: bqText.trim(),
      });
      continue;
    }

    switch (node.type) {
      case "heading": {
        const headingNode = node as Heading;
        const headingText = serializeChildren(headingNode.children as Content[]);
        if (headingNode.depth === 1 && !title) {
          title = headingText;
        } else {
          blocks.push({
            type: "heading",
            level: headingNode.depth,
            text: headingText,
          });
        }
        break;
      }

      case "paragraph": {
        const paraNode = node as Paragraph;
        const paraText = serializeChildren(paraNode.children as Content[]);

        // Check for callout syntax: [tip] ..., [warning] ..., [info] ...
        const calloutMatch = paraText.match(
          /^\[?(tip|warning|info|try)\]?\s+([\s\S]*)/i
        );
        if (calloutMatch) {
          blocks.push({
            type: "callout",
            calloutType: calloutMatch[1].toLowerCase(),
            text: calloutMatch[2].trim(),
          });
          break;
        }

        // Track first paragraph for description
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
        break;
      }

      case "code": {
        const codeNode = node as Code;
        blocks.push({
          type: "code",
          language: codeNode.lang ?? "",
          code: codeNode.value,
        });
        break;
      }

      case "table": {
        const tableNode = node as Table;
        const headers: string[] = [];
        const rows: string[][] = [];

        for (let rowIdx = 0; rowIdx < tableNode.children.length; rowIdx++) {
          const row = tableNode.children[rowIdx];
          const cells = row.children.map((cell) =>
            serializeChildren(cell.children as Content[])
          );
          if (rowIdx === 0) {
            headers.push(...cells);
          } else {
            rows.push(cells);
          }
        }

        blocks.push({
          type: "table",
          headers,
          rows,
        });
        break;
      }

      case "list": {
        const listNode = node as List;
        const items = listNode.children.map((item) => {
          // List items may contain paragraphs or other blocks
          const itemChildren = item.children as Content[];
          return itemChildren
            .map((child) => {
              if (child.type === "paragraph") {
                return serializeChildren(
                  (child as Paragraph).children as Content[]
                );
              }
              return toString(child);
            })
            .join("\n");
        });

        blocks.push({
          type: "list",
          items,
          ordered: listNode.ordered ?? false,
        });
        break;
      }

      case "html": {
        // HTML blocks are sanitized and treated as paragraphs
        const htmlText = sanitize(node.value).trim();
        if (htmlText) {
          blocks.push({
            type: "paragraph",
            text: htmlText,
          });
        }
        break;
      }

      case "thematicBreak":
        // Skip horizontal rules
        break;

      default:
        // Skip unknown node types but warn
        warnings.push({
          message: `Unknown markdown node type "${node.type}" skipped`,
        });
        break;
    }
  }

  // If we were still in a quiz block at the end, it's malformed
  if (inQuizBlock) {
    warnings.push({ message: "Unclosed [quiz] block at end of document" });
    // Try to parse what we have
    const quizResult = extractQuizFromText(quizAccumulator);
    if (quizResult) {
      blocks.push(quizResult.block);
      warnings.push(...quizResult.warnings);
    }
  }

  const plainText = toString(tree);
  const duration = estimateDuration(plainText);

  return {
    title,
    description,
    duration,
    sections: blocks,
    warnings,
  };
}
