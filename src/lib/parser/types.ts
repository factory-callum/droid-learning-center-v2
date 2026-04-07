import type { ContentBlock } from "@/types";

/** Warning generated during parsing when content is malformed or ambiguous. */
export interface ParseWarning {
  /** Line number (1-based) where the issue was detected, if available. */
  line?: number;
  /** Human-readable description of the issue. */
  message: string;
}

/** Result returned by all parsers. */
export interface ParsedDocument {
  /** Lesson title extracted from the first H1, or empty string if none found. */
  title: string;
  /** Short description (first paragraph text, truncated to 200 chars). */
  description: string;
  /** Estimated reading duration in minutes (based on word count). */
  duration: number;
  /** Structured content blocks compatible with the ContentRenderer. */
  sections: ContentBlock[];
  /** Warnings about malformed or ambiguous content. */
  warnings: ParseWarning[];
}
