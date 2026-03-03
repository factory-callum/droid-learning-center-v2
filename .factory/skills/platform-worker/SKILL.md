---
name: platform-worker
description: Builds Next.js infrastructure, components, design system, pages, and testing for the Droid Learning Center
---

# Platform Worker

NOTE: Startup and cleanup are handled by `worker-base`. This skill defines the WORK PROCEDURE.

## When to Use This Skill

Use for features that involve:
- Next.js project setup, configuration, and build pipeline
- React component creation (design system, layout, interactive)
- Page creation (landing, tracks, lesson template, profile, login, 404)
- MDX pipeline configuration (rehype, remark plugins)
- Auth and progress tracking systems (localStorage)
- Badge/certification logic
- Vitest test setup and component tests
- CSS/Tailwind styling and responsive design
- Routing and navigation

## Work Procedure

### 1. Understand the Feature
- Read the feature's `description`, `expectedBehavior`, and `verificationSteps` in features.json
- Read `AGENTS.md` for mission boundaries and conventions
- Read `.factory/services.yaml` for commands and services
- Read `.factory/library/` for accumulated knowledge (especially `architecture.md` and `environment.md`)

### 2. Plan Before Coding
- Identify all files to create/modify
- Check if any dependencies need installing (use `npm install` from services.yaml)
- If creating new components, decide the file structure within `src/`

### 3. Write Tests First (TDD)
- For every component or utility, write Vitest tests FIRST
- Use React Testing Library for component tests
- Tests should cover: rendering, user interactions, edge cases, accessibility attributes
- Run tests to confirm they FAIL (red phase)
- Example test locations: `src/__tests__/`, `src/components/__tests__/`, co-located `*.test.tsx`

### 4. Implement
- Create the component/page/utility to make tests pass
- Follow the Factory brand design system (see `.factory/library/design-system.md`)
- Use Tailwind CSS 4 with the project's CSS custom properties
- Ensure TypeScript types are explicit (no `any`)
- Use App Router conventions (server components by default, `"use client"` only when needed)

### 5. Verify Thoroughly
- Run `npx vitest run` — all tests must pass
- Run `npx tsc --noEmit` — zero TypeScript errors
- Run `npx eslint .` — zero lint errors
- Run `npx next build` — build succeeds
- Start dev server and manually verify with `curl` or agent-browser:
  - Check that pages render correctly
  - Test interactive elements (click, type, toggle)
  - Verify responsive behavior at 375px, 768px, 1440px
  - Check for console errors

### 6. Update Shared State
- If you discover architectural patterns or conventions, add to `.factory/library/architecture.md`
- If you discover environment quirks, add to `.factory/library/environment.md`

## Example Handoff

```json
{
  "salientSummary": "Built the Quiz interactive component with single-select, check/reset, correct/incorrect feedback, and keyboard accessibility. Ran vitest (6 tests passing), tsc clean, lint clean, and verified in browser at 375px/768px/1440px viewports.",
  "whatWasImplemented": "src/components/Quiz.tsx — Quiz component with QuizOption sub-component. Supports single-select, Check Answer with correct/incorrect feedback, Reset to initial state. Uses aria-live for screen reader feedback. Styled with Factory brand colors (orange accent for correct, warm red for incorrect). Keyboard navigable (Tab + Enter/Space). Responsive layout.",
  "whatWasLeftUndone": "",
  "verification": {
    "commandsRun": [
      { "command": "npx vitest run", "exitCode": 0, "observation": "6 tests passing (Quiz render, selection, correct feedback, incorrect feedback, reset, keyboard)" },
      { "command": "npx tsc --noEmit", "exitCode": 0, "observation": "Zero type errors" },
      { "command": "npx eslint .", "exitCode": 0, "observation": "Zero lint errors" },
      { "command": "npx next build", "exitCode": 0, "observation": "Build succeeded, 15 pages generated" }
    ],
    "interactiveChecks": [
      { "action": "Opened lesson page with Quiz in agent-browser at 1440px", "observed": "Quiz renders with question, 3 options, Check button. Options have visible focus rings on Tab." },
      { "action": "Selected wrong answer + Check", "observed": "Red error styling, 'Not quite' message, option highlighted red" },
      { "action": "Clicked Reset", "observed": "All styling cleared, back to initial state" },
      { "action": "Resized to 375px", "observed": "Quiz options stack vertically, Check/Reset buttons full-width, readable" }
    ]
  },
  "tests": {
    "added": [
      {
        "file": "src/components/__tests__/Quiz.test.tsx",
        "cases": [
          { "name": "renders question and options", "verifies": "Quiz displays question text and all option labels" },
          { "name": "single selection behavior", "verifies": "Only one option selected at a time" },
          { "name": "correct answer feedback", "verifies": "Success styling and message on correct answer" },
          { "name": "incorrect answer feedback", "verifies": "Error styling and message on wrong answer" },
          { "name": "reset clears state", "verifies": "Reset returns to initial state" },
          { "name": "keyboard accessible", "verifies": "Can complete quiz flow with keyboard only" }
        ]
      }
    ]
  },
  "discoveredIssues": []
}
```

## When to Return to Orchestrator

- Feature requires content writing (MDX lessons) — that's the content-worker's job
- A dependency is missing and `npm install` fails
- Build or TypeScript errors in code not written by this worker (pre-existing issues)
- Requirements are ambiguous or contradictory in the feature description
- Feature depends on another feature's code that doesn't exist yet
