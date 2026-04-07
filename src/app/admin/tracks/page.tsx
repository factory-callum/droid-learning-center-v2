"use client";

import { useState, useEffect, useCallback } from "react";

interface TrackInfo {
  id: number;
  slug: string;
  title: string;
  description: string;
  requiresAuth: boolean;
  order: number;
  status: string;
  lessonCount: number;
}

interface TrackFormData {
  title: string;
  description: string;
  requiresAuth: boolean;
  order: string;
}

const emptyForm: TrackFormData = {
  title: "",
  description: "",
  requiresAuth: false,
  order: "",
};

export default function AdminTracksPage() {
  const [tracks, setTracks] = useState<TrackInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingTrack, setEditingTrack] = useState<TrackInfo | null>(null);
  const [formData, setFormData] = useState<TrackFormData>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deletingTrack, setDeletingTrack] = useState<TrackInfo | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Publish/unpublish state
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const fetchTracks = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/tracks", { credentials: "include" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to load tracks.");
        return;
      }
      const data = await res.json();
      setTracks(data.tracks);
    } catch {
      setError("Network error. Failed to load tracks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTracks();
  }, [fetchTracks]);

  function openCreateForm() {
    setEditingTrack(null);
    setFormData(emptyForm);
    setFormError(null);
    setShowForm(true);
  }

  function openEditForm(track: TrackInfo) {
    setEditingTrack(track);
    setFormData({
      title: track.title,
      description: track.description,
      requiresAuth: track.requiresAuth,
      order: String(track.order),
    });
    setFormError(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingTrack(null);
    setFormData(emptyForm);
    setFormError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!formData.title.trim()) {
      setFormError("Title is required.");
      return;
    }

    setSaving(true);

    try {
      const payload: Record<string, unknown> = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        requiresAuth: formData.requiresAuth,
      };

      if (formData.order.trim()) {
        const orderNum = parseInt(formData.order, 10);
        if (isNaN(orderNum)) {
          setFormError("Order must be a number.");
          setSaving(false);
          return;
        }
        payload.order = orderNum;
      }

      const url = editingTrack
        ? `/api/admin/tracks/${editingTrack.id}`
        : "/api/admin/tracks";
      const method = editingTrack ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setFormError(data.error || "Failed to save track.");
        return;
      }

      closeForm();
      await fetchTracks();
    } catch {
      setFormError("Network error. Failed to save track.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(track: TrackInfo) {
    setTogglingId(track.id);
    try {
      const action = track.status === "published" ? "unpublish" : "publish";
      const res = await fetch(`/api/admin/tracks/${track.id}/${action}`, {
        method: "POST",
        credentials: "include",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `Failed to ${action} track.`);
        return;
      }

      await fetchTracks();
    } catch {
      setError("Network error. Failed to update track status.");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete() {
    if (!deletingTrack) return;

    setDeleting(true);

    try {
      const res = await fetch(`/api/admin/tracks/${deletingTrack.id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to delete track.");
        return;
      }

      setDeletingTrack(null);
      await fetchTracks();
    } catch {
      setError("Network error. Failed to delete track.");
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-4" />
          <p className="text-gray-400">Loading tracks...</p>
        </div>
      </div>
    );
  }

  if (error && tracks.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-6 text-center">
          <p className="text-red-400 text-lg font-medium">Error</p>
          <p className="text-red-300 mt-1">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-white">Tracks</h1>
        <button
          onClick={openCreateForm}
          className="rounded-sm bg-accent-100 px-4 py-2 text-sm font-medium text-white hover:bg-accent-200 transition-colors"
        >
          Create Track
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 mb-6">
          <p className="text-red-300 text-sm">{error}</p>
        </div>
      )}

      {/* Track List */}
      {tracks.length === 0 ? (
        <p className="text-gray-400 text-center py-12">
          No tracks found. Create one to get started.
        </p>
      ) : (
        <div className="space-y-3">
          {tracks.map((track) => (
            <div
              key={track.id}
              className="rounded-lg border border-gray-700 bg-gray-800/50 p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <h3 className="text-lg font-semibold text-white truncate">
                      {track.title}
                    </h3>
                    <StatusBadge status={track.status} />
                    {track.requiresAuth && (
                      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-blue-500/20 text-blue-400">
                        Auth Required
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-400 mb-2 line-clamp-2">
                    {track.description || "No description"}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>Slug: {track.slug}</span>
                    <span>Order: {track.order}</span>
                    <span>
                      {track.lessonCount}{" "}
                      {track.lessonCount === 1 ? "lesson" : "lessons"}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleTogglePublish(track)}
                    disabled={togglingId === track.id}
                    className={`rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                      track.status === "published"
                        ? "border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
                        : "border-green-500/30 text-green-400 hover:bg-green-500/10"
                    }`}
                  >
                    {togglingId === track.id
                      ? "Updating..."
                      : track.status === "published"
                        ? "Unpublish"
                        : "Publish"}
                  </button>
                  <button
                    onClick={() => openEditForm(track)}
                    className="rounded-sm border border-gray-600 px-3 py-1.5 text-xs font-medium text-gray-300 hover:bg-gray-700 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setDeletingTrack(track)}
                    className="rounded-sm border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg mx-4 rounded-lg border border-gray-700 bg-gray-900 p-6 shadow-xl">
            <h2 className="text-xl font-semibold text-white mb-6">
              {editingTrack ? "Edit Track" : "Create Track"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="track-title"
                  className="block text-sm font-medium text-gray-300 mb-1"
                >
                  Title <span className="text-red-400">*</span>
                </label>
                <input
                  id="track-title"
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="w-full rounded-sm border border-gray-600 bg-gray-800 px-3 py-2 text-white placeholder-gray-500 focus:border-accent-100 focus:outline-none focus:ring-1 focus:ring-accent-100"
                  placeholder="Track title"
                />
              </div>

              <div>
                <label
                  htmlFor="track-description"
                  className="block text-sm font-medium text-gray-300 mb-1"
                >
                  Description
                </label>
                <textarea
                  id="track-description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  rows={3}
                  className="w-full rounded-sm border border-gray-600 bg-gray-800 px-3 py-2 text-white placeholder-gray-500 focus:border-accent-100 focus:outline-none focus:ring-1 focus:ring-accent-100"
                  placeholder="Track description"
                />
              </div>

              <div>
                <label
                  htmlFor="track-order"
                  className="block text-sm font-medium text-gray-300 mb-1"
                >
                  Order
                </label>
                <input
                  id="track-order"
                  type="number"
                  value={formData.order}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, order: e.target.value }))
                  }
                  className="w-full rounded-sm border border-gray-600 bg-gray-800 px-3 py-2 text-white placeholder-gray-500 focus:border-accent-100 focus:outline-none focus:ring-1 focus:ring-accent-100"
                  placeholder="Auto-assigned if empty"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="track-requires-auth"
                  type="checkbox"
                  checked={formData.requiresAuth}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      requiresAuth: e.target.checked,
                    }))
                  }
                  className="rounded border-gray-600 bg-gray-800 text-accent-100 focus:ring-accent-100"
                />
                <label
                  htmlFor="track-requires-auth"
                  className="text-sm font-medium text-gray-300"
                >
                  Requires Authentication
                </label>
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
                  disabled={saving}
                  className="rounded-sm bg-accent-100 px-4 py-2 text-sm font-medium text-white hover:bg-accent-200 transition-colors disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingTrack ? "Update Track" : "Create Track"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deletingTrack && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-track-title"
        >
          <div className="w-full max-w-md mx-4 rounded-lg border border-gray-700 bg-gray-900 p-6 shadow-xl">
            <h2
              id="delete-track-title"
              className="text-xl font-semibold text-white mb-4"
            >
              Delete Track
            </h2>

            <p className="text-gray-300 mb-2">
              Are you sure you want to delete{" "}
              <strong className="text-white">{deletingTrack.title}</strong>?
            </p>

            {deletingTrack.lessonCount > 0 && (
              <div className="rounded-sm border border-amber-500/30 bg-amber-500/10 p-3 mb-4">
                <p className="text-sm text-amber-400">
                  ⚠ This track has {deletingTrack.lessonCount}{" "}
                  {deletingTrack.lessonCount === 1 ? "lesson" : "lessons"} that
                  will also be deleted.
                </p>
              </div>
            )}

            <p className="text-sm text-gray-400 mb-6">
              This action cannot be undone.
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeletingTrack(null)}
                className="rounded-sm border border-gray-600 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-sm bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete Track"}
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
