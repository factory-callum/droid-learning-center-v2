# Content Guidelines

Writing guidelines for Droid Learning Center lesson content.

---

## Content Philosophy
Be ruthless about what to include. Every sentence should teach something actionable. If a sentence is marketing ("Factory's powerful AI capabilities enable...") or filler ("In this lesson, we'll explore..."), cut it. Start with the thing the user needs to do.

Each lesson is a focused, practical micro-lesson — a supplement for a hands-on developer walking through using Droid for the first time. They want to know HOW to use Droid effectively, not read an essay about why Factory exists.

## Tone & Voice
- **Professional, practical, and action-oriented** — direct how-to guidance, not marketing copy
- **Second person** — "You can configure..." not "We'll configure..." or "Users should..."
- **Confident and direct** — "Use AGENTS.md to..." not "You might want to consider using..."
- **NO**: Marketing language, "enterprise context" padding, lengthy introductions
- **NO**: "Hey!", "awesome", "super cool", "guys", emoji, exclamation marks in headers
- **NO**: Filler phrases like "In this lesson, we'll explore..." — just start teaching

## Terminology (Consistent Usage)
- **Droid** — The AI coding agent (capital D). Not "bot", "agent", "assistant"
- **Factory** — The company/platform (capital F). Not "the platform" without context
- **Session** — A single Droid interaction in the terminal
- **Slash commands** — Commands prefixed with `/` (e.g., `/review`, `/model`)
- **AGENTS.md** — Always in code formatting and uppercase
- **Spec Mode** — Capitalize both words
- **Auto-Run** — Hyphenated, capitalize both

## Word Count
- Target: **200-500 words** per lesson (ideally ~300 maximum)
- Content only, excluding MDX markup
- If you're over 500 words, you're padding — cut something

## Lesson Structure
1. **VideoPlaceholder** at the top (for future video embedding)
2. **Brief intro** (1-2 sentences max) — what this lesson covers
3. **Core content** (150-350 words) — the practical how-to
4. **Quizzes** (2-4) — embedded throughout after the sections they test, not bunched at end
5. **Summary** — 3-5 bullet points max

## Interactive Elements Per Lesson

### Required
- **VideoPlaceholder**: 1 at top of every lesson
- **Quizzes**: 2-4 per lesson, testing practical understanding

### Optional (use sparingly — only when genuinely useful)
- **CalloutBox**: Only when there's a real tip or warning worth highlighting — not for padding
- **ExpandableExample**: Only when showing a real Droid session adds genuine value
- **CodeBlock**: When showing actual commands or config (always specify language: ```bash, ```typescript, etc.)

Do NOT pad lessons with unnecessary CalloutBoxes or ExpandableExamples just to hit a count. If it doesn't teach something, cut it.

## Quiz Guidelines
- 3-4 options per quiz, 1 correct answer
- Test practical knowledge: "What keyboard shortcut switches modes?" — not "What is the philosophy behind..."
- Place each quiz after the section it tests, not all at the end
- Options should be plausible — avoid obviously wrong answers

## Tables
- Optional, not required
- Only include when genuinely comparing things (commands, options, feature differences, etc.)

## Accuracy
- All technical claims must be verifiable against Factory docs (docs.factory.ai)
- When describing features, reference the correct slash commands, keyboard shortcuts, and configuration paths
- Do not fabricate features or capabilities that don't exist
