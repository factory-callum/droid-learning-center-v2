# Architecture

Architectural decisions, patterns, and conventions for the Droid Learning Center.

**What belongs here:** Tech stack decisions, file structure, component patterns, routing conventions.

---

## Tech Stack
- **Next.js 16** (App Router, React 19)
- **TypeScript 5** (strict mode)
- **Tailwind CSS 4** via `@tailwindcss/postcss` (CSS-first config, no tailwind.config.js)
- **MDX** via `@next/mdx` with rehype-pretty-code (shiki), rehype-slug, remark-gfm
- **Vitest** + React Testing Library for component tests
- **Geist** + **Geist Mono** fonts via `next/font/google`

## Project Structure
```
src/
├── app/                  # Next.js App Router pages
│   ├── layout.tsx        # Root layout with fonts, providers, header, footer
│   ├── page.tsx          # Landing page (/)
│   ├── globals.css       # Tailwind + custom CSS properties + prose styles
│   ├── tracks/
│   │   ├── page.tsx      # Track listing (/tracks)
│   │   └── [track]/
│   │       └── [lesson]/
│   │           └── page.tsx  # Lesson page
│   ├── login/
│   │   └── page.tsx      # Login page
│   ├── profile/
│   │   └── page.tsx      # Profile page
│   └── not-found.tsx     # Custom 404
├── components/           # Reusable React components
│   ├── Header.tsx
│   ├── Footer.tsx
│   ├── LessonSidebar.tsx
│   ├── LessonView.tsx
│   ├── TrackCard.tsx
│   ├── ProgressBar.tsx
│   ├── Badge.tsx
│   ├── LoginGate.tsx
│   ├── Quiz.tsx
│   ├── ExpandableExample.tsx
│   ├── CalloutBox.tsx
│   └── CodeBlock.tsx
├── content/              # MDX lesson content + track definitions
│   ├── tracks.ts         # Track/lesson metadata and ordering
│   ├── getting-started/       # Track 1 lessons
│   ├── project-setup/         # Track 2 lessons
│   ├── workflow-optimization/ # Track 3 lessons
│   ├── advanced-configuration/ # Track 4 lessons
│   └── scaling-up/            # Track 5 lessons
└── lib/                  # Utilities
    ├── auth.tsx          # Auth context + localStorage
    ├── progress.ts       # Progress tracking + localStorage
    ├── lessons.ts        # MDX dynamic imports + path utilities
    └── badges.ts         # Badge computation logic
```

## Conventions
- Server Components by default; `"use client"` only for interactive/state components
- All client state via localStorage (no database, no server-side auth)
- Path alias: `@/*` maps to `./src/*`
- Static generation via `generateStaticParams()` for all lesson pages
- Tests co-located or in `__tests__/` directories
