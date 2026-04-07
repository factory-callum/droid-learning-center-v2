import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth-middleware";
import { parseMarkdown, parseDocx, parseTxt } from "@/lib/parser";
import type { ParsedDocument } from "@/lib/parser";

/** Maximum file size in bytes (5 MB). */
const MAX_FILE_SIZE = 5 * 1024 * 1024;

/** Allowed MIME types mapped to file extensions. */
const ALLOWED_EXTENSIONS = new Set([".md", ".docx", ".txt"]);

/**
 * Extract the file extension (lowercase) from a filename.
 */
function getFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf(".");
  if (lastDot === -1) return "";
  return filename.slice(lastDot).toLowerCase();
}

/**
 * POST /api/admin/upload
 *
 * Accepts multipart form data with a `file` field.
 * Validates file type (.md, .docx, .txt only) and size (max 5 MB).
 * Parses the file using the appropriate parser and returns structured JSON preview.
 *
 * Requires admin authentication (401 unauthenticated, 403 non-admin).
 */
export async function POST(request: NextRequest) {
  // Check admin auth
  const authResult = await requireAdmin();
  if (authResult.error) {
    return authResult.error;
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json(
      { error: "Invalid form data. Please send multipart/form-data with a file field." },
      { status: 400 }
    );
  }

  const file = formData.get("file");

  if (!file || !(file instanceof File)) {
    return Response.json(
      { error: "No file provided. Please upload a file." },
      { status: 400 }
    );
  }

  // Validate file extension
  const extension = getFileExtension(file.name);
  if (!ALLOWED_EXTENSIONS.has(extension)) {
    return Response.json(
      {
        error: `File type "${extension || "unknown"}" is not supported. Only .md, .docx, and .txt files are allowed.`,
      },
      { status: 415 }
    );
  }

  // Validate file size
  if (file.size > MAX_FILE_SIZE) {
    return Response.json(
      {
        error: `File size (${(file.size / 1024 / 1024).toFixed(1)} MB) exceeds the maximum allowed size of 5 MB.`,
      },
      { status: 413 }
    );
  }

  // Check for empty file
  if (file.size === 0) {
    return Response.json(
      { error: "The uploaded file is empty. Please upload a file with content." },
      { status: 400 }
    );
  }

  // Parse the file based on extension
  let parsed: ParsedDocument;
  try {
    switch (extension) {
      case ".md": {
        const text = await file.text();
        parsed = parseMarkdown(text);
        break;
      }
      case ".docx": {
        const arrayBuffer = await file.arrayBuffer();
        parsed = await parseDocx(Buffer.from(arrayBuffer));
        break;
      }
      case ".txt": {
        const text = await file.text();
        parsed = parseTxt(text);
        break;
      }
      default:
        return Response.json(
          { error: "Unsupported file type." },
          { status: 415 }
        );
    }
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Unknown parsing error";
    return Response.json(
      {
        error: `Failed to parse file: ${message}`,
        warnings: [{ message: `Parser error: ${message}` }],
      },
      { status: 422 }
    );
  }

  return Response.json({
    filename: file.name,
    fileSize: file.size,
    fileType: extension,
    parsed,
  });
}
