import Link from "next/link";

export const metadata = {
  title: "Format Guide — Droid Learning Center",
  description: "How to structure documents for upload to the Droid Learning Center.",
};

export default function FormatGuidePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Link
          href="/admin/upload"
          className="text-orange-400 hover:text-orange-300 text-sm"
        >
          ← Back to Upload
        </Link>
        <h1 className="text-3xl font-bold text-white mt-4 mb-2">
          Document Format Guide
        </h1>
        <p className="text-gray-400">
          Follow these conventions when writing documents for upload. The parser
          will automatically extract structured content including quizzes,
          callouts, and code blocks.
        </p>
      </div>

      {/* Headings Section */}
      <section className="mb-10">
        <h2 className="text-2xl font-bold text-white mb-4">Headings</h2>
        <p className="text-gray-300 mb-4">
          Use Markdown-style headings to structure your lesson. The first{" "}
          <code className="rounded bg-gray-700 px-1.5 py-0.5 text-orange-300">
            # Heading 1
          </code>{" "}
          becomes the lesson title. Use{" "}
          <code className="rounded bg-gray-700 px-1.5 py-0.5 text-orange-300">
            ## Heading 2
          </code>{" "}
          for major sections and{" "}
          <code className="rounded bg-gray-700 px-1.5 py-0.5 text-orange-300">
            ### Heading 3
          </code>{" "}
          for subsections.
        </p>
        <div className="rounded-lg border border-gray-700 bg-gray-900 p-4">
          <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono">{`# Lesson Title

Introduction paragraph goes here.

## First Section

Content for the first section.

### Subsection

More detailed content.

## Second Section

Another major topic.`}</pre>
        </div>
        <p className="text-gray-400 text-sm mt-2">
          <strong className="text-gray-300">For .docx files:</strong> Use Word
          heading styles (Heading 1, Heading 2, Heading 3) — the parser
          preserves heading hierarchy automatically.
        </p>
      </section>

      {/* Quiz Section */}
      <section className="mb-10">
        <h2 className="text-2xl font-bold text-white mb-4">Quiz Blocks</h2>
        <p className="text-gray-300 mb-4">
          Add interactive quiz questions using the{" "}
          <code className="rounded bg-gray-700 px-1.5 py-0.5 text-orange-300">
            [quiz]
          </code>{" "}
          syntax. Mark the correct answer with an asterisk{" "}
          <code className="rounded bg-gray-700 px-1.5 py-0.5 text-orange-300">
            *A:
          </code>.
        </p>
        <div className="rounded-lg border border-gray-700 bg-gray-900 p-4">
          <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono">{`[quiz]
Q: What is the correct command to start Droid?
A: droid begin
*A: droid start
A: droid run
A: droid launch
E: The \`droid start\` command initializes the Droid server and begins listening for requests.
[/quiz]`}</pre>
        </div>
        <div className="mt-4 space-y-2 text-sm text-gray-400">
          <p>
            <code className="text-orange-300">Q:</code> — The question text
          </p>
          <p>
            <code className="text-orange-300">A:</code> — An answer option
          </p>
          <p>
            <code className="text-orange-300">*A:</code> — The correct answer
            (exactly one per quiz)
          </p>
          <p>
            <code className="text-orange-300">E:</code> — Explanation shown
            after answering
          </p>
        </div>
      </section>

      {/* Callout Section */}
      <section className="mb-10">
        <h2 className="text-2xl font-bold text-white mb-4">Callout Boxes</h2>
        <p className="text-gray-300 mb-4">
          Use blockquote syntax with a type tag to create callout boxes. Three
          variants are supported:
        </p>
        <div className="rounded-lg border border-gray-700 bg-gray-900 p-4">
          <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono">{`> [tip] This is a helpful tip for the reader.

> [warning] Be careful about this common pitfall.

> [info] Additional context or background information.`}</pre>
        </div>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-lg border-l-4 border-green-500 bg-green-500/10 p-3">
            <p className="text-green-400 font-semibold text-sm">💡 Tip</p>
            <p className="text-gray-300 text-sm">
              Helpful hints and best practices
            </p>
          </div>
          <div className="rounded-lg border-l-4 border-amber-500 bg-amber-500/10 p-3">
            <p className="text-amber-400 font-semibold text-sm">⚠️ Warning</p>
            <p className="text-gray-300 text-sm">
              Important caveats and pitfalls
            </p>
          </div>
          <div className="rounded-lg border-l-4 border-blue-500 bg-blue-500/10 p-3">
            <p className="text-blue-400 font-semibold text-sm">ℹ️ Info</p>
            <p className="text-gray-300 text-sm">
              Background context and details
            </p>
          </div>
        </div>
      </section>

      {/* Code Blocks Section */}
      <section className="mb-10">
        <h2 className="text-2xl font-bold text-white mb-4">Code Blocks</h2>
        <p className="text-gray-300 mb-4">
          Use fenced code blocks with a language identifier for syntax
          highlighting:
        </p>
        <div className="rounded-lg border border-gray-700 bg-gray-900 p-4">
          <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono">{`\`\`\`typescript
const greeting = "Hello, Droid!";
console.log(greeting);
\`\`\`

\`\`\`bash
npm install @factory/droid
\`\`\`

\`\`\`json
{
  "model": "claude-opus",
  "temperature": 0.7
}
\`\`\``}</pre>
        </div>
        <p className="text-gray-400 text-sm mt-2">
          Supported languages include: typescript, javascript, bash, json,
          python, css, html, yaml, and more.
        </p>
      </section>

      {/* Lists and Tables */}
      <section className="mb-10">
        <h2 className="text-2xl font-bold text-white mb-4">
          Lists &amp; Tables
        </h2>
        <p className="text-gray-300 mb-4">
          Standard Markdown lists and GFM-style tables are supported:
        </p>
        <div className="rounded-lg border border-gray-700 bg-gray-900 p-4">
          <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono">{`- First bullet point
- Second bullet point
- Third with **bold** and \`code\`

1. First step
2. Second step
3. Third step

| Feature | Free | Pro |
|---------|------|-----|
| Users | 1 | Unlimited |
| Storage | 1 GB | 100 GB |`}</pre>
        </div>
      </section>

      {/* Inline Formatting */}
      <section className="mb-10">
        <h2 className="text-2xl font-bold text-white mb-4">
          Inline Formatting
        </h2>
        <p className="text-gray-300 mb-4">
          Use standard Markdown inline formatting:
        </p>
        <div className="rounded-lg border border-gray-700 bg-gray-900 p-4">
          <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono">{`**Bold text** for emphasis
*Italic text* for subtle emphasis
\`inline code\` for commands and code references`}</pre>
        </div>
      </section>

      {/* Tips Section */}
      <section className="mb-10">
        <h2 className="text-2xl font-bold text-white mb-4">
          Tips for Best Results
        </h2>
        <ul className="space-y-3 text-gray-300">
          <li className="flex gap-2">
            <span className="text-orange-400 mt-0.5">•</span>
            <span>
              Start with a single <code className="rounded bg-gray-700 px-1.5 py-0.5 text-orange-300"># Title</code> — it becomes the lesson title.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-orange-400 mt-0.5">•</span>
            <span>
              The first paragraph after the title is used as the lesson
              description (truncated to 200 characters).
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-orange-400 mt-0.5">•</span>
            <span>
              Reading duration is auto-calculated from word count (~200
              words/minute).
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-orange-400 mt-0.5">•</span>
            <span>
              Each quiz must have exactly one correct answer marked with{" "}
              <code className="rounded bg-gray-700 px-1.5 py-0.5 text-orange-300">*A:</code>.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-orange-400 mt-0.5">•</span>
            <span>
              Special characters and emoji are fully supported (café, 🚀, →).
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-orange-400 mt-0.5">•</span>
            <span>
              For .docx files, use Word heading styles for proper hierarchy.
              Bold and italic formatting is preserved.
            </span>
          </li>
        </ul>
      </section>

      {/* Back to Upload */}
      <div className="text-center pt-4 border-t border-gray-700">
        <Link
          href="/admin/upload"
          className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-6 py-2 font-medium text-white hover:bg-orange-600 transition-colors"
        >
          ← Back to Upload
        </Link>
      </div>
    </div>
  );
}
