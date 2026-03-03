---
name: content-worker
description: Writes educational MDX lesson content with interactive elements for the Droid Learning Center
---

# Content Worker

NOTE: Startup and cleanup are handled by `worker-base`. This skill defines the WORK PROCEDURE.

## When to Use This Skill

Use for features that involve:
- Writing educational lesson content in MDX format
- Creating quiz questions, expandable examples, and callout boxes within lessons
- Defining track and lesson metadata (tracks.ts)
- Ensuring content accuracy against Factory documentation
- Maintaining enterprise-appropriate tone and consistent terminology

## Work Procedure

### 1. Understand the Feature
- Read the feature's `description`, `expectedBehavior`, and `verificationSteps` in features.json
- Read `AGENTS.md` for content guidelines and conventions
- Read `.factory/library/content-guidelines.md` for tone, terminology, and structure rules
- Read `.factory/library/factory-features.md` for accurate Factory product information
- Read existing lessons in `src/content/` to maintain consistency with established patterns

### 2. Research the Topic
- For each lesson, fetch the relevant Factory documentation page(s) using FetchUrl
- Extract key concepts, workflows, examples, and best practices
- Note any enterprise-specific guidance (team workflows, org-level config, compliance)
- Document key facts in notes before writing

### 3. Write the Lesson Content
- Create the MDX file in `src/content/{track-slug}/{lesson-slug}.mdx`
- Follow this structure for every lesson:
  1. **Introduction** (2-3 paragraphs): What is this feature? Why does it matter? Enterprise context.
  2. **Core Concepts** (main body): Detailed explanation with code examples, configuration snippets
  3. **Interactive Elements**: Embed throughout the content:
     - `<Quiz>` — At least 1 per lesson, placed after a major concept section
     - `<ExpandableExample>` — At least 1 per lesson showing realistic Droid session/interaction
     - `<CalloutBox type="tip|warning|info|try">` — 3+ per lesson at natural teaching moments
  4. **Enterprise Considerations** (1-2 paragraphs): Team rollout, org-wide patterns, security
  5. **Summary / Key Takeaways**: Bullet list of main points

- Target 2000-3000 words per lesson (excluding MDX component markup)
- Use professional, enterprise-appropriate language throughout
- Include at least 2 code blocks with language identifiers (```bash, ```typescript, ```yaml, etc.)
- Include at least 1 GFM table where it naturally fits (feature comparisons, command references, etc.)

### 4. Content Quality Checks
- **Word count**: Verify 2000-3000 words (use `wc -w` on the raw text content)
- **Terminology**: Use "Droid" consistently (not "bot" or "agent" without definition), "Factory" (not "the platform")
- **No placeholders**: Zero instances of "TODO", "TBD", "coming soon", "lorem ipsum"
- **Enterprise tone**: No casual language ("Hey!", "super cool", "awesome"). Professional and instructive.
- **Accuracy**: Cross-reference technical claims with Factory docs. No fabricated features.
- **Interactive elements**: Verify at least 1 Quiz + 1 ExpandableExample + 3 CalloutBoxes per lesson

### 5. Quiz Design Guidelines
- Questions should test conceptual understanding, not rote memorization
- 3-4 answer options per question
- Exactly 1 correct answer
- Wrong answers should be plausible (common misconceptions)
- Question text should reference the lesson's content
- Example quiz format in MDX:
```mdx
<Quiz
  question="What is the primary purpose of AGENTS.md?"
  options={[
    "To store API keys and secrets for Droid",
    "To provide project context and conventions so Droid works correctly",
    "To configure which AI model Droid uses",
    "To track Droid usage analytics"
  ]}
  correctIndex={1}
  explanation="AGENTS.md serves as a briefing document that tells Droid about your project's build commands, architecture, conventions, and gotchas."
/>
```

### 6. ExpandableExample Design Guidelines
- Show realistic Droid sessions with actual prompts and responses
- Include "bad vs. good" contrast examples where appropriate
- Show real configuration files, terminal output, and code diffs
- Example format:
```mdx
<ExpandableExample title="See how Droid responds to a well-structured prompt">
**Prompt:**
```
I need to add email validation to the user registration form in src/components/RegisterForm.tsx.
Requirements:
- Validate email format on blur
- Show inline error message below the field
- Use the existing FormError component from src/components/ui/
- Add a test case in RegisterForm.test.tsx
```

**Droid's Response:**
Droid analyzed the existing RegisterForm component, identified the FormError import pattern,
wrote a failing test for email validation, then implemented the validation with proper error display.
The implementation followed the project's existing validation patterns from LoginForm.tsx.
</ExpandableExample>
```

### 7. Update Track Metadata
- Ensure `src/content/tracks.ts` has correct metadata for each new lesson:
  - slug, title, description, duration (estimated reading time)
  - Track association and order within track
- If this is the first content for a track, create the track entry too

### 8. Verify
- Run `npx next build` — build must succeed (MDX compilation works)
- Run `npx tsc --noEmit` — zero TypeScript errors
- Start dev server and verify in agent-browser:
  - Lesson page loads with correct content
  - All interactive elements render and function
  - Code blocks have syntax highlighting
  - Tables render properly
  - No console errors
- Word count check: `wc -w` on the MDX file (rough count, subtract ~10% for markup)

### 9. Update Shared State
- Add any content patterns or conventions discovered to `.factory/library/content-guidelines.md`

## Example Handoff

```json
{
  "salientSummary": "Wrote Track 2 Lesson 1 'AGENTS.md: Your Project Briefing' (2,450 words). Includes 1 Quiz (purpose of AGENTS.md), 2 ExpandableExamples (bad vs good AGENTS.md, real Droid session with AGENTS.md), 4 CalloutBoxes (tip, warning, info, try), 3 code blocks, 1 GFM table. Built successfully and verified in browser.",
  "whatWasImplemented": "src/content/track-2/agents-md.mdx — Full lesson content covering AGENTS.md purpose, structure, discovery hierarchy, common sections, best practices, and enterprise team rollout. Updated src/content/tracks.ts with lesson metadata. Enterprise tone throughout with references to team workflows and org-level patterns.",
  "whatWasLeftUndone": "",
  "verification": {
    "commandsRun": [
      { "command": "wc -w src/content/track-2/agents-md.mdx", "exitCode": 0, "observation": "2,890 words (raw including markup, ~2,450 content)" },
      { "command": "npx next build", "exitCode": 0, "observation": "Build succeeded, MDX compiled correctly" },
      { "command": "npx tsc --noEmit", "exitCode": 0, "observation": "Zero type errors" },
      { "command": "grep -ci 'todo\\|placeholder\\|coming soon\\|lorem' src/content/track-2/agents-md.mdx", "exitCode": 1, "observation": "Zero placeholder text found" }
    ],
    "interactiveChecks": [
      { "action": "Opened lesson in agent-browser", "observed": "Full content renders with proper formatting. Headings, paragraphs, lists all styled correctly." },
      { "action": "Scrolled to Quiz component", "observed": "Quiz renders with 4 options. Selected correct answer, clicked Check — green success feedback." },
      { "action": "Clicked ExpandableExample", "observed": "Expanded smoothly showing realistic Droid session with prompt and response. Code blocks inside have syntax highlighting." },
      { "action": "Inspected CalloutBoxes", "observed": "4 callouts render with distinct styling: green tip, amber warning, blue info, orange try." },
      { "action": "Checked code blocks", "observed": "3 code blocks with syntax highlighting (yaml, bash, markdown). Language labels visible." },
      { "action": "Checked GFM table", "observed": "AGENTS.md sections comparison table renders as HTML table with headers and rows." }
    ]
  },
  "tests": {
    "added": []
  },
  "discoveredIssues": []
}
```

## When to Return to Orchestrator

- Interactive components (Quiz, ExpandableExample, CalloutBox) are not yet built — need platform-worker first
- MDX pipeline is not configured (build fails on MDX import)
- Track/lesson routing is not set up
- Factory documentation is unavailable for fact-checking
- Content guidelines are ambiguous or conflicting
