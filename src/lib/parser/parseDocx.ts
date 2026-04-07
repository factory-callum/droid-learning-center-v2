import type { ParsedDocument } from "./types";
import { parseMarkdown } from "./parseMarkdown";

interface MammothResult {
  value: string;
  messages: Array<{ type: string; message: string }>;
}

/**
 * Convert a .docx buffer to markdown using mammoth.
 * Isolated for testability.
 *
 * Note: mammoth's type definitions don't export `convertToMarkdown` even though
 * it's available at runtime, so we cast to access it.
 */
export async function convertDocxToMarkdown(
  buffer: Buffer
): Promise<MammothResult> {
  // Dynamic import to support both ESM and CJS environments
  const mammoth = (await import("mammoth")) as unknown as Record<
    string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    any
  >;
  const fn =
    mammoth.convertToMarkdown ??
    mammoth.default?.convertToMarkdown;
  if (!fn) {
    throw new Error("mammoth.convertToMarkdown not available");
  }
  return fn({ buffer }) as Promise<MammothResult>;
}

/**
 * Parse a .docx file buffer into a ParsedDocument.
 *
 * Uses mammoth to convert the Word document to markdown, then feeds the
 * result through parseMarkdown for structured content extraction.
 *
 * Mammoth preserves:
 * - Heading styles (Heading 1, Heading 2, etc.) → markdown headings
 * - Bold, italic, inline code → markdown formatting
 * - Lists → markdown lists
 * - Tables → markdown tables (GFM)
 *
 * @param buffer - Buffer containing the .docx file contents
 * @returns ParsedDocument with structured content blocks
 */
export async function parseDocx(buffer: Buffer): Promise<ParsedDocument> {
  // Handle empty buffer
  if (!buffer || buffer.length === 0) {
    return {
      title: "",
      description: "",
      duration: 0,
      sections: [],
      warnings: [{ message: "Empty file provided" }],
    };
  }

  try {
    const result = await convertDocxToMarkdown(buffer);

    // Collect mammoth conversion warnings
    const conversionWarnings = result.messages
      .filter((msg) => msg.type === "warning")
      .map((msg) => ({
        message: `Docx conversion: ${msg.message}`,
      }));

    const markdown = result.value;

    // If mammoth produced empty markdown, return early
    if (!markdown || markdown.trim().length === 0) {
      return {
        title: "",
        description: "",
        duration: 0,
        sections: [],
        warnings: [
          ...conversionWarnings,
          { message: "Docx file produced no markdown content" },
        ],
      };
    }

    // Feed through the markdown parser
    const parsed = parseMarkdown(markdown);

    // Merge mammoth warnings with parser warnings
    return {
      ...parsed,
      warnings: [...conversionWarnings, ...parsed.warnings],
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error parsing docx";
    return {
      title: "",
      description: "",
      duration: 0,
      sections: [],
      warnings: [{ message: `Failed to parse docx: ${message}` }],
    };
  }
}
