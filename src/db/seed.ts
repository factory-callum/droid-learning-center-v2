import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { sql } from "drizzle-orm";
import * as fs from "fs";
import * as path from "path";
import * as schema from "./schema";

const { users, tracks, lessons, lessonQuizzes, sessions, progress } = schema;

// ---------------------------------------------------------------------------
// Types for content blocks
// ---------------------------------------------------------------------------

export interface VideoBlock {
  type: "video";
}

export interface HeadingBlock {
  type: "heading";
  level: number;
  text: string;
}

export interface ParagraphBlock {
  type: "paragraph";
  text: string;
}

export interface CodeBlock {
  type: "code";
  language: string;
  code: string;
}

export interface CalloutBlock {
  type: "callout";
  calloutType: string;
  text: string;
}

export interface QuizBlock {
  type: "quiz";
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  order: number;
}

export interface TableBlock {
  type: "table";
  headers: string[];
  rows: string[][];
}

export interface ListBlock {
  type: "list";
  items: string[];
  ordered: boolean;
}

export interface ExpandableBlock {
  type: "expandable";
  title: string;
  children: ContentBlock[];
}

export type ContentBlock =
  | VideoBlock
  | HeadingBlock
  | ParagraphBlock
  | CodeBlock
  | CalloutBlock
  | QuizBlock
  | TableBlock
  | ListBlock
  | ExpandableBlock;

// ---------------------------------------------------------------------------
// Source data – imported from the existing tracks.ts definitions
// ---------------------------------------------------------------------------

import {
  tracks as sourceTracks,
  lessons as sourceLessons,
} from "../content/tracks";

// ---------------------------------------------------------------------------
// MDX content parser
// ---------------------------------------------------------------------------

/**
 * Parse MDX content into structured content blocks.
 * Handles: VideoPlaceholder, headings, paragraphs, code blocks, Quiz,
 * CalloutBox, tables, and lists.
 */
export function parseMdxContent(mdxContent: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  let quizOrder = 0;

  // Normalize line endings
  const content = mdxContent.replace(/\r\n/g, "\n");

  // We process the MDX by splitting into logical sections.
  // The approach: scan line by line, detecting block boundaries.
  const lines = content.split("\n");
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Skip empty lines
    if (trimmed === "") {
      i++;
      continue;
    }

    // VideoPlaceholder
    if (trimmed.match(/^<VideoPlaceholder\s*\/?>$/)) {
      blocks.push({ type: "video" });
      i++;
      continue;
    }

    // Quiz component (multi-line JSX)
    if (trimmed.startsWith("<Quiz")) {
      const quizResult = parseQuizComponent(lines, i, quizOrder);
      if (quizResult) {
        blocks.push(quizResult.block);
        quizOrder++;
        i = quizResult.nextIndex;
        continue;
      }
    }

    // CalloutBox component (multi-line JSX)
    if (trimmed.startsWith("<CalloutBox")) {
      const calloutResult = parseCalloutComponent(lines, i);
      if (calloutResult) {
        blocks.push(calloutResult.block);
        i = calloutResult.nextIndex;
        continue;
      }
    }

    // ExpandableExample component (multi-line JSX with nested content)
    if (trimmed.startsWith("<ExpandableExample")) {
      const expandableResult = parseExpandableComponent(lines, i);
      if (expandableResult) {
        blocks.push(expandableResult.block);
        i = expandableResult.nextIndex;
        continue;
      }
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const codeResult = parseCodeBlock(lines, i);
      if (codeResult) {
        blocks.push(codeResult.block);
        i = codeResult.nextIndex;
        continue;
      }
    }

    // Heading (## or ### etc.)
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        level: headingMatch[1].length,
        text: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    // Table (starts with |)
    if (trimmed.startsWith("|")) {
      const tableResult = parseTable(lines, i);
      if (tableResult) {
        blocks.push(tableResult.block);
        i = tableResult.nextIndex;
        continue;
      }
    }

    // Unordered list (starts with - )
    if (trimmed.startsWith("- ")) {
      const listResult = parseList(lines, i, false);
      if (listResult) {
        blocks.push(listResult.block);
        i = listResult.nextIndex;
        continue;
      }
    }

    // Ordered list (starts with 1. etc.)
    if (/^\d+\.\s/.test(trimmed)) {
      const listResult = parseList(lines, i, true);
      if (listResult) {
        blocks.push(listResult.block);
        i = listResult.nextIndex;
        continue;
      }
    }

    // Closing tags for components (skip)
    if (trimmed.startsWith("</")) {
      i++;
      continue;
    }

    // Default: paragraph — collect consecutive non-blank, non-special lines
    const paragraphResult = parseParagraph(lines, i);
    blocks.push(paragraphResult.block);
    i = paragraphResult.nextIndex;
  }

  return blocks;
}

function parseQuizComponent(
  lines: string[],
  startIndex: number,
  quizOrder: number
): { block: QuizBlock; nextIndex: number } | null {
  // Collect all lines until we find the closing />
  let collected = "";
  let i = startIndex;
  while (i < lines.length) {
    collected += lines[i] + "\n";
    if (lines[i].trim().endsWith("/>")) {
      i++;
      break;
    }
    i++;
  }

  // Extract question
  const questionMatch = collected.match(/question="([^"]+)"/);
  if (!questionMatch) return null;

  // Extract options array
  const optionsMatch = collected.match(/options=\{(\[[\s\S]*?\])}/);
  let options: string[] = [];
  if (optionsMatch) {
    // Parse the JS array literal
    try {
      // Clean up the array literal to be valid JSON
      const arrayStr = optionsMatch[1]
        .replace(/'/g, '"')
        .replace(/,\s*\]/g, "]");
      options = JSON.parse(arrayStr);
    } catch {
      // Fallback: extract strings manually
      const optStrings = optionsMatch[1].match(/"([^"]+)"/g);
      if (optStrings) {
        options = optStrings.map((s) => s.replace(/^"|"$/g, ""));
      }
    }
  }

  // Extract correctIndex
  const correctMatch = collected.match(/correctIndex=\{(\d+)}/);
  const correctIndex = correctMatch ? parseInt(correctMatch[1], 10) : 0;

  // Extract explanation
  const explanationMatch = collected.match(/explanation="([^"]+)"/);
  const explanation = explanationMatch ? explanationMatch[1] : "";

  return {
    block: {
      type: "quiz",
      question: questionMatch[1],
      options,
      correctIndex,
      explanation,
      order: quizOrder,
    },
    nextIndex: i,
  };
}

function parseCalloutComponent(
  lines: string[],
  startIndex: number
): { block: CalloutBlock; nextIndex: number } | null {
  const firstLine = lines[startIndex].trim();

  // Extract type
  const typeMatch = firstLine.match(/type="([^"]+)"/);
  const calloutType = typeMatch ? typeMatch[1] : "info";

  // Check if it's self-closing on the same line
  if (firstLine.endsWith("/>")) {
    return {
      block: { type: "callout", calloutType, text: "" },
      nextIndex: startIndex + 1,
    };
  }

  // Collect inner content until </CalloutBox>
  let i = startIndex + 1;
  const innerLines: string[] = [];
  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith("</CalloutBox>")) {
      i++;
      break;
    }
    innerLines.push(lines[i]);
    i++;
  }

  return {
    block: {
      type: "callout",
      calloutType,
      text: innerLines.join("\n").trim(),
    },
    nextIndex: i,
  };
}

function parseExpandableComponent(
  lines: string[],
  startIndex: number
): { block: ExpandableBlock; nextIndex: number } | null {
  const firstLine = lines[startIndex].trim();

  // Extract title
  const titleMatch = firstLine.match(/title="([^"]+)"/);
  const title = titleMatch ? titleMatch[1] : "";

  // Check if it's self-closing on the same line
  if (firstLine.endsWith("/>")) {
    return {
      block: { type: "expandable", title, children: [] },
      nextIndex: startIndex + 1,
    };
  }

  // Collect inner content until </ExpandableExample>
  let i = startIndex + 1;
  const innerLines: string[] = [];
  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith("</ExpandableExample>")) {
      i++;
      break;
    }
    innerLines.push(lines[i]);
    i++;
  }

  // Recursively parse the inner content to produce nested blocks
  const innerContent = innerLines.join("\n");
  const children = parseMdxContent(innerContent);

  return {
    block: { type: "expandable", title, children },
    nextIndex: i,
  };
}

function parseCodeBlock(
  lines: string[],
  startIndex: number
): { block: CodeBlock; nextIndex: number } | null {
  const firstLine = lines[startIndex].trim();
  const langMatch = firstLine.match(/^```(\w*)$/);
  const language = langMatch ? langMatch[1] || "" : "";

  let i = startIndex + 1;
  const codeLines: string[] = [];
  while (i < lines.length) {
    if (lines[i].trim() === "```") {
      i++;
      break;
    }
    codeLines.push(lines[i]);
    i++;
  }

  return {
    block: {
      type: "code",
      language,
      code: codeLines.join("\n"),
    },
    nextIndex: i,
  };
}

function parseTable(
  lines: string[],
  startIndex: number
): { block: TableBlock; nextIndex: number } | null {
  const tableLines: string[] = [];
  let i = startIndex;
  while (i < lines.length && lines[i].trim().startsWith("|")) {
    tableLines.push(lines[i].trim());
    i++;
  }

  if (tableLines.length < 2) return null;

  // First line is headers
  const headers = parseTableRow(tableLines[0]);

  // Second line is separator (|---|---|), skip it
  // Remaining lines are data rows
  const rows: string[][] = [];
  for (let r = 2; r < tableLines.length; r++) {
    rows.push(parseTableRow(tableLines[r]));
  }

  return {
    block: { type: "table", headers, rows },
    nextIndex: i,
  };
}

function parseTableRow(line: string): string[] {
  return line
    .split("|")
    .map((cell) => cell.trim())
    .filter((cell) => cell !== "" && !cell.match(/^-+$/));
}

function parseList(
  lines: string[],
  startIndex: number,
  ordered: boolean
): { block: ListBlock; nextIndex: number } | null {
  const items: string[] = [];
  let i = startIndex;
  const listItemPattern = ordered ? /^\d+\.\s/ : /^-\s/;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (trimmed === "") {
      // Blank line might end the list, check if next line continues
      if (i + 1 < lines.length && listItemPattern.test(lines[i + 1].trim())) {
        i++;
        continue;
      }
      break;
    }
    if (!listItemPattern.test(trimmed)) {
      // Check if it's a continuation line (indented)
      if (lines[i].startsWith("  ") && items.length > 0) {
        items[items.length - 1] += " " + trimmed;
        i++;
        continue;
      }
      break;
    }
    // Extract item text (strip leading "- " or "1. ")
    const itemText = ordered
      ? trimmed.replace(/^\d+\.\s/, "")
      : trimmed.replace(/^-\s/, "");
    items.push(itemText);
    i++;
  }

  if (items.length === 0) return null;

  return {
    block: { type: "list", items, ordered },
    nextIndex: i,
  };
}

function parseParagraph(
  lines: string[],
  startIndex: number
): { block: ParagraphBlock; nextIndex: number } {
  const paragraphLines: string[] = [];
  let i = startIndex;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (trimmed === "") break;
    // Stop at block-level elements
    if (
      trimmed.startsWith("#") ||
      trimmed.startsWith("```") ||
      trimmed.startsWith("|") ||
      trimmed.startsWith("<Quiz") ||
      trimmed.startsWith("<CalloutBox") ||
      trimmed.startsWith("<ExpandableExample") ||
      trimmed.startsWith("<VideoPlaceholder") ||
      trimmed.startsWith("</") ||
      trimmed.startsWith("- ") ||
      /^\d+\.\s/.test(trimmed)
    ) {
      break;
    }
    paragraphLines.push(trimmed);
    i++;
  }

  return {
    block: { type: "paragraph", text: paragraphLines.join(" ") },
    nextIndex: i,
  };
}

// ---------------------------------------------------------------------------
// Seed function
// ---------------------------------------------------------------------------

type DrizzleDb = ReturnType<typeof drizzle>;

/**
 * Run the seed, inserting tracks, lessons, quizzes, and admin user.
 * Idempotent: uses truncate+reinsert approach.
 * Accepts an optional db parameter for testing.
 */
export async function runSeed(testDb?: DrizzleDb) {
  let db: DrizzleDb;

  if (testDb) {
    db = testDb;
  } else {
    // Production: create a real database connection
    const dbPath = path.join(process.cwd(), "data", "learning-center.db");
    const sqlite = new Database(dbPath);
    sqlite.pragma("journal_mode = WAL");
    sqlite.pragma("foreign_keys = ON");
    sqlite.pragma("busy_timeout = 5000");
    db = drizzle(sqlite, { schema });
  }

  // Clear existing data in reverse FK order for idempotency
  // Temporarily disable foreign keys for truncation
  db.run(sql`PRAGMA foreign_keys = OFF`);
  db.delete(progress).run();
  db.delete(sessions).run();
  db.delete(lessonQuizzes).run();
  db.delete(lessons).run();
  db.delete(tracks).run();
  db.delete(users).run();
  db.run(sql`PRAGMA foreign_keys = ON`);

  // 1. Seed admin user
  db.insert(users)
    .values({
      name: "admin",
      email: "admin@factory.ai",
      isAdmin: true,
    })
    .run();

  // 2. Seed tracks
  for (const track of sourceTracks) {
    db.insert(tracks)
      .values({
        slug: track.slug,
        title: track.title,
        description: track.description,
        requiresAuth: track.requiresAuth,
        order: track.order,
        status: "published",
      })
      .run();
  }

  // Build track slug -> id map
  const allTracks = db.select().from(tracks).all();
  const trackIdBySlug = new Map<string, number>();
  for (const t of allTracks) {
    trackIdBySlug.set(t.slug, t.id);
  }

  // 3. Seed lessons from MDX files
  for (const lesson of sourceLessons) {
    const trackId = trackIdBySlug.get(lesson.trackSlug);
    if (!trackId) {
      console.warn(
        `Track not found for lesson ${lesson.slug} (trackSlug=${lesson.trackSlug})`
      );
      continue;
    }

    // Read MDX file
    const mdxPath = path.join(
      process.cwd(),
      "src",
      "content",
      lesson.trackSlug,
      `${lesson.slug}.mdx`
    );

    let contentBlocks: ContentBlock[] = [];
    let mdxRaw = "";
    try {
      mdxRaw = fs.readFileSync(mdxPath, "utf-8");
      contentBlocks = parseMdxContent(mdxRaw);
    } catch (err) {
      console.warn(`Could not read MDX for ${lesson.slug}: ${err}`);
    }

    // Parse duration from string like "4 min" to integer
    const durationMin = parseInt(lesson.duration, 10) || 0;

    // Insert lesson
    db.insert(lessons)
      .values({
        slug: lesson.slug,
        title: lesson.title,
        trackId,
        description: lesson.description,
        duration: durationMin,
        order: lesson.order,
        content: JSON.stringify(contentBlocks),
        status: "published",
      })
      .run();

    // Get the inserted lesson ID
    const insertedLesson = db
      .select()
      .from(lessons)
      .where(
        sql`${lessons.slug} = ${lesson.slug} AND ${lessons.trackId} = ${trackId}`
      )
      .all()[0];

    if (!insertedLesson) continue;

    // 4. Extract and insert quizzes
    const quizBlocks = contentBlocks.filter(
      (b): b is QuizBlock => b.type === "quiz"
    );
    for (const quiz of quizBlocks) {
      db.insert(lessonQuizzes)
        .values({
          lessonId: insertedLesson.id,
          question: quiz.question,
          options: JSON.stringify(quiz.options),
          correctIndex: quiz.correctIndex,
          explanation: quiz.explanation,
          order: quiz.order,
        })
        .run();
    }
  }

  console.log("Seed complete:");
  const trackCount = db.select().from(tracks).all().length;
  const lessonCount = db.select().from(lessons).all().length;
  const quizCount = db.select().from(lessonQuizzes).all().length;
  const userCount = db.select().from(users).all().length;
  console.log(
    `  ${trackCount} tracks, ${lessonCount} lessons, ${quizCount} quizzes, ${userCount} users`
  );
}

// ---------------------------------------------------------------------------
// CLI entry point
// ---------------------------------------------------------------------------

// When run directly (not imported by tests)
const isMainModule =
  typeof process !== "undefined" &&
  process.argv[1] &&
  (process.argv[1].endsWith("seed.ts") || process.argv[1].endsWith("seed.js"));

if (isMainModule) {
  runSeed()
    .then(() => {
      console.log("Seed finished successfully.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
