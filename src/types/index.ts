/** Represents a learning track containing multiple lessons. */
export interface Track {
  /** Unique identifier for the track. */
  id: string;
  /** URL-friendly slug for routing. */
  slug: string;
  /** Display title of the track. */
  title: string;
  /** Short description of the track's content. */
  description: string;
  /** Number of lessons in this track. */
  lessonCount: number;
  /** Whether this track requires authentication to access. */
  requiresAuth: boolean;
  /** Display order (1-based). */
  order: number;
}

/** Represents a single lesson within a track. */
export interface Lesson {
  /** Unique identifier for the lesson. */
  id: string;
  /** URL-friendly slug for routing. */
  slug: string;
  /** Display title of the lesson. */
  title: string;
  /** Slug of the parent track. */
  trackSlug: string;
  /** Short description of the lesson's content. */
  description: string;
  /** Estimated reading/completion duration (e.g., "15 min"). */
  duration: string;
  /** Display order within the track (1-based). */
  order: number;
}

/** Represents a single quiz question with multiple-choice answers. */
export interface QuizQuestion {
  /** The question text. */
  question: string;
  /** Array of answer option strings. */
  options: string[];
  /** Zero-based index of the correct answer in the options array. */
  correctIndex: number;
  /** Explanation shown after the user checks their answer. */
  explanation: string;
}

// ---------------------------------------------------------------------------
// API-backed types (returned by content service / DB queries)
// ---------------------------------------------------------------------------

/** Track with computed fields from the database. */
export interface ApiTrack {
  /** Database ID. */
  id: number;
  /** URL-friendly slug. */
  slug: string;
  /** Display title. */
  title: string;
  /** Short description. */
  description: string;
  /** Number of published lessons. */
  lessonCount: number;
  /** Whether this track requires authentication. */
  requiresAuth: boolean;
  /** Display order (1-based). */
  order: number;
  /** Total duration in minutes (sum of lesson durations). */
  duration: number;
  /** Slug of the first lesson in the track. */
  firstLessonSlug: string;
}

/** Lesson metadata from the database (without content). */
export interface ApiLesson {
  /** Database ID. */
  id: number;
  /** URL-friendly slug. */
  slug: string;
  /** Display title. */
  title: string;
  /** Short description. */
  description: string;
  /** Duration in minutes. */
  duration: number;
  /** Display order within the track (1-based). */
  order: number;
  /** Publish status. */
  status: string;
}

/** Full lesson data from the database (with content and navigation). */
export interface ApiLessonFull {
  id: number;
  slug: string;
  title: string;
  description: string;
  duration: number;
  order: number;
  status: string;
  /** Structured JSON content blocks. */
  content: ContentBlock[];
  /** Quiz questions for this lesson. */
  quizzes: QuizQuestion[];
  /** Track metadata. */
  track: {
    id: number;
    slug: string;
    title: string;
    requiresAuth: boolean;
  };
  /** Previous lesson in the track, or null if first. */
  prevLesson: { slug: string; title: string } | null;
  /** Next lesson in the track, or null if last. */
  nextLesson: { slug: string; title: string } | null;
}

/** Track with its lessons for sidebar navigation. */
export interface SidebarTrack {
  slug: string;
  title: string;
  lessons: Array<{
    slug: string;
    title: string;
    order: number;
  }>;
}

/** A single structured content block from the database. */
export interface ContentBlock {
  type:
    | "video"
    | "paragraph"
    | "heading"
    | "code"
    | "quiz"
    | "callout"
    | "table"
    | "list"
    | "expandable";
  /** Text content (paragraph, heading, callout). */
  text?: string;
  /** Heading level (2-6). */
  level?: number;
  /** Code block language. */
  language?: string;
  /** Code block content. */
  code?: string;
  /** Pre-rendered Shiki syntax-highlighted HTML for code blocks. */
  highlightedHtml?: string;
  /** Quiz question text. */
  question?: string;
  /** Quiz answer options. */
  options?: string[];
  /** Quiz correct answer index. */
  correctIndex?: number;
  /** Quiz explanation. */
  explanation?: string;
  /** Callout type (tip, warning, info, try). */
  calloutType?: string;
  /** List items. */
  items?: string[];
  /** Whether list is ordered. */
  ordered?: boolean;
  /** Table headers. */
  headers?: string[];
  /** Table rows. */
  rows?: string[][];
  /** Expandable example title. */
  title?: string;
  /** Nested content blocks (expandable). */
  children?: ContentBlock[];
}

/** Stats returned by the content stats API. */
export interface ContentStats {
  totalTracks: number;
  totalLessons: number;
  totalDurationMinutes: number;
}
