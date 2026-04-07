"use client";

import { useEffect } from "react";
import { LessonSidebar } from "@/components/LessonSidebar";
import { LessonView } from "@/components/LessonView";
import { LoginGate } from "@/components/LoginGate";
import {
  initializeProgress,
  setTrackLessonsFromSidebarData,
} from "@/lib/progress";
import type { SidebarTrack } from "@/types";
import type { ReactNode } from "react";

interface LessonNavItem {
  slug: string;
  title: string;
}

interface LessonPageClientProps {
  /** Track metadata. */
  track: {
    slug: string;
    title: string;
    requiresAuth: boolean;
  };
  /** Lesson metadata. */
  lesson: {
    slug: string;
    title: string;
    order: number;
    duration: number;
  };
  /** First lesson slug in the track (for breadcrumb link). */
  firstLessonSlug: string;
  /** Previous lesson, or null if first. */
  prevLesson: LessonNavItem | null;
  /** Next lesson, or null if last. */
  nextLesson: LessonNavItem | null;
  /** All tracks with their lessons for sidebar navigation. */
  sidebarTracks: SidebarTrack[];
  children: ReactNode;
}

/**
 * Client wrapper for the lesson page layout.
 *
 * Wraps content in LoginGate for tracks that require authentication (tracks 3-5).
 * Provides the sidebar + LessonView layout.
 * Initializes the progress store with track/lesson data from the server.
 */
export function LessonPageClient({
  track,
  lesson,
  firstLessonSlug,
  prevLesson,
  nextLesson,
  sidebarTracks,
  children,
}: LessonPageClientProps) {
  // Initialize the progress store with sidebar data so we know track totals
  useEffect(() => {
    setTrackLessonsFromSidebarData(sidebarTracks);
    initializeProgress();
  }, [sidebarTracks]);

  const content = (
    <div className="flex flex-1">
      <LessonSidebar sidebarTracks={sidebarTracks} />
      <LessonView
        track={track}
        lesson={lesson}
        firstLessonSlug={firstLessonSlug}
        prevLesson={prevLesson}
        nextLesson={nextLesson}
      >
        {children}
      </LessonView>
    </div>
  );

  if (track.requiresAuth) {
    return <LoginGate>{content}</LoginGate>;
  }

  return content;
}
