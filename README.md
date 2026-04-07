# Droid Learning Center

A standalone web application that teaches developers how to use Factory's AI coding agent, Droid. The Learning Center provides 27 interactive micro-lessons across 5 structured tracks, progressing from fundamentals to advanced multi-agent orchestration. Each lesson is 200-500 words of short, practical content with 2-4 quizzes and a video placeholder for future video embedding.

The application includes a full CMS backend powered by SQLite and Drizzle ORM, with an admin dashboard for managing content, uploading new lessons from documents, and publishing/unpublishing tracks and lessons.

## Tech Stack

- **Framework:** Next.js 16 with App Router
- **UI:** React 19, Tailwind CSS 4
- **Database:** SQLite via better-sqlite3, Drizzle ORM
- **Content:** MDX with remark-gfm, rehype-pretty-code (Shiki); database-served lessons
- **Document Parsing:** mammoth (`.docx`), plus custom `.txt` and `.md` parsers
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

# Initialize the database and seed the 27 original lessons
npm run db:seed

npm run dev
```

The application runs at `http://localhost:3100`.

The `db:seed` command creates the SQLite database and populates it with the default tracks, lessons, quizzes, and an admin user. The database file is stored locally and does not require an external server.

## Project Structure

```
src/
├── app/                        # Next.js App Router pages and layouts
│   ├── layout.tsx              # Root layout with AuthProvider
│   ├── page.tsx                # Landing page
│   ├── login/                  # Authentication page
│   ├── profile/                # User profile and badges
│   ├── tracks/                 # Track and lesson routes
│   ├── admin/                  # Admin dashboard
│   │   ├── page.tsx            # Admin overview / content management
│   │   ├── layout.tsx          # Admin layout with navigation
│   │   ├── upload/             # Document upload (docx/txt/md → lesson)
│   │   ├── format-guide/       # Content formatting reference
│   │   ├── tracks/             # Track management (CRUD, publish/unpublish)
│   │   └── lessons/            # Lesson management (CRUD, publish/unpublish)
│   └── api/                    # API routes
│       ├── auth/               # Auth endpoints (login, logout, register, session)
│       ├── admin/              # Admin API (content CRUD, upload, publish)
│       ├── tracks/             # Public track data
│       ├── lessons/            # Public lesson data
│       ├── progress/           # User progress endpoints
│       ├── badges/             # Badge and certification endpoints
│       └── stats/              # Site-wide statistics
├── components/                 # Reusable UI components
│   ├── Badge.tsx               # Track completion badges
│   ├── CalloutBox.tsx          # Info/warning/tip callouts
│   ├── CodeBlock.tsx           # Syntax-highlighted code blocks
│   ├── CompletionToggle.tsx
│   ├── ExpandableExample.tsx
│   ├── Header.tsx              # Global navigation header
│   ├── LessonSidebar.tsx       # Lesson navigation sidebar
│   ├── LessonView.tsx          # Lesson content renderer
│   ├── Quiz.tsx                # Interactive quiz component
│   └── ...
├── content/                    # Static learning content and track definitions
│   ├── tracks.ts               # Track and lesson definitions (seed source)
│   ├── getting-started/        # Track 1 MDX lessons
│   ├── project-setup/          # Track 2 MDX lessons
│   ├── workflow-optimization/  # Track 3 MDX lessons
│   ├── advanced-configuration/ # Track 4 MDX lessons
│   └── scaling-up/             # Track 5 MDX lessons
├── db/                         # Database layer
│   ├── index.ts                # Drizzle client initialization
│   ├── schema.ts               # Schema barrel export
│   ├── seed.ts                 # Database seeding script
│   └── schema/                 # Drizzle table schemas
│       ├── users.ts            # Users table
│       ├── sessions.ts         # Auth sessions table
│       ├── tracks.ts           # Tracks table
│       ├── lessons.ts          # Lessons table (content, metadata, publish state)
│       ├── lesson-quizzes.ts   # Quizzes table
│       └── progress.ts         # User progress table
├── lib/                        # Core utilities and services
│   ├── auth.tsx                # Auth context (database-backed sessions)
│   ├── auth-middleware.ts      # Server-side auth middleware
│   ├── content-service.ts      # Content service (DB reads/writes for lessons)
│   ├── progress.ts             # Lesson progress tracking (database-backed)
│   ├── badges.ts               # Badge and certification logic (database-backed)
│   ├── lessons.ts              # Lesson content loading helpers
│   ├── highlight.ts            # Syntax highlighting utilities
│   └── parser/                 # Document-to-lesson parsers
│       ├── index.ts            # Parser entry point
│       ├── types.ts            # Parser type definitions
│       ├── parseDocx.ts        # .docx parser (via mammoth)
│       ├── parseTxt.ts         # .txt parser
│       ├── parseMarkdown.ts    # .md parser
│       └── sanitize.ts         # Content sanitization
└── types/                      # Shared TypeScript type definitions
```

## Learning Tracks

The curriculum is organized into 5 tracks with 27 lessons total.

**Track 1 -- First Session** (6 lessons, free)
Getting up and running with Droid: Installing Droid, Login & UI Tour, Your First Command, Keyboard Shortcuts, Settings & Preferences, Slash Commands.

**Track 2 -- Project Setup** (5 lessons, free)
Project configuration for AI-assisted development: AGENTS.md, Choosing Models, Reasoning Effort, IDE Plugin, Code Review.

**Track 3 -- Daily Workflow** (6 lessons, requires login)
Core day-to-day techniques: Effective Prompting, Context Management, Specification Mode, Auto-Run, Working with Tests, Debugging with Droid.

**Track 4 -- Customization & Automation** (5 lessons, requires login)
Extending Droid to fit your workflow: Custom Droids, Skills, Hooks, Headless Droid, MCP Basics.

**Track 5 -- Scaling Up** (5 lessons, requires login)
Tackling large-scale work: Agent Readiness, Large Features, Multi-Phase Implementation, Missions Overview, Mission Control.

## Features

### Learning Experience
- **Quiz-heavy interactive format** with 2-4 quizzes per lesson for active learning
- **VideoPlaceholder component** for future video content embedding alongside each lesson
- **Expandable examples** for supplementary code and configuration samples
- **Syntax-highlighted code blocks** powered by Shiki via rehype-pretty-code
- **Responsive design** with a collapsible lesson sidebar

### User Accounts & Progress
- **Database-backed authentication** with server-side sessions (SQLite)
- **Progress tracking** persisted to the database with per-track and overall completion
- **Badge system** awarding track-specific badges and a "Droid Whisperer" certification for full completion
- **Login-gated tracks** (Tracks 3--5) behind authentication

### Content Management (Admin)
- **Admin dashboard** at `/admin` for managing all tracks and lessons
- **Document upload** at `/admin/upload` — upload `.docx`, `.txt`, or `.md` files that are auto-parsed into structured lessons with quizzes
- **Track management** at `/admin/tracks` — create, edit, reorder, publish/unpublish tracks
- **Lesson management** at `/admin/lessons` — create, edit, publish/unpublish individual lessons
- **Format guide** at `/admin/format-guide` — reference for document formatting conventions
- **Content served from database** — lessons stored in SQLite, editable without redeployment
- **REST API** under `/api/` for all data operations (auth, content, progress, badges)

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

### Database Commands

```bash
# Seed the database with 27 default lessons and an admin user
npm run db:seed
```

The SQLite database is stored as a local file and requires no external services. Re-running `db:seed` will re-populate the default content.

## Design System

The application uses the Factory brand identity with a dark-first theme.

- **Accent:** Factory Orange (`#EF6F2E`, `#EE6018`, `#D15010`)
- **Base:** Near-black backgrounds (`#020202`, `#101010`) with light text (`#EEEEEE`, `#FAFAFA`)
- **Neutral scale:** Warm grays from `#D6D3D2` to `#1F1D1C`
- **Semantic colors:** Success green, error red, info blue, warning amber

All design tokens are defined as CSS custom properties in `src/app/globals.css`.
