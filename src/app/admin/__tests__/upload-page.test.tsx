/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import UploadPage from "../upload/page";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/admin/upload",
  useSearchParams: () => new URLSearchParams(),
}));

// Mock next/link
vi.mock("next/link", () => ({
  __esModule: true,
  default: ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

// Mock the auth context - default: admin user
const mockAuthValue = {
  user: { name: "Admin", email: "admin@factory.ai", isAdmin: true },
  isAuthenticated: true,
  loading: false,
  login: vi.fn(),
  loginSSO: vi.fn(),
  logout: vi.fn(),
};

vi.mock("@/lib/auth", () => ({
  useAuth: () => mockAuthValue,
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock ContentRenderer to avoid deep dependency issues
vi.mock("@/components/ContentRenderer", () => ({
  ContentRenderer: ({ content }: { content: Array<{ type: string; text?: string }> }) => (
    <div data-testid="content-renderer">
      {content.map((block, i) => (
        <div key={i} data-block-type={block.type}>
          {block.text || ""}
        </div>
      ))}
    </div>
  ),
}));

// Global fetch mock
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe("UploadPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockReset();
  });

  it("renders upload area with drag-and-drop zone", () => {
    render(<UploadPage />);

    expect(screen.getByText("Upload Document")).toBeInTheDocument();
    expect(
      screen.getByText(/Drag & drop a file here, or click to browse/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Supported formats: .md, .docx, .txt/)
    ).toBeInTheDocument();
  });

  it("shows format guide link", () => {
    render(<UploadPage />);

    const link = screen.getByTestId("format-guide-link");
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/admin/format-guide");
    expect(link).toHaveTextContent("View format guide");
  });

  it("has file input restricted to .md, .docx, .txt", () => {
    render(<UploadPage />);

    const input = screen.getByTestId("file-input");
    expect(input).toHaveAttribute("accept", ".md,.docx,.txt");
  });

  it("shows error for unsupported file type via drag-and-drop", async () => {
    render(<UploadPage />);

    const dropzone = screen.getByTestId("upload-dropzone");
    const file = new File(["pdf content"], "document.pdf", {
      type: "application/pdf",
    });

    // Simulate drag-and-drop (bypasses accept attribute)
    const dataTransfer = {
      files: [file],
      types: ["Files"],
    };

    await fireEvent.drop(dropzone, { dataTransfer });

    expect(screen.getByTestId("upload-error")).toBeInTheDocument();
    expect(screen.getByTestId("upload-error")).toHaveTextContent(
      /not supported/
    );
  });

  it("shows error for oversized file", async () => {
    const user = userEvent.setup();
    render(<UploadPage />);

    const input = screen.getByTestId("file-input");
    const content = "x".repeat(6 * 1024 * 1024);
    const file = new File([content], "large.md", { type: "text/markdown" });
    await user.upload(input, file);

    expect(screen.getByTestId("upload-error")).toBeInTheDocument();
    expect(screen.getByTestId("upload-error")).toHaveTextContent(/exceeds/);
  });

  it("shows error for empty file", async () => {
    const user = userEvent.setup();
    render(<UploadPage />);

    const input = screen.getByTestId("file-input");
    const file = new File([""], "empty.md", { type: "text/markdown" });
    await user.upload(input, file);

    expect(screen.getByTestId("upload-error")).toBeInTheDocument();
    expect(screen.getByTestId("upload-error")).toHaveTextContent(/empty/);
  });

  it("uploads .md file and shows parsed preview", async () => {
    const user = userEvent.setup();

    const mockResponse = {
      filename: "test.md",
      fileSize: 100,
      fileType: ".md",
      parsed: {
        title: "Test Title",
        description: "Test description",
        duration: 3,
        sections: [
          { type: "paragraph", text: "Hello world" },
          { type: "heading", level: 2, text: "Section One" },
        ],
        warnings: [],
      },
    };

    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      })
      // Tracks fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ tracks: [{ id: 1, title: "Track 1", slug: "track-1" }] }),
      });

    render(<UploadPage />);

    const input = screen.getByTestId("file-input");
    const file = new File(["# Test\n\nHello"], "test.md", {
      type: "text/markdown",
    });
    await user.upload(input, file);

    await waitFor(() => {
      expect(screen.getByTestId("parsed-preview")).toBeInTheDocument();
    });

    // Check title is editable
    const titleInput = screen.getByTestId("edit-title");
    expect(titleInput).toHaveValue("Test Title");

    // Check file info
    expect(screen.getByText("test.md")).toBeInTheDocument();
    expect(screen.getByText("3 min")).toBeInTheDocument();
  });

  it("allows editing the title", async () => {
    const user = userEvent.setup();

    const mockResponse = {
      filename: "test.md",
      fileSize: 100,
      fileType: ".md",
      parsed: {
        title: "Original Title",
        description: "Desc",
        duration: 2,
        sections: [{ type: "paragraph", text: "Content" }],
        warnings: [],
      },
    };

    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => mockResponse })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ tracks: [{ id: 1, title: "Track", slug: "t" }] }),
      });

    render(<UploadPage />);

    const input = screen.getByTestId("file-input");
    const file = new File(["content"], "test.md", { type: "text/markdown" });
    await user.upload(input, file);

    await waitFor(() => {
      expect(screen.getByTestId("edit-title")).toBeInTheDocument();
    });

    const titleInput = screen.getByTestId("edit-title");
    await user.clear(titleInput);
    await user.type(titleInput, "New Title");
    expect(titleInput).toHaveValue("New Title");
  });

  it("shows parse warnings when present", async () => {
    const user = userEvent.setup();

    const mockResponse = {
      filename: "test.md",
      fileSize: 50,
      fileType: ".md",
      parsed: {
        title: "Test",
        description: "",
        duration: 1,
        sections: [],
        warnings: [{ message: "Unclosed code block" }],
      },
    };

    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => mockResponse })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ tracks: [] }),
      });

    render(<UploadPage />);

    const input = screen.getByTestId("file-input");
    const file = new File(["bad content"], "test.md", { type: "text/markdown" });
    await user.upload(input, file);

    await waitFor(() => {
      expect(screen.getByText("Unclosed code block")).toBeInTheDocument();
    });
  });

  it("shows upload error from API response", async () => {
    const user = userEvent.setup();

    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: "Server error occurred" }),
    });

    render(<UploadPage />);

    const input = screen.getByTestId("file-input");
    const file = new File(["content"], "test.md", { type: "text/markdown" });
    await user.upload(input, file);

    await waitFor(() => {
      expect(screen.getByTestId("upload-error")).toBeInTheDocument();
    });
    expect(screen.getByTestId("upload-error")).toHaveTextContent(
      "Server error occurred"
    );
  });

  it("shows quiz editor when preview has quizzes", async () => {
    const user = userEvent.setup();

    const mockResponse = {
      filename: "quiz.md",
      fileSize: 200,
      fileType: ".md",
      parsed: {
        title: "Quiz Lesson",
        description: "A quiz lesson",
        duration: 4,
        sections: [
          {
            type: "quiz",
            question: "What is 1+1?",
            options: ["1", "2", "3"],
            correctIndex: 1,
            explanation: "Basic math",
          },
        ],
        warnings: [],
      },
    };

    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => mockResponse })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ tracks: [{ id: 1, title: "T", slug: "t" }] }),
      });

    render(<UploadPage />);

    const input = screen.getByTestId("file-input");
    const file = new File(["quiz"], "quiz.md", { type: "text/markdown" });
    await user.upload(input, file);

    await waitFor(() => {
      expect(screen.getByTestId("edit-quiz-0")).toBeInTheDocument();
    });

    // Check quiz question is editable
    const questionInput = screen.getByTestId("edit-quiz-question-0");
    expect(questionInput).toHaveValue("What is 1+1?");

    // Check options are editable
    expect(screen.getByTestId("edit-quiz-option-0-0")).toHaveValue("1");
    expect(screen.getByTestId("edit-quiz-option-0-1")).toHaveValue("2");

    // Check correct answer badge is visible on the correct option (index 1)
    const correctBadge = screen.getByTestId("correct-answer-badge-0");
    expect(correctBadge).toBeInTheDocument();
    expect(correctBadge).toHaveTextContent("✓ Correct");
  });

  it("saves draft successfully", async () => {
    const user = userEvent.setup();

    const mockResponse = {
      filename: "test.md",
      fileSize: 100,
      fileType: ".md",
      parsed: {
        title: "Draft Lesson",
        description: "Desc",
        duration: 3,
        sections: [{ type: "paragraph", text: "Content" }],
        warnings: [],
      },
    };

    mockFetch
      // Upload response
      .mockResolvedValueOnce({ ok: true, json: async () => mockResponse })
      // Tracks fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ tracks: [{ id: 1, title: "Track 1", slug: "track-1" }] }),
      })
      // Save draft response
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 42, title: "Draft Lesson", status: "draft" }),
      });

    render(<UploadPage />);

    const input = screen.getByTestId("file-input");
    const file = new File(["content"], "test.md", { type: "text/markdown" });
    await user.upload(input, file);

    await waitFor(() => {
      expect(screen.getByTestId("save-draft-button")).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("save-draft-button"));

    await waitFor(() => {
      expect(screen.getByTestId("save-success")).toBeInTheDocument();
    });
    expect(screen.getByTestId("save-success")).toHaveTextContent(
      /Draft.*saved successfully/
    );
  });

  it("saves draft with quiz blocks included in content AND in quizzes array", async () => {
    const user = userEvent.setup();

    const mockResponse = {
      filename: "quiz-lesson.md",
      fileSize: 300,
      fileType: ".md",
      parsed: {
        title: "Quiz Lesson",
        description: "Has a quiz",
        duration: 5,
        sections: [
          { type: "paragraph", text: "Intro text" },
          { type: "code", language: "bash", code: "echo hello" },
          {
            type: "quiz",
            question: "What is 2+2?",
            options: ["3", "4", "5"],
            correctIndex: 1,
            explanation: "Simple math",
          },
          { type: "callout", calloutType: "tip", text: "Remember this!" },
        ],
        warnings: [],
      },
    };

    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => mockResponse })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          tracks: [{ id: 1, title: "Track 1", slug: "track-1" }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 99,
          title: "Quiz Lesson",
          status: "draft",
        }),
      });

    render(<UploadPage />);

    const input = screen.getByTestId("file-input");
    const file = new File(["quiz content"], "quiz-lesson.md", {
      type: "text/markdown",
    });
    await user.upload(input, file);

    await waitFor(() => {
      expect(screen.getByTestId("save-draft-button")).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("save-draft-button"));

    await waitFor(() => {
      expect(screen.getByTestId("save-success")).toBeInTheDocument();
    });

    // Verify the POST body sent to the API
    const saveFetchCall = mockFetch.mock.calls[2]; // 3rd call = save draft
    expect(saveFetchCall[0]).toBe("/api/admin/lessons");

    const body = JSON.parse(saveFetchCall[1].body);

    // Content should include ALL blocks (including quiz blocks)
    expect(body.content).toHaveLength(4);
    expect(body.content[0].type).toBe("paragraph");
    expect(body.content[1].type).toBe("code");
    expect(body.content[2].type).toBe("quiz");
    expect(body.content[2].question).toBe("What is 2+2?");
    expect(body.content[3].type).toBe("callout");

    // Quizzes should also be sent separately
    expect(body.quizzes).toHaveLength(1);
    expect(body.quizzes[0].question).toBe("What is 2+2?");
    expect(body.quizzes[0].options).toEqual(["3", "4", "5"]);
    expect(body.quizzes[0].correctIndex).toBe(1);
    expect(body.quizzes[0].explanation).toBe("Simple math");
  });
});
