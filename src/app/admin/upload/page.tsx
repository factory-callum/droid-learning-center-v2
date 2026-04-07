"use client";

import { useState, useRef, useCallback } from "react";
import Link from "next/link";
import { ContentRenderer } from "@/components/ContentRenderer";
import type { ContentBlock } from "@/types";
import type { ParseWarning } from "@/lib/parser";

/** Accepted file extensions for the file input. */
const ACCEPTED_EXTENSIONS = ".md,.docx,.txt";

/** Allowed MIME types / extensions for drag-and-drop validation. */
const ALLOWED_EXTENSIONS_SET = new Set([".md", ".docx", ".txt"]);

interface ParsedPreview {
  filename: string;
  fileSize: number;
  fileType: string;
  parsed: {
    title: string;
    description: string;
    duration: number;
    sections: ContentBlock[];
    warnings: ParseWarning[];
  };
}

interface TrackOption {
  id: number;
  title: string;
  slug: string;
}

/**
 * Generate a URL-friendly slug from a title string.
 */
function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function UploadPage() {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ParsedPreview | null>(null);

  // Editable fields
  const [editTitle, setEditTitle] = useState("");
  const [editSections, setEditSections] = useState<ContentBlock[]>([]);

  // Save-as-draft state
  const [tracks, setTracks] = useState<TrackOption[]>([]);
  const [selectedTrackId, setSelectedTrackId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  /**
   * Fetch available tracks for the save-as-draft dropdown.
   */
  const fetchTracks = useCallback(async () => {
    try {
      const res = await fetch("/api/tracks");
      if (res.ok) {
        const data = await res.json();
        setTracks(data.tracks ?? data ?? []);
        if (data.tracks?.length > 0 || data?.length > 0) {
          const trackList = data.tracks ?? data;
          setSelectedTrackId(trackList[0].id);
        }
      }
    } catch {
      // Non-critical — tracks will just be empty
    }
  }, []);

  /**
   * Validate file before uploading.
   */
  const validateFile = (file: File): string | null => {
    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!ALLOWED_EXTENSIONS_SET.has(ext)) {
      return `File type "${ext}" is not supported. Only .md, .docx, and .txt files are allowed.`;
    }
    if (file.size > 5 * 1024 * 1024) {
      return `File size (${(file.size / 1024 / 1024).toFixed(1)} MB) exceeds the maximum allowed size of 5 MB.`;
    }
    if (file.size === 0) {
      return "The uploaded file is empty. Please upload a file with content.";
    }
    return null;
  };

  /**
   * Upload a file and display the parsed preview.
   */
  const uploadFile = async (file: File) => {
    setError(null);
    setSaveSuccess(null);
    setSaveError(null);

    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      // Simulate progress for UX (actual upload is fast for small files)
      setUploadProgress(30);

      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      setUploadProgress(70);

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Upload failed. Please try again.");
        setPreview(null);
        return;
      }

      setUploadProgress(100);
      setPreview(data as ParsedPreview);
      setEditTitle(data.parsed.title || "");
      setEditSections(data.parsed.sections || []);

      // Fetch tracks for save-as-draft
      fetchTracks();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setUploading(false);
    }
  };

  /**
   * Handle file selection from the file picker.
   */
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadFile(file);
    }
    // Reset input so the same file can be re-uploaded
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  /**
   * Handle drag-and-drop events.
   */
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      uploadFile(file);
    }
  };

  /**
   * Update a section's text content (for headings and text blocks).
   */
  const updateSection = (index: number, updates: Partial<ContentBlock>) => {
    setEditSections((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], ...updates };
      return copy;
    });
  };

  /**
   * Update a quiz block's data.
   */
  const updateQuiz = (
    index: number,
    field: "question" | "explanation",
    value: string
  ) => {
    setEditSections((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  /**
   * Update a quiz option text.
   */
  const updateQuizOption = (
    sectionIndex: number,
    optionIndex: number,
    value: string
  ) => {
    setEditSections((prev) => {
      const copy = [...prev];
      const options = [...(copy[sectionIndex].options ?? [])];
      options[optionIndex] = value;
      copy[sectionIndex] = { ...copy[sectionIndex], options };
      return copy;
    });
  };

  /**
   * Save the parsed content as a draft lesson.
   */
  const saveAsDraft = async () => {
    if (!preview || !selectedTrackId) {
      setSaveError("Please select a track before saving.");
      return;
    }

    const title = editTitle.trim();
    if (!title) {
      setSaveError("Title is required.");
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSaveSuccess(null);

    try {
      // Extract quizzes from sections for the lesson_quizzes table
      const quizzes = editSections
        .filter((s) => s.type === "quiz")
        .map((s) => ({
          question: s.question ?? "",
          options: s.options ?? [],
          correctIndex: s.correctIndex ?? 0,
          explanation: s.explanation ?? "",
        }));

      // Keep all content blocks (including quizzes) in the content JSON
      // so they render inline at the correct position. Quizzes are also
      // stored separately in the lesson_quizzes table for API consumers.
      const res = await fetch("/api/admin/lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: slugify(title),
          trackId: selectedTrackId,
          description: preview.parsed.description,
          duration: preview.parsed.duration,
          content: editSections,
          quizzes,
        }),
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        setSaveError(data.error || "Failed to save draft.");
        return;
      }

      setSaveSuccess(
        `Draft "${title}" saved successfully! (ID: ${data.id})`
      );
    } catch {
      setSaveError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Upload Document</h1>
        <p className="text-gray-400">
          Upload a .md, .docx, or .txt file to create a new lesson.{" "}
          <Link
            href="/admin/format-guide"
            className="text-orange-400 hover:text-orange-300 underline"
            data-testid="format-guide-link"
          >
            View format guide →
          </Link>
        </p>
      </div>

      {/* Upload Area */}
      <div
        data-testid="upload-dropzone"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`
          relative cursor-pointer rounded-lg border-2 border-dashed p-12 text-center
          transition-colors duration-200
          ${
            isDragging
              ? "border-orange-400 bg-orange-500/10"
              : "border-gray-600 hover:border-gray-500 bg-gray-800/50"
          }
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_EXTENSIONS}
          onChange={handleFileSelect}
          className="hidden"
          data-testid="file-input"
        />
        <div className="text-5xl mb-4">📄</div>
        <p className="text-lg text-gray-300 mb-2">
          {isDragging
            ? "Drop your file here"
            : "Drag & drop a file here, or click to browse"}
        </p>
        <p className="text-sm text-gray-500">
          Supported formats: .md, .docx, .txt (max 5 MB)
        </p>
      </div>

      {/* Upload Progress */}
      {uploading && (
        <div className="mt-4" data-testid="upload-progress">
          <div className="flex items-center gap-3">
            <div className="flex-1 rounded-full bg-gray-700 h-2">
              <div
                className="rounded-full bg-orange-500 h-2 transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <span className="text-sm text-gray-400">{uploadProgress}%</span>
          </div>
          <p className="text-sm text-gray-400 mt-1">Uploading and parsing...</p>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div
          className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-4"
          role="alert"
          data-testid="upload-error"
        >
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* Parsed Preview */}
      {preview && !uploading && (
        <div className="mt-8 space-y-6" data-testid="parsed-preview">
          {/* Warnings */}
          {preview.parsed.warnings.length > 0 && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
              <h3 className="text-amber-400 font-semibold mb-2">
                ⚠️ Parse Warnings
              </h3>
              <ul className="list-disc list-inside text-amber-300 text-sm space-y-1">
                {preview.parsed.warnings.map((w, i) => (
                  <li key={i}>{w.message}</li>
                ))}
              </ul>
            </div>
          )}

          {/* File Info */}
          <div className="rounded-lg border border-gray-700 bg-gray-800/50 p-4">
            <h3 className="text-gray-300 font-semibold mb-2">File Info</h3>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Filename:</span>{" "}
                <span className="text-gray-300">{preview.filename}</span>
              </div>
              <div>
                <span className="text-gray-500">Size:</span>{" "}
                <span className="text-gray-300">
                  {(preview.fileSize / 1024).toFixed(1)} KB
                </span>
              </div>
              <div>
                <span className="text-gray-500">Duration:</span>{" "}
                <span className="text-gray-300">
                  {preview.parsed.duration} min
                </span>
              </div>
            </div>
          </div>

          {/* Editable Title */}
          <div>
            <label
              htmlFor="lesson-title"
              className="block text-sm font-medium text-gray-400 mb-1"
            >
              Lesson Title
            </label>
            <input
              id="lesson-title"
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-lg border border-gray-600 bg-gray-800 px-4 py-2 text-white text-xl font-bold focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
              data-testid="edit-title"
            />
          </div>

          {/* Content Preview with Inline Editing */}
          <div className="rounded-lg border border-gray-700 bg-gray-800/50 p-6">
            <h3 className="text-gray-300 font-semibold mb-4">
              Content Preview
            </h3>
            <div className="prose prose-invert max-w-none">
              {editSections.map((block, index) => (
                <EditableBlock
                  key={index}
                  block={block}
                  index={index}
                  onUpdate={updateSection}
                  onUpdateQuiz={updateQuiz}
                  onUpdateQuizOption={updateQuizOption}
                />
              ))}
            </div>
          </div>

          {/* Save as Draft */}
          <div className="rounded-lg border border-gray-700 bg-gray-800/50 p-6">
            <h3 className="text-gray-300 font-semibold mb-4">Save as Draft</h3>
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="track-select"
                  className="block text-sm font-medium text-gray-400 mb-1"
                >
                  Assign to Track
                </label>
                <select
                  id="track-select"
                  value={selectedTrackId ?? ""}
                  onChange={(e) =>
                    setSelectedTrackId(Number(e.target.value) || null)
                  }
                  className="w-full rounded-lg border border-gray-600 bg-gray-800 px-4 py-2 text-white focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                  data-testid="track-select"
                >
                  {tracks.length === 0 && (
                    <option value="">No tracks available</option>
                  )}
                  {tracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={saveAsDraft}
                disabled={saving || !selectedTrackId}
                className="rounded-lg bg-orange-500 px-6 py-2 font-medium text-white hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                data-testid="save-draft-button"
              >
                {saving ? "Saving..." : "Save as Draft"}
              </button>
            </div>

            {saveError && (
              <div className="mt-3 text-red-400 text-sm" role="alert">
                {saveError}
              </div>
            )}

            {saveSuccess && (
              <div
                className="mt-3 text-green-400 text-sm"
                role="status"
                data-testid="save-success"
              >
                {saveSuccess}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * EditableBlock — renders a content block with inline editing capability.
 */
function EditableBlock({
  block,
  index,
  onUpdate,
  onUpdateQuiz,
  onUpdateQuizOption,
}: {
  block: ContentBlock;
  index: number;
  onUpdate: (index: number, updates: Partial<ContentBlock>) => void;
  onUpdateQuiz: (index: number, field: "question" | "explanation", value: string) => void;
  onUpdateQuizOption: (sectionIndex: number, optionIndex: number, value: string) => void;
}) {
  switch (block.type) {
    case "heading":
      return (
        <div className="group relative">
          <input
            type="text"
            value={block.text ?? ""}
            onChange={(e) => onUpdate(index, { text: e.target.value })}
            className={`w-full bg-transparent border-b border-transparent group-hover:border-gray-600 focus:border-orange-500 focus:outline-none text-white ${
              block.level === 2 ? "text-2xl font-bold py-1" : "text-xl font-semibold py-1"
            }`}
            data-testid={`edit-heading-${index}`}
          />
        </div>
      );

    case "quiz":
      return (
        <div
          className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-4 my-4"
          data-testid={`edit-quiz-${index}`}
        >
          <div className="mb-3">
            <label className="text-xs text-blue-300 uppercase tracking-wide">
              Quiz Question
            </label>
            <input
              type="text"
              value={block.question ?? ""}
              onChange={(e) => onUpdateQuiz(index, "question", e.target.value)}
              className="w-full bg-transparent border-b border-blue-500/30 focus:border-orange-500 focus:outline-none text-white py-1"
              data-testid={`edit-quiz-question-${index}`}
            />
          </div>
          <div className="space-y-2 mb-3">
            <label className="text-xs text-blue-300 uppercase tracking-wide">
              Options
            </label>
            {(block.options ?? []).map((opt, oi) => (
              <div key={oi} className="flex items-center gap-2">
                <span
                  className={`text-xs px-1.5 py-0.5 rounded ${
                    oi === block.correctIndex
                      ? "bg-green-500/20 text-green-400"
                      : "bg-gray-600/30 text-gray-400"
                  }`}
                >
                  {oi === block.correctIndex ? "✓" : String.fromCharCode(65 + oi)}
                </span>
                <input
                  type="text"
                  value={opt}
                  onChange={(e) =>
                    onUpdateQuizOption(index, oi, e.target.value)
                  }
                  className="flex-1 bg-transparent border-b border-blue-500/20 focus:border-orange-500 focus:outline-none text-white py-0.5 text-sm"
                  data-testid={`edit-quiz-option-${index}-${oi}`}
                />
                {oi === block.correctIndex && (
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded bg-green-500/20 text-green-400 whitespace-nowrap"
                    data-testid={`correct-answer-badge-${index}`}
                  >
                    ✓ Correct
                  </span>
                )}
              </div>
            ))}
          </div>
          <div>
            <label className="text-xs text-blue-300 uppercase tracking-wide">
              Explanation
            </label>
            <input
              type="text"
              value={block.explanation ?? ""}
              onChange={(e) =>
                onUpdateQuiz(index, "explanation", e.target.value)
              }
              className="w-full bg-transparent border-b border-blue-500/30 focus:border-orange-500 focus:outline-none text-white py-1 text-sm"
              data-testid={`edit-quiz-explanation-${index}`}
            />
          </div>
        </div>
      );

    default:
      // Non-editable blocks: render with ContentRenderer
      return <ContentRenderer content={[block]} />;
  }
}
