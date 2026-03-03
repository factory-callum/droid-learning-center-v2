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
