"use client";

import { useState, useEffect, useCallback } from "react";

interface TrackOption {
  id: number;
  slug: string;
  title: string;
}

interface LessonInfo {
  id: number;
  slug: string;
  title: string;
  trackId: number;
  trackSlug: string | null;
  trackTitle: string | null;
  description: string;
  duration: number;
  order: number;
  status: string;
}

interface LessonFormData {
  title: string;
  slug: string;
  trackId: string;
  description: string;
  duration: string;
  order: string;
  content: string;
}

const emptyForm: LessonFormData = {
  title: "",
  slug: "",
  trackId: "",
  description: "",
  duration: "",
  order: "",
  content: "[]",
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function AdminLessonsPage() {
  const [lessons, setLessons] = useState<LessonInfo[]>([]);
  const [trackOptions, setTrackOptions] = useState<TrackOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingLesson, setEditingLesson] = useState<LessonInfo | null>(null);
  const [formData, setFormData] = useState<LessonFormData>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Track whether content has been successfully loaded from the API
  // and whether the user has explicitly edited the content field
  const [contentLoaded, setContentLoaded] = useState(false);
  const [contentEdited, setContentEdited] = useState(false);

  // Delete confirmation
  const [deletingLesson, setDeletingLesson] = useState<LessonInfo | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Publish/unpublish state
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [lessonsRes, tracksRes] = await Promise.all([
        fetch("/api/admin/lessons", { credentials: "include" }),
        fetch("/api/admin/tracks", { credentials: "include" }),
      ]);

      if (!lessonsRes.ok) {
        const data = await lessonsRes.json().catch(() => ({}));
        setError(data.error || "Failed to load lessons.");
        return;
      }

      if (!tracksRes.ok) {
        const data = await tracksRes.json().catch(() => ({}));
        setError(data.error || "Failed to load tracks.");
        return;
      }

      const lessonsData = await lessonsRes.json();
      const tracksData = await tracksRes.json();
      setLessons(lessonsData.lessons);
      setTrackOptions(
        tracksData.tracks.map((t: TrackOption) => ({
          id: t.id,
          slug: t.slug,
          title: t.title,
        }))
      );
    } catch {
      setError("Network error. Failed to load data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function openCreateForm() {
    setEditingLesson(null);
    setFormData(emptyForm);
    setFormError(null);
    setContentLoaded(true); // New lessons always have content "loaded" (empty)
    setContentEdited(false);
    setShowForm(true);
  }

  function openEditForm(lesson: LessonInfo) {
    setEditingLesson(lesson);
    setFormData({
      title: lesson.title,
      slug: lesson.slug,
      trackId: String(lesson.trackId),
      description: lesson.description,
      duration: String(lesson.duration),
      order: String(lesson.order),
      content: "",
    });
    setFormError(null);
    setContentLoaded(false);
    setContentEdited(false);
    setShowForm(true);

    // Fetch full lesson content from API asynchronously
    fetch(`/api/admin/lessons/${lesson.id}`, { credentials: "include" })
      .then((res) => {
        if (res.ok) return res.json();
        return null;
      })
      .then((data) => {
        if (data?.content) {
          setFormData((prev) => ({
            ...prev,
            content: JSON.stringify(data.content, null, 2),
          }));
        } else {
          setFormData((prev) => ({
            ...prev,
            content: "[]",
          }));
        }
        setContentLoaded(true);
      })
      .catch(() => {
        // If fetch fails, do NOT mark content as loaded —
        // this prevents saving from wiping the lesson body
        setContentLoaded(false);
      });
  }

  function closeForm() {
    setShowForm(false);
    setEditingLesson(null);
    setFormData(emptyForm);
    setFormError(null);
    setContentLoaded(false);
    setContentEdited(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    // Validate
    if (!formData.title.trim()) {
      setFormError("Title is required.");
      return;
    }

    if (!formData.trackId) {
      setFormError("Track assignment is required.");
      return;
    }

    setSaving(true);

    try {
      if (editingLesson) {
        // Update existing lesson
        const payload: Record<string, unknown> = {};

        if (formData.title.trim() !== editingLesson.title) {
          payload.title = formData.title.trim();
        }
        if (formData.slug.trim() && formData.slug.trim() !== editingLesson.slug) {
          payload.slug = formData.slug.trim();
        }
        if (parseInt(formData.trackId, 10) !== editingLesson.trackId) {
          payload.trackId = parseInt(formData.trackId, 10);
        }
        if (formData.description.trim() !== editingLesson.description) {
          payload.description = formData.description.trim();
        }
        if (
          formData.duration.trim() &&
          parseInt(formData.duration, 10) !== editingLesson.duration
        ) {
          payload.duration = parseInt(formData.duration, 10);
        }
        if (
          formData.order.trim() &&
          parseInt(formData.order, 10) !== editingLesson.order
        ) {
          payload.order = parseInt(formData.order, 10);
        }

        // Only include content if it was successfully loaded AND explicitly edited
        if (contentLoaded && contentEdited && formData.content.trim()) {
          try {
            const parsedContent = JSON.parse(formData.content);
            if (!Array.isArray(parsedContent)) {
              setFormError("Content must be a JSON array.");
              setSaving(false);
              return;
            }
            payload.content = parsedContent;
          } catch {
            setFormError("Content must be valid JSON.");
            setSaving(false);
            return;
          }
        }

        // Nothing changed
        if (Object.keys(payload).length === 0) {
          closeForm();
          return;
        }

        const res = await fetch(`/api/admin/lessons/${editingLesson.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });

        const data = await res.json();

        if (!res.ok) {
          setFormError(data.error || "Failed to update lesson.");
          return;
        }
      } else {
        // Create new lesson
        const generatedSlug = formData.slug.trim() || slugify(formData.title.trim());

        if (!generatedSlug) {
          setFormError("Title must produce a valid slug.");
          setSaving(false);
          return;
        }

        let content: unknown[] = [];
        if (formData.content.trim()) {
          try {
            content = JSON.parse(formData.content);
            if (!Array.isArray(content)) {
              setFormError("Content must be a JSON array.");
              setSaving(false);
              return;
            }
          } catch {
            setFormError("Content must be valid JSON.");
            setSaving(false);
            return;
          }
        }

        const payload: Record<string, unknown> = {
          title: formData.title.trim(),
          slug: generatedSlug,
          trackId: parseInt(formData.trackId, 10),
          description: formData.description.trim(),
          content,
        };

        if (formData.duration.trim()) {
          payload.duration = parseInt(formData.duration, 10);
        }

        if (formData.order.trim()) {
          payload.order = parseInt(formData.order, 10);
        }

        const res = await fetch("/api/admin/lessons", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });

        const data = await res.json();

        if (!res.ok) {
          setFormError(data.error || "Failed to create lesson.");
          return;
        }
      }

      closeForm();
      await fetchData();
    } catch {
      setFormError("Network error. Failed to save lesson.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(lesson: LessonInfo) {
    setTogglingId(lesson.id);
    try {
      const action = lesson.status === "published" ? "unpublish" : "publish";
      const res = await fetch(`/api/admin/lessons/${lesson.id}/${action}`, {
        method: "POST",
        credentials: "include",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `Failed to ${action} lesson.`);
        return;
      }

      await fetchData();
    } catch {
      setError("Network error. Failed to update lesson status.");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete() {
    if (!deletingLesson) return;

    setDeleting(true);

    try {
      const res = await fetch(`/api/admin/lessons/${deletingLesson.id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to delete lesson.");
        return;
      }

      setDeletingLesson(null);
      await fetchData();
    } catch {
      setError("Network error. Failed to delete lesson.");
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-4" />
          <p className="text-gray-400">Loading lessons...</p>
        </div>
      </div>
    );
  }

  if (error && lessons.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-6 text-center">
          <p className="text-red-400 text-lg font-medium">Error</p>
          <p className="text-red-300 mt-1">{error}</p>
        </div>
      </div>
    );
  }

  // Group lessons by track
  const lessonsByTrack = new Map<string, LessonInfo[]>();
  for (const lesson of lessons) {
    const key = lesson.trackTitle || "Unknown Track";
    if (!lessonsByTrack.has(key)) {
      lessonsByTrack.set(key, []);
    }
    lessonsByTrack.get(key)!.push(lesson);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-white">Lessons</h1>
        <button
          onClick={openCreateForm}
          className="rounded-sm bg-accent-100 px-4 py-2 text-sm font-medium text-white hover:bg-accent-200 transition-colors"
        >
          Create Lesson
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 mb-6">
          <p className="text-red-300 text-sm">{error}</p>
        </div>
      )}

      {/* Lessons grouped by track */}
      {lessons.length === 0 ? (
        <p className="text-gray-400 text-center py-12">
          No lessons found. Create one to get started.
        </p>
      ) : (
        <div className="space-y-6">
          {Array.from(lessonsByTrack.entries()).map(
            ([trackTitle, trackLessons]) => (
              <div key={trackTitle}>
                <h2 className="text-lg font-semibold text-gray-300 mb-3">
                  {trackTitle}
                </h2>
                <div className="space-y-2">
                  {trackLessons.map((lesson) => (
                    <div
                      key={lesson.id}
                      className="rounded-lg border border-gray-700 bg-gray-800/50 p-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-1">
                            <span className="text-xs text-gray-500 font-mono w-6 text-right shrink-0">
                              {lesson.order}.
                            </span>
                            <h3 className="text-base font-medium text-white truncate">
                              {lesson.title}
                            </h3>
                            <StatusBadge status={lesson.status} />
                          </div>
                          <div className="flex items-center gap-4 text-xs text-gray-500 ml-8">
                            <span>Slug: {lesson.slug}</span>
                            <span>{lesson.duration} min</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleTogglePublish(lesson)}
                            disabled={togglingId === lesson.id}
                            className={`rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                              lesson.status === "published"
                                ? "border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
                                : "border-green-500/30 text-green-400 hover:bg-green-500/10"
                            }`}
                          >
                            {togglingId === lesson.id
                              ? "Updating..."
                              : lesson.status === "published"
                                ? "Unpublish"
                                : "Publish"}
                          </button>
                          {lesson.status === "draft" && lesson.trackSlug && (
                            <a
                              href={`/tracks/${lesson.trackSlug}/${lesson.slug}?preview=true`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-sm border border-blue-500/30 px-3 py-1.5 text-xs font-medium text-blue-400 hover:bg-blue-500/10 transition-colors"
                            >
                              Preview
                            </a>
                          )}
                          <button
                            onClick={() => openEditForm(lesson)}
                            className="rounded-sm border border-gray-600 px-3 py-1.5 text-xs font-medium text-gray-300 hover:bg-gray-700 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => setDeletingLesson(lesson)}
                            className="rounded-sm border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* Create/Edit Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg mx-4 rounded-lg border border-gray-700 bg-gray-900 p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold text-white mb-6">
              {editingLesson ? "Edit Lesson" : "Create Lesson"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="lesson-title"
                  className="block text-sm font-medium text-gray-300 mb-1"
                >
                  Title <span className="text-red-400">*</span>
                </label>
                <input
                  id="lesson-title"
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="w-full rounded-sm border border-gray-600 bg-gray-800 px-3 py-2 text-white placeholder-gray-500 focus:border-accent-100 focus:outline-none focus:ring-1 focus:ring-accent-100"
                  placeholder="Lesson title"
                />
              </div>

              <div>
                <label
                  htmlFor="lesson-slug"
                  className="block text-sm font-medium text-gray-300 mb-1"
                >
                  Slug{" "}
                  <span className="text-gray-500 text-xs">
                    (auto-generated from title if empty)
                  </span>
                </label>
                <input
                  id="lesson-slug"
                  type="text"
                  value={formData.slug}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, slug: e.target.value }))
                  }
                  className="w-full rounded-sm border border-gray-600 bg-gray-800 px-3 py-2 text-white placeholder-gray-500 focus:border-accent-100 focus:outline-none focus:ring-1 focus:ring-accent-100"
                  placeholder={
                    formData.title
                      ? slugify(formData.title)
                      : "lesson-slug"
                  }
                />
              </div>

              <div>
                <label
                  htmlFor="lesson-track"
                  className="block text-sm font-medium text-gray-300 mb-1"
                >
                  Track <span className="text-red-400">*</span>
                </label>
                <select
                  id="lesson-track"
                  value={formData.trackId}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      trackId: e.target.value,
                    }))
                  }
                  className="w-full rounded-sm border border-gray-600 bg-gray-800 px-3 py-2 text-white focus:border-accent-100 focus:outline-none focus:ring-1 focus:ring-accent-100"
                >
                  <option value="">Select a track</option>
                  {trackOptions.map((track) => (
                    <option key={track.id} value={track.id}>
                      {track.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="lesson-description"
                  className="block text-sm font-medium text-gray-300 mb-1"
                >
                  Description
                </label>
                <textarea
                  id="lesson-description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  rows={2}
                  className="w-full rounded-sm border border-gray-600 bg-gray-800 px-3 py-2 text-white placeholder-gray-500 focus:border-accent-100 focus:outline-none focus:ring-1 focus:ring-accent-100"
                  placeholder="Lesson description"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="lesson-duration"
                    className="block text-sm font-medium text-gray-300 mb-1"
                  >
                    Duration (minutes)
                  </label>
                  <input
                    id="lesson-duration"
                    type="number"
                    min="0"
                    value={formData.duration}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        duration: e.target.value,
                      }))
                    }
                    className="w-full rounded-sm border border-gray-600 bg-gray-800 px-3 py-2 text-white placeholder-gray-500 focus:border-accent-100 focus:outline-none focus:ring-1 focus:ring-accent-100"
                    placeholder="0"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lesson-order"
                    className="block text-sm font-medium text-gray-300 mb-1"
                  >
                    Order
                  </label>
                  <input
                    id="lesson-order"
                    type="number"
                    min="1"
                    value={formData.order}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        order: e.target.value,
                      }))
                    }
                    className="w-full rounded-sm border border-gray-600 bg-gray-800 px-3 py-2 text-white placeholder-gray-500 focus:border-accent-100 focus:outline-none focus:ring-1 focus:ring-accent-100"
                    placeholder="Auto-assigned"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="lesson-content"
                  className="block text-sm font-medium text-gray-300 mb-1"
                >
                  Content (JSON)
                </label>
                {editingLesson && !contentLoaded && (
                  <p className="text-sm text-amber-400 mb-1">
                    Loading content…
                  </p>
                )}
                <textarea
                  id="lesson-content"
                  value={formData.content}
                  onChange={(e) => {
                    setContentEdited(true);
                    setFormData((prev) => ({
                      ...prev,
                      content: e.target.value,
                    }));
                  }}
                  disabled={!!editingLesson && !contentLoaded}
                  rows={8}
                  className="w-full rounded-sm border border-gray-600 bg-gray-800 px-3 py-2 text-white font-mono text-xs placeholder-gray-500 focus:border-accent-100 focus:outline-none focus:ring-1 focus:ring-accent-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder='[{"type": "paragraph", "text": "Hello world"}]'
                />
              </div>

              {formError && (
                <div className="rounded-sm border border-red-500/30 bg-red-500/10 p-3">
                  <p className="text-sm text-red-400">{formError}</p>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-sm border border-gray-600 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || (!!editingLesson && !contentLoaded)}
                  className="rounded-sm bg-accent-100 px-4 py-2 text-sm font-medium text-white hover:bg-accent-200 transition-colors disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingLesson && !contentLoaded
                      ? "Loading content..."
                      : editingLesson
                        ? "Update Lesson"
                        : "Create Lesson"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deletingLesson && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-lesson-title"
        >
          <div className="w-full max-w-md mx-4 rounded-lg border border-gray-700 bg-gray-900 p-6 shadow-xl">
            <h2
              id="delete-lesson-title"
              className="text-xl font-semibold text-white mb-4"
            >
              Delete Lesson
            </h2>

            <p className="text-gray-300 mb-4">
              Are you sure you want to delete{" "}
              <strong className="text-white">{deletingLesson.title}</strong>?
            </p>

            <p className="text-sm text-gray-400 mb-6">
              This action cannot be undone. User progress for this lesson will
              also be removed.
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeletingLesson(null)}
                className="rounded-sm border border-gray-600 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-sm bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete Lesson"}
              </button>
            </div>
          </div>
        </div>
      )}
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
