---
name: content-worker
description: Writes concise, practical MDX lesson content with quizzes for the Droid Learning Center
---

# Content Worker

NOTE: Startup and cleanup are handled by `worker-base`. This skill defines the WORK PROCEDURE.

## When to Use This Skill

Use for features that involve:
- Writing short, practical lesson content in MDX format (200-500 words)
- Creating quiz questions that test actionable knowledge
- Defining track and lesson metadata (tracks.ts)
- Ensuring content accuracy against Factory documentation
- Maintaining a concise, direct tone — no filler, no marketing

## Work Procedure

### 1. Understand the Feature
- Read the feature's `description`, `expectedBehavior`, and `verificationSteps` in features.json
- Read `AGENTS.md` for content guidelines and conventions
- Read `.factory/library/content-guidelines.md` for tone, terminology, and structure rules
- Read `.factory/library/factory-features.md` for accurate Factory product information
- Read existing lessons in `src/content/` to maintain consistency with established patterns

### 2. Research the Topic
- For each lesson, fetch the relevant Factory documentation page(s) using FetchUrl
- Extract key workflows, commands, and practical steps
- Focus on what the developer needs to DO, not background theory
- Document key facts in notes before writing

### 3. Write the Lesson Content
- Create the MDX file in `src/content/{track-slug}/{lesson-slug}.mdx`
- Follow this EXACT structure for every lesson:

  1. **H1 Title**
  2. **`<VideoPlaceholder />`** — immediately after the title, always
  3. **Brief intro** (1-2 sentences): What this lesson covers. No filler ("In this lesson we'll explore..."). Just state the point.
  4. **Core practical content** (150-350 words): Step-by-step how-to. Code blocks, commands, concrete actions. Organized into 2-3 short concept sections with H2 headings.
  5. **2-4 Quizzes**: Embed a `<Quiz>` after each concept section it tests. Spread throughout the lesson.
  6. **Summary**: 3-5 bullet points max. Action-oriented takeaways.

- Target **200-500 words** per lesson (ideally ~300 maximum, excluding MDX component markup)
- Every sentence must teach something actionable. Cut anything that doesn't.

#### Content Philosophy
- This content supplements a developer using Droid for the first time
- Practical, action-oriented, hands-on
- NO marketing language ("Factory's powerful AI...", "revolutionary workflow...")
- NO filler intros ("In this lesson, we'll explore...", "Let's dive into...")
- NO lengthy enterprise context padding
- If a sentence doesn't help the reader DO something, delete it

#### Example MDX Structure
```mdx
# Installing Droid

<VideoPlaceholder />

Install Droid from your terminal with a single command.

## Install via curl

Run this in your terminal:

```bash
curl -fsSL https://factory.ai/install | sh
```

Or install via npm:

```bash
npm install -g @anthropic/droid
```

<Quiz
  question="Which command installs Droid via curl?"
  options={[
    "npm install droid",
    "curl -fsSL https://factory.ai/install | sh",
    "brew install droid",
    "pip install droid"
  ]}
  correctIndex={1}
  explanation="The official install command uses curl to download and run the installer from factory.ai."
/>

## Verify the Installation

After installing, verify it works:

```bash
droid --version
```

You should see a version number like `1.x.x`.

<Quiz
  question="How do you verify Droid is installed correctly?"
  options={[
    "Open the Factory website",
    "Run droid --version in your terminal",
    "Check your Applications folder",
    "Run npm list -g"
  ]}
  correctIndex={1}
  explanation="Running droid --version confirms the CLI is installed and shows the current version."
/>

## Summary

- Install Droid via curl or npm
- Verify with `droid --version`
- You're ready to start your first session
```

### 4. Interactive Elements

**REQUIRED (every lesson):**
- **`<VideoPlaceholder />`** — exactly 1, immediately after the H1 title
- **`<Quiz>`** — 2-4 per lesson, embedded after each concept section

**OPTIONAL (use sparingly, only when genuinely useful):**
- `<CalloutBox type="tip|warning|info|try">` — for critical warnings or essential tips only
- `<ExpandableExample>` — only for content that would disrupt flow but is valuable as a reference
- `<CodeBlock>` — only when inline fenced code blocks aren't sufficient

Do NOT pad lessons with unnecessary components. If a CalloutBox doesn't add real value, leave it out.

### 5. Quiz Design Guidelines
- Test **practical knowledge**: "What command does X?" not "What is the philosophy behind X?"
- Place each quiz immediately after the section it tests
- 3-4 answer options per question
- Exactly 1 correct answer
- Wrong answers should be plausible (common misconceptions or adjacent commands)
- Keep question text short and direct
- Example quiz format in MDX:
```mdx
<Quiz
  question="What shortcut switches Droid between modes?"
  options={[
    "Ctrl+M",
    "Ctrl+Shift+P",
    "Tab",
    "Esc"
  ]}
  correctIndex={0}
  explanation="Ctrl+M toggles between Droid's interactive and autonomous modes."
/>
```

### 6. Content Quality Checks
- **Word count**: Verify 200-500 words (use `wc -w` on the raw file, subtract ~10% for markup). Target ~300.
- **Quizzes**: Verify 2-4 `<Quiz>` components are present, spread throughout the lesson
- **VideoPlaceholder**: Verify exactly 1 `<VideoPlaceholder />` immediately after the H1 title
- **No placeholders**: Zero instances of "TODO", "TBD", "coming soon", "lorem ipsum"
- **No filler**: Zero marketing phrases, zero padding intros, zero enterprise context blocks
- **Terminology**: Use "Droid" consistently (not "bot" or "agent"), "Factory" (not "the platform")
- **Accuracy**: Cross-reference technical claims with Factory docs. No fabricated features.
- **Actionability**: Every paragraph teaches the reader to DO something

### 7. Update Track Metadata
- Ensure `src/content/tracks.ts` has correct metadata for each new lesson:
  - slug, title, description, duration (estimated reading time — most lessons 2-4 min)
  - Track association and order within track
- If this is the first content for a track, create the track entry too

### 8. Verify
- Run `npx next build` — build must succeed (MDX compilation works)
- Run `npx tsc --noEmit` — zero TypeScript errors
- Start dev server and verify in agent-browser:
  - Lesson page loads with correct content
  - All interactive elements render and function
  - Code blocks have syntax highlighting
  - No console errors
- Word count check: `wc -w` on the MDX file (target 200-500, subtract ~10% for markup)

### 9. Update Shared State
- Add any content patterns or conventions discovered to `.factory/library/content-guidelines.md`

## Example Handoff

```json
{
  "salientSummary": "Wrote Track 1 Lesson 2 'Installing Droid' (280 words). Includes 2 Quizzes (install command, version check), 1 VideoPlaceholder. Built successfully and verified in browser.",
  "whatWasImplemented": "src/content/track-1/installing-droid.mdx — Concise lesson covering curl and npm install methods, verification step. Updated src/content/tracks.ts with lesson metadata.",
  "whatWasLeftUndone": "",
  "verification": {
    "commandsRun": [
      { "command": "wc -w src/content/track-1/installing-droid.mdx", "exitCode": 0, "observation": "310 words (raw including markup, ~280 content)" },
      { "command": "npx next build", "exitCode": 0, "observation": "Build succeeded, MDX compiled correctly" },
      { "command": "npx tsc --noEmit", "exitCode": 0, "observation": "Zero type errors" },
      { "command": "grep -ci 'todo\\|placeholder text\\|coming soon\\|lorem' src/content/track-1/installing-droid.mdx", "exitCode": 1, "observation": "Zero placeholder text found" }
    ],
    "interactiveChecks": [
      { "action": "Opened lesson in agent-browser", "observed": "Content renders with correct formatting. VideoPlaceholder at top." },
      { "action": "Tested Quiz components", "observed": "2 quizzes render with options. Correct/incorrect feedback works." }
    ]
  },
  "tests": {
    "added": []
  },
  "discoveredIssues": []
}
```

## When to Return to Orchestrator

- Interactive components (Quiz, VideoPlaceholder) are not yet built — need platform-worker first
- MDX pipeline is not configured (build fails on MDX import)
- Track/lesson routing is not set up
- Factory documentation is unavailable for fact-checking
- Content guidelines are ambiguous or conflicting
