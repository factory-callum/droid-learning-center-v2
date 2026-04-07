/**
 * @vitest-environment node
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import type { ParsedDocument } from "@/lib/parser";

// Mock the auth middleware
let mockAdminResult: { session: { user: { id: number; name: string; email: string; isAdmin: boolean }; sessionId: string }; error: null } | { session: null; error: Response };

vi.mock("@/lib/auth-middleware", () => ({
  requireAdmin: vi.fn(async () => mockAdminResult),
}));

// Mock the parsers
const mockParseMarkdown = vi.fn<(content: string) => ParsedDocument>();
const mockParseDocx = vi.fn<(buffer: Buffer) => Promise<ParsedDocument>>();
const mockParseTxt = vi.fn<(content: string) => ParsedDocument>();

vi.mock("@/lib/parser", () => ({
  parseMarkdown: (...args: [string]) => mockParseMarkdown(...args),
  parseDocx: (...args: [Buffer]) => mockParseDocx(...args),
  parseTxt: (...args: [string]) => mockParseTxt(...args),
}));

// Import after mocks
import { POST } from "../upload/route";

function createMockParsedDoc(overrides?: Partial<ParsedDocument>): ParsedDocument {
  return {
    title: "Test Title",
    description: "Test description",
    duration: 3,
    sections: [
      { type: "paragraph", text: "Hello world" },
      { type: "heading", level: 2, text: "Section" },
    ],
    warnings: [],
    ...overrides,
  };
}

/**
 * Create a mock NextRequest-like object with a formData() method that returns
 * the given file. This avoids the Node.js FormData serialization issues in tests.
 */
function createMockRequest(file?: File) {
  const formData = new FormData();
  if (file) {
    formData.append("file", file);
  }
  return {
    formData: vi.fn().mockResolvedValue(formData),
  } as never;
}

/**
 * Create a mock request whose formData() throws (simulates invalid body).
 */
function createBadFormDataRequest() {
  return {
    formData: vi.fn().mockRejectedValue(new Error("Invalid form data")),
  } as never;
}

describe("POST /api/admin/upload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: authenticated admin
    mockAdminResult = {
      session: {
        user: { id: 1, name: "Admin", email: "admin@factory.ai", isAdmin: true },
        sessionId: "test-session",
      },
      error: null,
    };
  });

  describe("authentication", () => {
    it("returns 401 when unauthenticated", async () => {
      mockAdminResult = {
        session: null,
        error: Response.json({ error: "Unauthorized" }, { status: 401 }),
      };

      const req = createMockRequest(new File(["# Hello"], "test.md"));
      const res = await POST(req);

      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.error).toBe("Unauthorized");
    });

    it("returns 403 for non-admin users", async () => {
      mockAdminResult = {
        session: null,
        error: Response.json({ error: "Forbidden" }, { status: 403 }),
      };

      const req = createMockRequest(new File(["# Hello"], "test.md"));
      const res = await POST(req);

      expect(res.status).toBe(403);
      const body = await res.json();
      expect(body.error).toBe("Forbidden");
    });
  });

  describe("form data validation", () => {
    it("returns 400 for invalid form data", async () => {
      const req = createBadFormDataRequest();
      const res = await POST(req);

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain("Invalid form data");
    });

    it("returns 400 when no file is provided", async () => {
      const req = createMockRequest(); // no file
      const res = await POST(req);

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain("No file provided");
    });
  });

  describe("file type validation", () => {
    it("returns 415 for .pdf files", async () => {
      const file = new File(["pdf content"], "document.pdf", { type: "application/pdf" });
      const req = createMockRequest(file);
      const res = await POST(req);

      expect(res.status).toBe(415);
      const body = await res.json();
      expect(body.error).toContain(".pdf");
      expect(body.error).toContain("not supported");
    });

    it("returns 415 for .xlsx files", async () => {
      const file = new File(["xlsx content"], "sheet.xlsx", {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const req = createMockRequest(file);
      const res = await POST(req);

      expect(res.status).toBe(415);
      const body = await res.json();
      expect(body.error).toContain(".xlsx");
      expect(body.error).toContain("not supported");
    });

    it("returns 415 for files with no extension", async () => {
      const file = new File(["content"], "Makefile", { type: "text/plain" });
      const req = createMockRequest(file);
      const res = await POST(req);

      expect(res.status).toBe(415);
    });
  });

  describe("file size validation", () => {
    it("returns 413 for oversized files", async () => {
      const largeContent = "x".repeat(6 * 1024 * 1024);
      const file = new File([largeContent], "large.md", { type: "text/markdown" });
      const req = createMockRequest(file);
      const res = await POST(req);

      expect(res.status).toBe(413);
      const body = await res.json();
      expect(body.error).toContain("exceeds");
      expect(body.error).toContain("5 MB");
    });

    it("returns 400 for empty files", async () => {
      const file = new File([""], "empty.md", { type: "text/markdown" });
      const req = createMockRequest(file);
      const res = await POST(req);

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain("empty");
    });
  });

  describe("successful parsing", () => {
    it("parses .md files using parseMarkdown", async () => {
      const parsedDoc = createMockParsedDoc();
      mockParseMarkdown.mockReturnValue(parsedDoc);

      const file = new File(["# Hello\n\nWorld"], "test.md", { type: "text/markdown" });
      const req = createMockRequest(file);
      const res = await POST(req);

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.filename).toBe("test.md");
      expect(body.fileType).toBe(".md");
      expect(body.parsed.title).toBe("Test Title");
      expect(body.parsed.sections).toHaveLength(2);
      expect(mockParseMarkdown).toHaveBeenCalledWith("# Hello\n\nWorld");
    });

    it("parses .txt files using parseTxt", async () => {
      const parsedDoc = createMockParsedDoc({ title: "Text Lesson" });
      mockParseTxt.mockReturnValue(parsedDoc);

      const file = new File(["# Text Lesson\n\nContent"], "test.txt", { type: "text/plain" });
      const req = createMockRequest(file);
      const res = await POST(req);

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.filename).toBe("test.txt");
      expect(body.fileType).toBe(".txt");
      expect(body.parsed.title).toBe("Text Lesson");
      expect(mockParseTxt).toHaveBeenCalled();
    });

    it("parses .docx files using parseDocx", async () => {
      const parsedDoc = createMockParsedDoc({ title: "Docx Lesson" });
      mockParseDocx.mockResolvedValue(parsedDoc);

      const file = new File(["fake-docx-content"], "test.docx", {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
      const req = createMockRequest(file);
      const res = await POST(req);

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.filename).toBe("test.docx");
      expect(body.fileType).toBe(".docx");
      expect(body.parsed.title).toBe("Docx Lesson");
      expect(mockParseDocx).toHaveBeenCalled();
    });

    it("includes file size in response", async () => {
      const parsedDoc = createMockParsedDoc();
      mockParseMarkdown.mockReturnValue(parsedDoc);

      const content = "# Hello\n\nTest content here";
      const file = new File([content], "test.md", { type: "text/markdown" });
      const req = createMockRequest(file);
      const res = await POST(req);

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.fileSize).toBeGreaterThan(0);
    });

    it("includes warnings from parser", async () => {
      const parsedDoc = createMockParsedDoc({
        warnings: [{ message: "Unclosed code block" }],
      });
      mockParseMarkdown.mockReturnValue(parsedDoc);

      const file = new File(["bad markdown"], "test.md", { type: "text/markdown" });
      const req = createMockRequest(file);
      const res = await POST(req);

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.parsed.warnings).toHaveLength(1);
      expect(body.parsed.warnings[0].message).toBe("Unclosed code block");
    });
  });

  describe("parser errors", () => {
    it("returns 422 when parser throws", async () => {
      mockParseMarkdown.mockImplementation(() => {
        throw new Error("Parse failed: invalid syntax");
      });

      const file = new File(["bad content"], "test.md", { type: "text/markdown" });
      const req = createMockRequest(file);
      const res = await POST(req);

      expect(res.status).toBe(422);
      const body = await res.json();
      expect(body.error).toContain("Parse failed");
    });
  });

  describe("case insensitive extensions", () => {
    it("accepts .MD (uppercase)", async () => {
      const parsedDoc = createMockParsedDoc();
      mockParseMarkdown.mockReturnValue(parsedDoc);

      const file = new File(["# Hello"], "TEST.MD", { type: "text/markdown" });
      const req = createMockRequest(file);
      const res = await POST(req);

      expect(res.status).toBe(200);
    });

    it("accepts .TXT (uppercase)", async () => {
      const parsedDoc = createMockParsedDoc();
      mockParseTxt.mockReturnValue(parsedDoc);

      const file = new File(["# Hello"], "TEST.TXT", { type: "text/plain" });
      const req = createMockRequest(file);
      const res = await POST(req);

      expect(res.status).toBe(200);
    });
  });
});
