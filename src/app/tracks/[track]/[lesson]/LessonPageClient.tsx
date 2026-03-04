"use client";

import { LessonSidebar } from "@/components/LessonSidebar";
import { LessonView } from "@/components/LessonView";
import { LoginGate } from "@/components/LoginGate";
import type { Track, Lesson } from "@/types";
import type { ReactNode } from "react";

interface LessonPageClientProps {
  track: Track;
  lesson: Lesson;
  trackLessons: Lesson[];
  hasContent: boolean;
  children: ReactNode;
}

/**
 * Client wrapper for the lesson page layout.
 *
 * Wraps content in LoginGate for tracks that require authentication (tracks 3-5).
 * Provides the sidebar + LessonView layout.
 */
export function LessonPageClient({
  track,
  lesson,
  trackLessons,
  children,
}: LessonPageClientProps) {
  const content = (
    <div className="flex flex-1">
      <LessonSidebar />
      <LessonView track={track} lesson={lesson} trackLessons={trackLessons}>
        {children}
      </LessonView>
    </div>
  );

  if (track.requiresAuth) {
    return <LoginGate>{content}</LoginGate>;
  }

  return content;
}
