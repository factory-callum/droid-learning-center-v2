# Content Guidelines

Writing guidelines for Droid Learning Center lesson content.

---

## Tone & Voice
- **Professional and instructive** — enterprise-appropriate, not casual blog
- **Second person** — "You can configure..." not "We'll configure..." or "Users should..."
- **Confident and direct** — "Use AGENTS.md to..." not "You might want to consider using..."
- **Enterprise-leaning** — Reference team workflows, org-wide patterns, CI/CD, compliance
- **NO**: "Hey!", "awesome", "super cool", "guys", emoji, exclamation marks in headers

## Terminology (Consistent Usage)
- **Droid** — The AI coding agent (capital D). Not "bot", "agent", "assistant"
- **Factory** — The company/platform (capital F). Not "the platform" without context
- **Session** — A single Droid interaction in the terminal
- **Slash commands** — Commands prefixed with `/` (e.g., `/review`, `/model`)
- **AGENTS.md** — Always in code formatting and uppercase
- **Spec Mode** — Capitalize both words
- **Auto-Run** — Hyphenated, capitalize both

## Lesson Structure
1. **Introduction** (2-3 paragraphs): What, why, enterprise context
2. **Core Concepts** (main body): Detailed explanations with examples
3. **Interactive Elements**: Embedded throughout, not bunched at end
4. **Enterprise Considerations** (1-2 paragraphs): Team/org patterns
5. **Summary / Key Takeaways**: Bullet list

## Interactive Elements Per Lesson
- **Minimum**: 1 Quiz + 1 ExpandableExample + 3 CalloutBoxes
- **Quizzes**: Test understanding, 3-4 plausible options, 1 correct
- **ExpandableExamples**: Realistic Droid sessions, bad vs good contrasts
- **CalloutBoxes**: tip (green), warning (amber), info (blue), try (orange)

## Code Blocks
- Always specify language: ```bash, ```typescript, ```yaml, ```json, ```markdown
- Use realistic, enterprise-relevant examples (not "hello world")
- Include at least 2 code blocks per lesson

## Tables
- Include at least 1 GFM table per lesson (command references, feature comparisons, etc.)

## Word Count
- Target: 2000-3000 words per lesson (content only, excluding MDX markup)

## Accuracy
- All technical claims must be verifiable against Factory docs (docs.factory.ai)
- When describing features, reference the correct slash commands, keyboard shortcuts, and configuration paths
- Do not fabricate features or capabilities that don't exist
