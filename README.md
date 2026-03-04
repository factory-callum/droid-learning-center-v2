# Droid Learning Center

A standalone web application that teaches developers how to use Factory's AI coding agent, Droid. The Learning Center provides 15 interactive lessons across 5 structured tracks, progressing from fundamentals to advanced multi-agent orchestration.

## Tech Stack

- **Framework:** Next.js 16 with App Router
- **UI:** React 19, Tailwind CSS 4
- **Content:** MDX with remark-gfm, rehype-pretty-code (Shiki)
- **Language:** TypeScript 5
- **Testing:** Vitest, React Testing Library, jsdom

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Setup

```bash
git clone <repository-url>
cd droid-learning-center-v2
npm install
npm run dev
```

The application runs at `http://localhost:3100`.

## Project Structure

```
src/
├── app/                  # Next.js App Router pages and layouts
│   ├── layout.tsx        # Root layout with AuthProvider
│   ├── page.tsx          # Landing page
│   ├── login/            # Authentication page
│   ├── profile/          # User profile and badges
│   └── tracks/           # Track and lesson routes
├── components/           # Reusable UI components
│   ├── Badge.tsx         # Track completion badges
│   ├── CalloutBox.tsx    # Info/warning/tip callouts
│   ├── CodeBlock.tsx     # Syntax-highlighted code blocks
│   ├── CompletionToggle.tsx
│   ├── ExpandableExample.tsx
│   ├── Header.tsx        # Global navigation header
│   ├── LessonSidebar.tsx # Lesson navigation sidebar
│   ├── LessonView.tsx    # Lesson content renderer
│   ├── Quiz.tsx          # Interactive quiz component
│   └── ...
├── content/              # Learning content and data
│   ├── tracks.ts         # Track and lesson definitions
│   ├── getting-started/  # Track 1 MDX lessons
│   ├── project-setup/    # Track 2 MDX lessons
│   ├── workflow-optimization/  # Track 3 MDX lessons
│   ├── advanced-configuration/ # Track 4 MDX lessons
│   └── scaling-up/       # Track 5 MDX lessons
├── lib/                  # Core utilities
│   ├── auth.tsx          # Client-side auth context (localStorage)
│   ├── progress.ts       # Lesson progress tracking
│   ├── badges.ts         # Badge and certification logic
│   └── lessons.ts        # Lesson content loading helpers
└── types/                # Shared TypeScript type definitions
```

## Learning Tracks

The curriculum is organized into 5 tracks with 15 lessons total.

**Track 1 -- Getting Started** (3 lessons, free)
Fundamentals of Factory and Droid, from installation through first session and effective prompting patterns.

**Track 2 -- Project Setup** (3 lessons, free)
Project configuration for AI-assisted development, including AGENTS.md authoring, code review, and model selection.

**Track 3 -- Workflow Optimization** (3 lessons, requires login)
Power-user workflows covering specification mode, auto-run, and combined productivity techniques.

**Track 4 -- Advanced Configuration** (4 lessons, requires login)
Extending Droid with MCP integrations, custom droids, skills, and lifecycle hooks.

**Track 5 -- Scaling Up** (2 lessons, requires login)
Large-scale feature implementation and multi-agent mission orchestration for enterprise projects.

## Features

- **Interactive quizzes** embedded in lessons with immediate feedback
- **Expandable examples** for supplementary code and configuration samples
- **Progress tracking** persisted to localStorage with per-track and overall completion
- **Badge system** awarding track-specific badges and a "Droid Whisperer" certification for full completion
- **Syntax-highlighted code blocks** powered by Shiki via rehype-pretty-code
- **Client-side authentication** gating advanced tracks (Tracks 3--5) behind login
- **Responsive design** with a collapsible lesson sidebar

## Development

```bash
# Start development server (port 3100)
npm run dev

# Production build
npm run build

# Start production server
npm start

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Lint
npm run lint

# Type check
npm run typecheck
```

## Design System

The application uses the Factory brand identity with a dark-first theme.

- **Accent:** Factory Orange (`#EF6F2E`, `#EE6018`, `#D15010`)
- **Base:** Near-black backgrounds (`#020202`, `#101010`) with light text (`#EEEEEE`, `#FAFAFA`)
- **Neutral scale:** Warm grays from `#D6D3D2` to `#1F1D1C`
- **Semantic colors:** Success green, error red, info blue, warning amber

All design tokens are defined as CSS custom properties in `src/app/globals.css`.
