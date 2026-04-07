"use client";

import { useState, useEffect } from "react";

interface LessonInfo {
  id: number;
  slug: string;
  title: string;
  status: string;
  order: number;
  duration: number;
}

interface TrackInfo {
  id: number;
  slug: string;
  title: string;
  status: string;
  lessonCount: number;
  lessons: LessonInfo[];
}

interface DashboardStats {
  totalTracks: number;
  totalLessons: number;
  publishedLessons: number;
  draftLessons: number;
  tracks: TrackInfo[];
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch("/api/admin/stats", {
          credentials: "include",
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError(data.error || "Failed to load dashboard data.");
          return;
        }

        const data = await res.json();
        setStats(data);
      } catch {
        setError("Network error. Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-4" />
          <p className="text-gray-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-6 text-center">
          <p className="text-red-400 text-lg font-medium">Error loading dashboard</p>
          <p className="text-red-300 mt-1">{error}</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-white mb-8">Dashboard</h1>

      {/* Summary Stats Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-10">
        <StatCard label="Total Tracks" value={stats.totalTracks} />
        <StatCard label="Total Lessons" value={stats.totalLessons} />
        <StatCard label="Published" value={stats.publishedLessons} color="green" />
        <StatCard label="Drafts" value={stats.draftLessons} color="amber" />
      </div>

      {/* Tracks & Lessons Overview */}
      <h2 className="text-xl font-semibold text-white mb-4">
        Content Overview
      </h2>

      {stats.tracks.length === 0 ? (
        <p className="text-gray-400">No tracks found.</p>
      ) : (
        <div className="space-y-4">
          {stats.tracks.map((track) => (
            <TrackItem key={track.id} track={track} />
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color?: "green" | "amber";
}) {
  const colorClasses = {
    green: "border-green-500/30 bg-green-500/10",
    amber: "border-amber-500/30 bg-amber-500/10",
  };

  const valueColorClasses = {
    green: "text-green-400",
    amber: "text-amber-400",
  };

  return (
    <div
      className={`rounded-lg border p-4 text-center ${
        color
          ? colorClasses[color]
          : "border-gray-700 bg-gray-800/50"
      }`}
    >
      <p
        className={`text-3xl font-bold ${
          color ? valueColorClasses[color] : "text-white"
        }`}
      >
        {value}
      </p>
      <p className="text-sm text-gray-400 mt-1">{label}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const isPublished = status === "published";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
        isPublished
          ? "bg-green-500/20 text-green-400"
          : "bg-amber-500/20 text-amber-400"
      }`}
    >
      {isPublished ? "Published" : "Draft"}
    </span>
  );
}

function TrackItem({ track }: { track: TrackInfo }) {
  return (
    <div className="rounded-lg border border-gray-700 bg-gray-800/50 overflow-hidden">
      {/* Track Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700/50">
        <div className="flex items-center gap-3">
          <h3 className="text-lg font-semibold text-white">{track.title}</h3>
          <StatusBadge status={track.status} />
        </div>
        <span className="text-sm text-gray-400">
          {track.lessonCount} {track.lessonCount === 1 ? "lesson" : "lessons"}
        </span>
      </div>

      {/* Lessons List */}
      {track.lessons.length > 0 && (
        <ul className="divide-y divide-gray-700/30">
          {track.lessons.map((lesson) => (
            <li
              key={lesson.id}
              className="flex items-center justify-between px-4 py-2 hover:bg-gray-700/20 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 w-6 text-right font-mono">
                  {lesson.order}.
                </span>
                <span className="text-gray-300">{lesson.title}</span>
              </div>
              <StatusBadge status={lesson.status} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
