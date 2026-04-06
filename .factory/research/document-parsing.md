# Document Parsing Research Report

> **Date:** 2026-04-06
> **Context:** Droid Learning Center v2 — Admin content upload pipeline
> **Goal:** Auto-parse .docx, .md, .txt files into structured lesson content (title, body sections, quiz questions, code blocks, callouts)

---

## Table of Contents

1. [DOCX Parsing Libraries](#1-docx-parsing-libraries)
2. [Markdown Parsing Libraries](#2-markdown-parsing-libraries)
3. [Plain Text (.txt) Parsing](#3-plain-text-txt-parsing)
4. [Document Format Guide (Upload Conventions)](#4-document-format-guide-upload-conventions)
5. [File Upload Handling in Next.js App Router](#5-file-upload-handling-in-nextjs-app-router)
6. [Structured Output Schema](#6-structured-output-schema)
7. [Recommendation Summary](#7-recommendation-summary)

---

## 1. DOCX Parsing Libraries

### 1a. mammoth.js ⭐ **RECOMMENDED**

- **Package:** `mammoth` — [npm](https://www.npmjs.com/package/mammoth) | [GitHub](https://github.com/mwilliamson/mammoth.js)
- **Latest version:** 1.12.0 (March 2026, actively maintained)
- **Weekly downloads:** 906+ dependents
- **License:** BSD-2-Clause

**What it does:** Converts `.docx` files to clean, semantic HTML or Markdown. It maps Word styles (Heading 1, Heading 2, bold, lists, etc.) to HTML elements. This is ideal for structured content extraction because Word headings become `<h1>`, `<h2>`, etc.

**Key APIs:**

```typescript
import mammoth from 'mammoth';

// From a Buffer (e.g., uploaded file)
const result = await mammoth.convertToHtml({ buffer: fileBuffer });
console.log(result.value);    // Clean HTML string
console.log(result.messages); // Warnings about unsupported features

// Convert to Markdown instead
const mdResult = await mammoth.convertToMarkdown({ buffer: fileBuffer });
console.log(mdResult.value);  // Markdown string

// Extract raw text only
const textResult = await mammoth.extractRawText({ buffer: fileBuffer });
console.log(textResult.value); // Plain text
```

**Style mapping (critical for structured content):**

```typescript
const options = {
  styleMap: [
    "p[style-name='Title'] => h1",
    "p[style-name='Heading 1'] => h1",
    "p[style-name='Heading 2'] => h2",
    "p[style-name='Heading 3'] => h3",
    "p[style-name='Quote'] => blockquote",
    // Custom styles for our format guide
    "p[style-name='Quiz Question'] => p.quiz-question",
    "p[style-name='Code Block'] => pre > code",
    "p[style-name='Callout'] => aside.callout",
  ],
};

const result = await mammoth.convertToHtml({ buffer: fileBuffer }, options);
```

**Installation:**
```bash
npm install mammoth
```

**Pros:**
- Actively maintained (latest release March 2026)
- Produces clean semantic HTML (not messy Word markup)
- Customizable style mapping — map Word styles to custom HTML
- Supports Buffer input (perfect for file uploads)
- Can convert to Markdown directly
- Zero native dependencies
- Works in Node.js and browser

**Cons:**
- Does not preserve complex table layouts well
- Images are embedded as base64 by default (need custom image handler)
- No AST output — gives HTML string, requires further parsing for structure

---

### 1b. officeparser

- **Package:** `officeparser` — [npm](https://www.npmjs.com/package/officeparser) | [GitHub](https://github.com/harshankur/officeParser)
- **Latest version:** 5.2.2 (January 2026)
- **License:** MIT

**What it does:** Parses office files (.docx, .pptx, .xlsx, .odt, .pdf, .rtf) into a structured AST with rich metadata, formatting, and attachment support. Strictly typed for TypeScript.

**Key APIs:**

```typescript
import { parseOffice } from 'officeparser';

// Parse to text (simple)
const text = await parseOffice(fileBuffer);

// Parse to AST (structured) — v5+
const ast = await parseOffice(fileBuffer, { outputFormat: 'ast' });
```

**Installation:**
```bash
npm install officeparser
```

**Pros:**
- Produces structured AST (not just text) in v5+
- Supports many file formats (.docx, .pptx, .xlsx, .pdf, .rtf, .odt)
- Strictly typed for TypeScript
- Rich metadata extraction

**Cons:**
- AST output is newer and less battle-tested for .docx than mammoth
- Heavier dependency (supports many formats we don't need)
- Less established community for docx-specific use cases

---

### 1c. Low-level approach: adm-zip + xpath / fast-xml-parser

As documented in [this 2025 blog post](https://nguyenhuythanh.com/posts/unstructured-ish-docx-parsing/), a `.docx` file is actually a ZIP archive containing XML files. You can:

1. Unzip with `adm-zip`
2. Read `word/document.xml`
3. Query with `xpath` or parse with `fast-xml-parser`

```typescript
import AdmZip from 'adm-zip';
import { DOMParser } from '@xmldom/xmldom';
import xpath from 'xpath';

function parseDocx(buffer: Buffer) {
  const zip = new AdmZip(buffer);
  const xml = zip.readAsText('word/document.xml');
  const doc = new DOMParser().parseFromString(xml, 'text/xml');

  const ns = xpath.useNamespaces({
    w: 'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
  });

  const paragraphs = ns('/w:document/w:body/w:p', doc) as Node[];
  // Process paragraphs...
}
```

**When to use:** Only when you need precise control over DOCX XML structure, or when mammoth's output doesn't give enough structural detail.

---

### 1d. docx (npm package)

- **Package:** `docx` — [npm](https://www.npmjs.com/package/docx)
- **Latest version:** 9.6.1 (March 2026)

**NOT recommended for parsing.** This library is focused on **creating** .docx files, not reading them. The API is geared toward document generation.

---

## 2. Markdown Parsing Libraries

### 2a. unified / remark ecosystem ⭐ **RECOMMENDED** (already in project)

The project already uses `remark-gfm` (v4.0.1) and the `@mdx-js/*` ecosystem. This is the natural choice.

- **Package:** `remark-parse` — [npm](https://www.npmjs.com/package/remark-parse) | [GitHub](https://github.com/remarkjs/remark)
- **Ecosystem:** unified → remark (markdown) → rehype (HTML)
- **Latest version:** remark-parse 11.0.0

**What it does:** Parses Markdown into an AST (mdast), which can be traversed, transformed, and serialized. This is perfect for extracting structured content from markdown files.

**Key APIs:**

```typescript
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { visit } from 'unist-util-visit';

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm);

const tree = processor.parse(markdownString);

// Extract structure from AST
const sections: Section[] = [];
let currentSection: Section | null = null;

visit(tree, (node) => {
  if (node.type === 'heading' && node.depth === 1) {
    // Title
  } else if (node.type === 'heading' && node.depth === 2) {
    // New section
    currentSection = { title: extractText(node), content: [] };
    sections.push(currentSection);
  } else if (node.type === 'code') {
    // Code block
    currentSection?.content.push({
      type: 'code',
      language: node.lang,
      value: node.value,
    });
  } else if (node.type === 'blockquote') {
    // Could be a callout
    currentSection?.content.push({
      type: 'callout',
      value: extractText(node),
    });
  }
});
```

**Installation (already partially installed):**
```bash
npm install unified remark-parse remark-gfm unist-util-visit
# remark-gfm is already in package.json
```

**Pros:**
- Already partially in the project (remark-gfm, @mdx-js/*)
- Gives a full AST — perfect for structured extraction
- Huge plugin ecosystem (200+ plugins)
- Composable pipeline architecture
- TypeScript support
- Can convert to HTML via remark-rehype (already using rehype-*)

**Cons:**
- Learning curve for the unified/unist AST model
- Many small packages to install

---

### 2b. markdown-it

- **Package:** `markdown-it` — [npm](https://www.npmjs.com/package/markdown-it)
- **Latest version:** 14.x

**What it does:** Fast markdown parser with plugin support. Produces HTML or token stream.

```typescript
import MarkdownIt from 'markdown-it';

const md = new MarkdownIt();
const tokens = md.parse(markdownString, {});
// tokens is a flat array of Token objects
```

**Pros:**
- Very fast
- Simple API
- Plugin system

**Cons:**
- Token stream is flat, not a tree (harder to extract sections)
- Not already in the project
- Would add a second markdown processing pipeline alongside remark

**Verdict:** Since the project already uses the remark/rehype ecosystem, adding markdown-it would create unnecessary duplication.

---

### 2c. markdown-it-ts (new, 2026)

- **Package:** `markdown-it-ts` — TypeScript-first, markdown-it compatible
- **Latest version:** 0.0.9 (March 2026)

Too new and experimental for production use.

---

## 3. Plain Text (.txt) Parsing

Plain text files don't need a library. We define conventions in the **Document Format Guide** and parse with simple string operations or regex.

```typescript
function parseTxtFile(content: string): ParsedDocument {
  const lines = content.split('\n');
  const title = lines[0]?.trim() || 'Untitled';

  const sections: Section[] = [];
  let currentSection: Section | null = null;

  for (const line of lines.slice(1)) {
    // Convention: lines starting with "## " are section headers
    if (line.startsWith('## ')) {
      currentSection = {
        title: line.slice(3).trim(),
        content: [],
      };
      sections.push(currentSection);
    }
    // Convention: lines starting with "Q: " are quiz questions
    else if (line.startsWith('Q: ')) {
      currentSection?.content.push({
        type: 'quiz-question',
        value: line.slice(3).trim(),
      });
    }
    // Convention: lines starting with "A: " are quiz answers
    else if (line.startsWith('A: ')) {
      currentSection?.content.push({
        type: 'quiz-answer',
        value: line.slice(3).trim(),
      });
    }
    // Convention: lines wrapped in ``` are code
    else if (line.startsWith('```')) {
      // Toggle code block mode
    }
    // Regular paragraph text
    else if (line.trim() && currentSection) {
      currentSection.content.push({
        type: 'paragraph',
        value: line.trim(),
      });
    }
  }

  return { title, sections };
}
```

---

## 4. Document Format Guide (Upload Conventions)

To make auto-parsing reliable, we need to define a **Document Format Guide** that content authors follow. This is a specification for how to structure uploaded files so the parser can extract structured content.

### Proposed Format Guide

#### For Markdown (.md) files — Primary recommended format

```markdown
# Lesson Title

Brief introduction paragraph for the lesson.

## Section Title

Regular paragraph content goes here.

### Subsection (if needed)

More content here.

> **Note:** This is a callout/note block.

> **Warning:** This is a warning callout.

> **Tip:** This is a tip callout.

```javascript
// Code blocks use standard fenced code blocks with language
const example = 'hello world';
```

---

## Quiz

<!-- Quiz questions use a specific format -->

**Q1: What is the correct way to declare a variable in JavaScript?**

- [ ] var x = 1
- [x] const x = 1
- [ ] variable x = 1
- [ ] let x := 1

*Explanation: `const` is preferred for variables that won't be reassigned.*

**Q2: True or False: React components must return JSX.**

- [x] True
- [ ] False

*Explanation: React components return JSX which gets compiled to React.createElement calls.*
```

#### For Word (.docx) files

Authors should use **Word built-in styles**:
- **Title** style → Lesson title
- **Heading 1** → Lesson title (alternative)
- **Heading 2** → Section headers
- **Heading 3** → Subsection headers
- **Normal** → Body text
- **Quote** → Callout/note blocks (prefix with "Note:", "Warning:", or "Tip:")
- **List Bullet / List Number** → Bullet/numbered lists
- For code: Use **Courier New** font or a custom "Code Block" style
- For quiz questions: Start a section with **Heading 2: "Quiz"**, then format questions as bold paragraphs starting with "Q1:", "Q2:", etc.
- For quiz answers: Use bullet lists with ✓ or [x] prefix for correct answers

#### For Plain Text (.txt) files

```
Lesson Title Here
==================

## Section Title

Regular paragraph text.

> Note: This is a callout.

```code:javascript
const example = 'hello';
```

## Quiz

Q: What is the output of console.log(typeof null)?
A: "object"
A: "null" [correct]
A: "undefined"
A: "boolean"
Explanation: This is a well-known JavaScript quirk.
```

### Validation Checklist

The parser should validate uploaded documents for:
1. ✅ Has a title (first H1 or first line)
2. ✅ Has at least one section (H2)
3. ✅ No empty sections
4. ⚠️ Quiz section exists (warning if missing)
5. ⚠️ Quiz questions have at least one correct answer
6. ⚠️ Code blocks specify a language

---

## 5. File Upload Handling in Next.js App Router

### Route Handler for File Upload

In Next.js App Router, file uploads are handled via **Route Handlers** (`app/api/.../route.ts`) using the standard Web `Request` API and `FormData`.

```typescript
// app/api/admin/upload-lesson/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

// Maximum file size (e.g., 10MB)
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = [
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  'text/markdown',   // .md
  'text/plain',      // .txt
];
const ALLOWED_EXTENSIONS = ['.docx', '.md', '.txt'];

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate file extension
    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return NextResponse.json(
        { error: `Unsupported file type: ${ext}. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}` },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File too large. Maximum size: ${MAX_FILE_SIZE / 1024 / 1024}MB` },
        { status: 400 }
      );
    }

    // Read file as Buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Parse based on file type
    let parsedContent;
    switch (ext) {
      case '.docx':
        parsedContent = await parseDocxFile(buffer);
        break;
      case '.md':
        parsedContent = await parseMdFile(buffer.toString('utf-8'));
        break;
      case '.txt':
        parsedContent = parseTxtFile(buffer.toString('utf-8'));
        break;
      default:
        return NextResponse.json(
          { error: 'Unsupported file type' },
          { status: 400 }
        );
    }

    // Validate parsed content
    const validation = validateParsedContent(parsedContent);
    if (!validation.valid) {
      return NextResponse.json(
        { error: 'Document validation failed', issues: validation.issues },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      content: parsedContent,
      warnings: validation.warnings,
    });
  } catch (error) {
    console.error('Upload processing failed:', error);
    return NextResponse.json(
      { error: 'Failed to process uploaded file' },
      { status: 500 }
    );
  }
}
```

### Client-side Upload Component

```tsx
'use client';

import { useState } from 'react';

export function LessonUploader() {
  const [status, setStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setStatus('uploading');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/admin/upload-lesson', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Upload failed');
      }

      const data = await res.json();
      setStatus('success');
      // Handle parsed content...
    } catch (err) {
      setStatus('error');
    }
  }

  return (
    <div>
      <input
        type="file"
        accept=".docx,.md,.txt"
        onChange={handleUpload}
      />
      {status === 'uploading' && <p>Processing...</p>}
      {status === 'success' && <p>Lesson parsed successfully!</p>}
      {status === 'error' && <p>Failed to process file.</p>}
    </div>
  );
}
```

### Next.js Config for File Upload Size

```typescript
// next.config.ts — if you need to increase the body size limit
const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
};
```

**Note:** Route Handlers in the App Router use the Web `Request` API natively — no need for third-party libraries like `multer` or `formidable`. The `request.formData()` method handles multipart form data out of the box.

---

## 6. Structured Output Schema

### TypeScript Types for Parsed Content

```typescript
// types/parsed-document.ts

export interface ParsedDocument {
  title: string;
  description?: string;
  sections: ParsedSection[];
  quiz?: ParsedQuiz;
  metadata?: {
    sourceFormat: 'docx' | 'md' | 'txt';
    originalFilename: string;
    parsedAt: string;
    warnings: string[];
  };
}

export interface ParsedSection {
  id: string;          // slugified title
  title: string;
  order: number;
  content: ContentBlock[];
}

export type ContentBlock =
  | ParagraphBlock
  | CodeBlock
  | CalloutBlock
  | ListBlock
  | ImageBlock;

export interface ParagraphBlock {
  type: 'paragraph';
  text: string;        // may contain inline markdown/HTML
}

export interface CodeBlock {
  type: 'code';
  language: string;
  code: string;
  filename?: string;   // optional filename for display
}

export interface CalloutBlock {
  type: 'callout';
  variant: 'note' | 'warning' | 'tip' | 'info';
  text: string;
}

export interface ListBlock {
  type: 'list';
  ordered: boolean;
  items: string[];
}

export interface ImageBlock {
  type: 'image';
  src: string;
  alt: string;
}

export interface ParsedQuiz {
  questions: QuizQuestion[];
}

export interface QuizQuestion {
  id: string;
  text: string;
  type: 'multiple-choice' | 'true-false';
  options: QuizOption[];
  explanation?: string;
}

export interface QuizOption {
  text: string;
  isCorrect: boolean;
}
```

---

## 7. Recommendation Summary

### Recommended Stack

| Concern | Library | Why |
|---------|---------|-----|
| **DOCX parsing** | `mammoth` (v1.12.0) | Most mature, clean HTML/Markdown output, customizable style mapping, zero native deps |
| **Markdown parsing** | `unified` + `remark-parse` + `remark-gfm` | Already in project, AST-based, perfect for structural extraction |
| **Plain text parsing** | Custom parser (no library) | Simple enough, just string parsing with conventions |
| **HTML → structure** | `rehype-parse` + `unist-util-visit` | Parse mammoth's HTML output into traversable AST |
| **File upload** | Next.js native `request.formData()` | Built-in, no extra dependencies needed |

### Recommended Pipeline

```
Upload (.docx/.md/.txt)
  │
  ├─ .docx → mammoth.convertToMarkdown() → Markdown string
  ├─ .md   → read as UTF-8 string        → Markdown string
  ├─ .txt  → custom parser               → ParsedDocument (direct)
  │
  ▼
Markdown string
  │
  ▼
unified().use(remarkParse).use(remarkGfm).parse()
  │
  ▼
mdast (Markdown AST)
  │
  ▼
Custom AST visitor → extracts title, sections, code, callouts, quiz
  │
  ▼
ParsedDocument (structured JSON)
  │
  ▼
Validation → warnings/errors
  │
  ▼
Store / Preview / Convert to MDX
```

### Packages to Install

```bash
npm install mammoth unified remark-parse unist-util-visit
# remark-gfm already installed
# @types packages if needed:
npm install -D @types/unist
```

### Key Considerations

1. **mammoth → Markdown** is the cleanest pipeline for .docx because it normalizes Word formatting into standard Markdown, which can then go through the same remark pipeline as .md uploads.

2. **Document Format Guide is critical** — without clear conventions, auto-parsing will produce inconsistent results. The guide should be prominently shown in the admin upload UI.

3. **Validation with helpful errors** — when parsing fails or produces unexpected structure, give authors actionable feedback ("Missing H2 section headers", "Quiz section has no correct answer marked", etc.).

4. **Preview before save** — after parsing, show the admin a preview of how the lesson will look, with the structured breakdown visible, before committing.

---

## Sources & References

- [mammoth.js GitHub](https://github.com/mwilliamson/mammoth.js) — 3.7k+ stars, BSD-2-Clause
- [mammoth npm](https://www.npmjs.com/package/mammoth) — v1.12.0, March 2026
- [officeparser GitHub](https://github.com/harshankur/officeParser) — AST-based office file parsing
- [officeparser npm](https://www.npmjs.com/package/officeparser) — v5.2.2, January 2026
- [remark (unified)](https://github.com/remarkjs/remark) — Markdown processor with plugins
- [remark-parse npm](https://www.npmjs.com/package/remark-parse) — v11.0.0
- [Unstructured-ish DOCX Parsing in TypeScript/NodeJS](https://nguyenhuythanh.com/posts/unstructured-ish-docx-parsing/) — April 2025, low-level approach
- [Next.js Route Handlers docs](https://nextjs.org/docs/app/api-reference/file-conventions/route) — File upload via formData
- [markdown-it npm](https://www.npmjs.com/package/markdown-it) — Alternative markdown parser (not recommended for this project)
