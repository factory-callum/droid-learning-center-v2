import { describe, it, expect, beforeEach, afterEach } from "vitest";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { sql } from "drizzle-orm";
import * as schema from "../schema";

const { users, tracks, lessons, lessonQuizzes, sessions, progress } = schema;

/**
 * Creates an in-memory SQLite database with the same schema as production.
 * Mirrors the createTestDb helper from schema.test.ts.
 */
function createTestDb() {
  const sqlite = new Database(":memory:");
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });

  sqlite.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      is_admin INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE tracks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      requires_auth INTEGER NOT NULL DEFAULT 0,
      "order" INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'published')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE lessons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      track_id INTEGER NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
      description TEXT NOT NULL DEFAULT '',
      duration INTEGER NOT NULL DEFAULT 0,
      "order" INTEGER NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'published')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE lesson_quizzes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      question TEXT NOT NULL,
      options TEXT NOT NULL,
      correct_index INTEGER NOT NULL,
      explanation TEXT NOT NULL DEFAULT '',
      "order" INTEGER NOT NULL
    );

    CREATE TABLE progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, lesson_id)
    );
  `);

  return { db, sqlite };
}

// We import the seed functions that we'll create
// parseMdxContent is the pure MDX→content-blocks parser
// runSeed is the main seeding function accepting a db instance
import { parseMdxContent, runSeed } from "../seed";

describe("parseMdxContent", () => {
  it("parses a VideoPlaceholder into a video block", () => {
    const blocks = parseMdxContent("<VideoPlaceholder />\n\nSome text.");
    const videoBlock = blocks.find((b) => b.type === "video");
    expect(videoBlock).toBeDefined();
    expect(videoBlock!.type).toBe("video");
  });

  it("parses headings into heading blocks", () => {
    const blocks = parseMdxContent("## Install via Script\n\nSome text.");
    const heading = blocks.find(
      (b): b is import("../seed").HeadingBlock =>
        b.type === "heading" && "text" in b && b.text === "Install via Script"
    );
    expect(heading).toBeDefined();
    expect(heading!.level).toBe(2);
  });

  it("parses paragraphs into paragraph blocks", () => {
    const blocks = parseMdxContent("This is a simple paragraph.");
    const paragraph = blocks.find((b) => b.type === "paragraph");
    expect(paragraph).toBeDefined();
    expect(paragraph!.text).toContain("This is a simple paragraph.");
  });

  it("parses fenced code blocks with language", () => {
    const blocks = parseMdxContent(
      '```bash\ncurl -fsSL https://factory.ai/install | sh\n```'
    );
    const code = blocks.find((b) => b.type === "code");
    expect(code).toBeDefined();
    expect(code!.language).toBe("bash");
    expect(code!.code).toContain("curl -fsSL");
  });

  it("parses Quiz components", () => {
    const mdx = `<Quiz
  question="What is the recommended way to install Droid?"
  options={[
    "Download a .zip from the website",
    "Run the curl install script or use npm install",
    "Clone the GitHub repository and build from source",
    "Install via the Mac App Store"
  ]}
  correctIndex={1}
  explanation="Droid is installed via the install script or npm."
/>`;
    const blocks = parseMdxContent(mdx);
    const quiz = blocks.find((b) => b.type === "quiz");
    expect(quiz).toBeDefined();
    expect(quiz!.question).toBe(
      "What is the recommended way to install Droid?"
    );
    expect(quiz!.options).toHaveLength(4);
    expect(quiz!.correctIndex).toBe(1);
    expect(quiz!.explanation).toContain("install script");
  });

  it("parses CalloutBox components", () => {
    const mdx = `<CalloutBox type="tip">
If \`droid --version\` fails after a successful install, try opening a new terminal window.
</CalloutBox>`;
    const blocks = parseMdxContent(mdx);
    const callout = blocks.find((b) => b.type === "callout");
    expect(callout).toBeDefined();
    expect(callout!.calloutType).toBe("tip");
    expect(callout!.text).toContain("droid --version");
  });

  it("parses markdown tables into table blocks", () => {
    const mdx = `| Command | Purpose |
|---|---|
| \`/help\` | Display help information |
| \`/review\` | Run an AI-powered code review |`;
    const blocks = parseMdxContent(mdx);
    const table = blocks.find((b) => b.type === "table");
    expect(table).toBeDefined();
    expect(table!.headers).toEqual(["Command", "Purpose"]);
    expect(table!.rows.length).toBe(2);
    expect(table!.rows[0][0]).toContain("/help");
  });

  it("parses bullet lists into list blocks", () => {
    const mdx = `- First item
- Second item
- Third item`;
    const blocks = parseMdxContent(mdx);
    const list = blocks.find((b) => b.type === "list");
    expect(list).toBeDefined();
    expect(list!.items).toHaveLength(3);
    expect(list!.ordered).toBe(false);
  });

  it("preserves block order from the MDX source", () => {
    const mdx = `<VideoPlaceholder />

Some intro text.

## First Section

A paragraph under the section.

\`\`\`bash
echo hello
\`\`\``;
    const blocks = parseMdxContent(mdx);
    const types = blocks.map((b) => b.type);
    expect(types[0]).toBe("video");
    expect(types[1]).toBe("paragraph");
    expect(types[2]).toBe("heading");
    expect(types[3]).toBe("paragraph");
    expect(types[4]).toBe("code");
  });

  it("extracts quiz data for the lesson_quizzes table", () => {
    const mdx = `<Quiz
  question="Q1?"
  options={["A", "B", "C"]}
  correctIndex={0}
  explanation="Because A."
/>

Some text.

<Quiz
  question="Q2?"
  options={["X", "Y"]}
  correctIndex={1}
  explanation="Because Y."
/>`;
    const blocks = parseMdxContent(mdx);
    const quizzes = blocks.filter((b) => b.type === "quiz");
    expect(quizzes).toHaveLength(2);
    expect(quizzes[0].order).toBe(0);
    expect(quizzes[1].order).toBe(1);
  });

  it("parses ExpandableExample components with nested content", () => {
    const mdx = `## Before

<ExpandableExample title="See a real example">

Here is an example paragraph.

\`\`\`bash
echo "hello"
\`\`\`

</ExpandableExample>

## After`;
    const blocks = parseMdxContent(mdx);
    expect(blocks[0].type).toBe("heading");
    expect(blocks[1].type).toBe("expandable");
    const expandable = blocks[1] as { type: "expandable"; title: string; children: Array<{ type: string }> };
    expect(expandable.title).toBe("See a real example");
    expect(Array.isArray(expandable.children)).toBe(true);
    expect(expandable.children.length).toBeGreaterThan(0);
    // Check nested content includes the paragraph and code block
    const childTypes = expandable.children.map((c: { type: string }) => c.type);
    expect(childTypes).toContain("paragraph");
    expect(childTypes).toContain("code");
    expect(blocks[2].type).toBe("heading");
  });

  it("parses self-closing ExpandableExample", () => {
    const mdx = `<ExpandableExample title="Empty" />`;
    const blocks = parseMdxContent(mdx);
    expect(blocks[0].type).toBe("expandable");
    const expandable = blocks[0] as { type: "expandable"; title: string; children: Array<{ type: string }> };
    expect(expandable.title).toBe("Empty");
    expect(expandable.children).toEqual([]);
  });
});

describe("runSeed", () => {
  let db: ReturnType<typeof createTestDb>["db"];
  let sqlite: Database.Database;

  beforeEach(() => {
    const result = createTestDb();
    db = result.db;
    sqlite = result.sqlite;
  });

  afterEach(() => {
    sqlite.close();
  });

  it("seeds 5 tracks with correct metadata", async () => {
    await runSeed(db);

    const allTracks = db.select().from(tracks).all();
    expect(allTracks).toHaveLength(5);

    const slugs = allTracks.map((t) => t.slug).sort();
    expect(slugs).toEqual([
      "customization",
      "daily-workflow",
      "first-session",
      "project-setup",
      "scaling-up",
    ]);

    // Check specific track metadata
    const firstSession = allTracks.find((t) => t.slug === "first-session")!;
    expect(firstSession.title).toBe("First Session");
    expect(firstSession.requiresAuth).toBe(false);
    expect(firstSession.order).toBe(1);
    expect(firstSession.status).toBe("published");

    const customization = allTracks.find((t) => t.slug === "customization")!;
    expect(customization.title).toBe("Customization & Automation");
    expect(customization.requiresAuth).toBe(true);
    expect(customization.order).toBe(4);
    expect(customization.status).toBe("published");
  });

  it("seeds 27 lessons across the 5 tracks", async () => {
    await runSeed(db);

    const allLessons = db.select().from(lessons).all();
    expect(allLessons).toHaveLength(27);

    // Check lesson counts per track
    const allTracks = db.select().from(tracks).all();
    const trackLessonCounts = new Map<number, number>();
    for (const lesson of allLessons) {
      trackLessonCounts.set(
        lesson.trackId,
        (trackLessonCounts.get(lesson.trackId) || 0) + 1
      );
    }

    const firstSession = allTracks.find((t) => t.slug === "first-session")!;
    expect(trackLessonCounts.get(firstSession.id)).toBe(6);

    const projectSetup = allTracks.find((t) => t.slug === "project-setup")!;
    expect(trackLessonCounts.get(projectSetup.id)).toBe(5);

    const dailyWorkflow = allTracks.find((t) => t.slug === "daily-workflow")!;
    expect(trackLessonCounts.get(dailyWorkflow.id)).toBe(6);

    const customization = allTracks.find((t) => t.slug === "customization")!;
    expect(trackLessonCounts.get(customization.id)).toBe(5);

    const scalingUp = allTracks.find((t) => t.slug === "scaling-up")!;
    expect(trackLessonCounts.get(scalingUp.id)).toBe(5);
  });

  it("seeds all lessons with status published", async () => {
    await runSeed(db);

    const allLessons = db.select().from(lessons).all();
    for (const lesson of allLessons) {
      expect(lesson.status).toBe("published");
    }
  });

  it("seeds lessons with structured content JSON", async () => {
    await runSeed(db);

    const allLessons = db.select().from(lessons).all();
    for (const lesson of allLessons) {
      expect(lesson.content).toBeTruthy();
      const content = JSON.parse(lesson.content);
      expect(Array.isArray(content)).toBe(true);
      expect(content.length).toBeGreaterThan(0);

      // Each block should have a type
      for (const block of content) {
        expect(block.type).toBeDefined();
        expect(
          [
            "heading",
            "paragraph",
            "code",
            "callout",
            "quiz",
            "video",
            "table",
            "list",
            "expandable",
          ].includes(block.type)
        ).toBe(true);
      }
    }
  });

  it("extracts quiz questions into lesson_quizzes table", async () => {
    await runSeed(db);

    const allQuizzes = db.select().from(lessonQuizzes).all();
    // There should be quiz questions extracted from the MDX
    expect(allQuizzes.length).toBeGreaterThan(0);

    // Each quiz should have valid data
    for (const quiz of allQuizzes) {
      expect(quiz.question).toBeTruthy();
      const options = JSON.parse(quiz.options);
      expect(Array.isArray(options)).toBe(true);
      expect(options.length).toBeGreaterThanOrEqual(2);
      expect(quiz.correctIndex).toBeGreaterThanOrEqual(0);
      expect(quiz.correctIndex).toBeLessThan(options.length);
    }
  });

  it("seeds 1 admin user (admin@factory.ai)", async () => {
    await runSeed(db);

    const adminUsers = db
      .select()
      .from(users)
      .where(sql`${users.isAdmin} = 1`)
      .all();
    expect(adminUsers).toHaveLength(1);
    expect(adminUsers[0].email).toBe("admin@factory.ai");
    expect(adminUsers[0].isAdmin).toBe(true);
    expect(adminUsers[0].name).toBe("admin");
  });

  it("is idempotent — running twice produces the same result", async () => {
    await runSeed(db);
    await runSeed(db);

    const allTracks = db.select().from(tracks).all();
    expect(allTracks).toHaveLength(5);

    const allLessons = db.select().from(lessons).all();
    expect(allLessons).toHaveLength(27);

    const adminUsers = db
      .select()
      .from(users)
      .where(sql`${users.isAdmin} = 1`)
      .all();
    expect(adminUsers).toHaveLength(1);
  });

  it("clears sessions and progress tables on re-seed (no orphaned rows)", async () => {
    // Run seed once to populate data
    await runSeed(db);

    // Simulate app usage: create a non-admin user, session, and progress entry
    const allUsers = db.select().from(users).all();
    const adminUser = allUsers.find((u) => u.isAdmin)!;
    const allLessons = db.select().from(lessons).all();
    const firstLesson = allLessons[0];

    // Insert a session for the admin user
    db.insert(sessions)
      .values({
        id: "test-session-token",
        userId: adminUser.id,
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
      })
      .run();

    // Insert a progress entry
    db.insert(progress)
      .values({
        userId: adminUser.id,
        lessonId: firstLesson.id,
      })
      .run();

    // Verify data exists
    expect(db.select().from(sessions).all()).toHaveLength(1);
    expect(db.select().from(progress).all()).toHaveLength(1);

    // Re-run seed — should clear sessions and progress too
    await runSeed(db);

    // Verify sessions and progress are cleared
    expect(db.select().from(sessions).all()).toHaveLength(0);
    expect(db.select().from(progress).all()).toHaveLength(0);

    // And the seed data is still correct
    expect(db.select().from(tracks).all()).toHaveLength(5);
    expect(db.select().from(lessons).all()).toHaveLength(27);
    expect(db.select().from(users).all()).toHaveLength(1);
  });

  it("sets correct lesson slugs matching source data", async () => {
    await runSeed(db);

    const allTracks = db.select().from(tracks).all();
    const firstSession = allTracks.find((t) => t.slug === "first-session")!;

    const firstSessionLessons = db
      .select()
      .from(lessons)
      .where(sql`${lessons.trackId} = ${firstSession.id}`)
      .all()
      .sort((a, b) => a.order - b.order);

    const expectedSlugs = [
      "installing-droid",
      "login-and-ui-tour",
      "your-first-command",
      "keyboard-shortcuts",
      "settings-and-preferences",
      "slash-commands",
    ];

    expect(firstSessionLessons.map((l) => l.slug)).toEqual(expectedSlugs);
  });

  it("seeds lessons with duration as integers", async () => {
    await runSeed(db);

    const allLessons = db.select().from(lessons).all();
    for (const lesson of allLessons) {
      expect(typeof lesson.duration).toBe("number");
      expect(lesson.duration).toBeGreaterThan(0);
    }
  });

  it("seeds installing-droid with specific quiz content", async () => {
    await runSeed(db);

    const allTracks = db.select().from(tracks).all();
    const firstSession = allTracks.find((t) => t.slug === "first-session")!;

    const installingDroid = db
      .select()
      .from(lessons)
      .where(
        sql`${lessons.trackId} = ${firstSession.id} AND ${lessons.slug} = 'installing-droid'`
      )
      .all()[0];

    expect(installingDroid).toBeDefined();

    const quizzes = db
      .select()
      .from(lessonQuizzes)
      .where(sql`${lessonQuizzes.lessonId} = ${installingDroid.id}`)
      .all()
      .sort((a, b) => a.order - b.order);

    expect(quizzes).toHaveLength(2);
    expect(quizzes[0].question).toBe(
      "What is the recommended way to install Droid?"
    );
    expect(quizzes[1].question).toBe(
      "How do you verify Droid is installed correctly?"
    );
  });
});
