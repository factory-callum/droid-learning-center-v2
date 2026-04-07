/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import AdminLessonsPage from "../lessons/page";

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
  usePathname: () => "/admin/lessons",
  useSearchParams: () => new URLSearchParams(),
}));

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

const mockFetch = vi.fn();
global.fetch = mockFetch;

const mockLessonsResponse = {
  lessons: [
    {
      id: 1,
      slug: "installing-droid",
      title: "Installing Droid",
      trackId: 1,
      trackSlug: "first-session",
      trackTitle: "First Session",
      description: "How to install Droid",
      duration: 4,
      order: 1,
      status: "published",
    },
    {
      id: 2,
      slug: "login-ui-tour",
      title: "Login & UI Tour",
      trackId: 1,
      trackSlug: "first-session",
      trackTitle: "First Session",
      description: "Tour of the UI",
      duration: 5,
      order: 2,
      status: "draft",
    },
    {
      id: 7,
      slug: "agents-md",
      title: "AGENTS.md",
      trackId: 2,
      trackSlug: "project-setup",
      trackTitle: "Project Setup",
      description: "Setting up AGENTS.md",
      duration: 3,
      order: 1,
      status: "published",
    },
  ],
};

const mockTracksResponse = {
  tracks: [
    { id: 1, slug: "first-session", title: "First Session" },
    { id: 2, slug: "project-setup", title: "Project Setup" },
  ],
};

function setupFetchMock() {
  mockFetch.mockImplementation((url: string) => {
    if (url.includes("/api/admin/lessons")) {
      return Promise.resolve({
        ok: true,
        json: async () => mockLessonsResponse,
      });
    }
    if (url.includes("/api/admin/tracks")) {
      return Promise.resolve({
        ok: true,
        json: async () => mockTracksResponse,
      });
    }
    return Promise.resolve({ ok: false, json: async () => ({}) });
  });
}

describe("AdminLessonsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockReset();
  });

  it("renders lessons heading after data loads", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
        /lessons/i
      );
    });
  });

  it("shows loading state initially", () => {
    mockFetch.mockImplementation(() => new Promise(() => {}));
    render(<AdminLessonsPage />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it("groups lessons by track", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(screen.getByText("First Session")).toBeInTheDocument();
    });

    expect(screen.getByText("Project Setup")).toBeInTheDocument();
    expect(screen.getByText("Installing Droid")).toBeInTheDocument();
    expect(screen.getByText("Login & UI Tour")).toBeInTheDocument();
    expect(screen.getByText("AGENTS.md")).toBeInTheDocument();
  });

  it("shows Create Lesson button", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /create lesson/i })
      ).toBeInTheDocument();
    });
  });

  it("shows Edit and Delete buttons for each lesson", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      const editButtons = screen.getAllByRole("button", { name: /edit/i });
      expect(editButtons).toHaveLength(3);
    });

    const deleteButtons = screen.getAllByRole("button", { name: /delete/i });
    expect(deleteButtons).toHaveLength(3);
  });

  it("opens create form with track selector", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /create lesson/i })
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /create lesson/i }));

    const titleInput = document.getElementById("lesson-title") as HTMLInputElement;
    expect(titleInput).toBeInTheDocument();

    const trackSelect = document.getElementById("lesson-track") as HTMLSelectElement;
    expect(trackSelect).toBeInTheDocument();
    expect(trackSelect.options.length).toBeGreaterThan(1);
  });

  it("shows validation error for empty title on create", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /create lesson/i })
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /create lesson/i }));

    // Submit with empty title — get the form submit button (last matching)
    const submitButtons = screen.getAllByRole("button", { name: /create lesson/i });
    fireEvent.click(submitButtons[submitButtons.length - 1]);

    await waitFor(() => {
      expect(screen.getByText(/title is required/i)).toBeInTheDocument();
    });
  });

  it("shows validation error for missing track on create", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /create lesson/i })
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /create lesson/i }));

    // Fill title but not track
    const titleInput = document.getElementById("lesson-title") as HTMLInputElement;
    fireEvent.change(titleInput, { target: { value: "New Lesson" } });

    const submitButtons = screen.getAllByRole("button", { name: /create lesson/i });
    fireEvent.click(submitButtons[submitButtons.length - 1]);

    await waitFor(() => {
      expect(screen.getByText(/track.*required/i)).toBeInTheDocument();
    });
  });

  it("opens edit form with pre-filled data", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(screen.getByText("Installing Droid")).toBeInTheDocument();
    });

    const editButtons = screen.getAllByRole("button", { name: /edit/i });
    fireEvent.click(editButtons[0]);

    const titleInput = document.getElementById("lesson-title") as HTMLInputElement;
    expect(titleInput.value).toBe("Installing Droid");
  });

  it("shows delete confirmation dialog", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(screen.getByText("Installing Droid")).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByRole("button", { name: /^delete$/i });
    fireEvent.click(deleteButtons[0]);

    expect(screen.getByText(/are you sure/i)).toBeInTheDocument();
    // The lesson name appears in the dialog in a <strong> tag
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
  });

  it("cancels delete and preserves lesson", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(screen.getByText("Installing Droid")).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByRole("button", { name: /^delete$/i });
    fireEvent.click(deleteButtons[0]);

    // Cancel
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));

    // Dialog should be closed
    expect(screen.queryByText(/are you sure/i)).not.toBeInTheDocument();

    // Lesson should still be there
    expect(screen.getByText("Installing Droid")).toBeInTheDocument();
  });

  it("shows status badges for lessons", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(screen.getAllByText(/published/i).length).toBeGreaterThan(0);
    });

    expect(screen.getAllByText(/draft/i).length).toBeGreaterThan(0);
  });

  it("shows error state when lessons API fails", async () => {
    mockFetch.mockImplementation((url: string) => {
      if (url.includes("/api/admin/lessons")) {
        return Promise.resolve({
          ok: false,
          json: async () => ({ error: "Unauthorized" }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => mockTracksResponse,
      });
    });

    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(screen.getByText(/error/i)).toBeInTheDocument();
    });
  });

  describe("content-wipe regression fix", () => {
    it("disables save button while content is loading in edit mode", async () => {
      // Mock fetch to return lessons/tracks quickly but delay content fetch
      let resolveContentFetch: ((value: unknown) => void) | null = null;
      mockFetch.mockImplementation((url: string) => {
        if (url.includes("/api/admin/lessons/") && !url.includes("/api/admin/lessons?")) {
          return new Promise((resolve) => {
            resolveContentFetch = resolve;
          });
        }
        if (url.match(/\/api\/admin\/lessons$/)) {
          return Promise.resolve({
            ok: true,
            json: async () => mockLessonsResponse,
          });
        }
        if (url.includes("/api/admin/tracks")) {
          return Promise.resolve({
            ok: true,
            json: async () => mockTracksResponse,
          });
        }
        return Promise.resolve({ ok: false, json: async () => ({}) });
      });

      render(<AdminLessonsPage />);

      await waitFor(() => {
        expect(screen.getByText("Installing Droid")).toBeInTheDocument();
      });

      const editButtons = screen.getAllByRole("button", { name: /edit/i });
      fireEvent.click(editButtons[0]);

      // Save button should be disabled while content hasn't loaded
      await waitFor(() => {
        const saveButton = screen.getByRole("button", { name: /loading content/i });
        expect(saveButton).toBeDisabled();
      });

      // Resolve the content fetch
      resolveContentFetch!({
        ok: true,
        json: async () => ({
          content: [{ type: "paragraph", text: "Loaded content" }],
        }),
      });

      // After content loads, save button should be enabled
      await waitFor(() => {
        expect(screen.getByRole("button", { name: /update lesson/i })).not.toBeDisabled();
      });
    });

    it("disables content textarea while content is loading in edit mode", async () => {
      let resolveContentFetch: ((value: unknown) => void) | null = null;
      mockFetch.mockImplementation((url: string) => {
        if (url.includes("/api/admin/lessons/") && !url.includes("/api/admin/lessons?")) {
          return new Promise((resolve) => {
            resolveContentFetch = resolve;
          });
        }
        if (url.match(/\/api\/admin\/lessons$/)) {
          return Promise.resolve({
            ok: true,
            json: async () => mockLessonsResponse,
          });
        }
        if (url.includes("/api/admin/tracks")) {
          return Promise.resolve({
            ok: true,
            json: async () => mockTracksResponse,
          });
        }
        return Promise.resolve({ ok: false, json: async () => ({}) });
      });

      render(<AdminLessonsPage />);

      await waitFor(() => {
        expect(screen.getByText("Installing Droid")).toBeInTheDocument();
      });

      const editButtons = screen.getAllByRole("button", { name: /edit/i });
      fireEvent.click(editButtons[0]);

      // Content textarea should be disabled while loading
      await waitFor(() => {
        const contentTextarea = document.getElementById("lesson-content") as HTMLTextAreaElement;
        expect(contentTextarea).toBeDisabled();
      });

      // Shows loading indicator text near the content field
      expect(screen.getByText("Loading content…")).toBeInTheDocument();

      // Resolve fetch
      resolveContentFetch!({
        ok: true,
        json: async () => ({
          content: [{ type: "paragraph", text: "Loaded" }],
        }),
      });

      // After loading, textarea should be enabled
      await waitFor(() => {
        const contentTextarea = document.getElementById("lesson-content") as HTMLTextAreaElement;
        expect(contentTextarea).not.toBeDisabled();
      });
    });

    it("does not include content in PUT payload when content was not edited", async () => {
      const putCalls: Record<string, unknown>[] = [];

      mockFetch.mockImplementation((url: string, options?: RequestInit) => {
        // Track PUT calls
        if (options?.method === "PUT" && url.includes("/api/admin/lessons/")) {
          const body = JSON.parse(options.body as string);
          putCalls.push(body);
          return Promise.resolve({
            ok: true,
            json: async () => ({
              id: 1, slug: "installing-droid", title: "Updated Title",
              trackId: 1, description: "How to install Droid",
              duration: 4, order: 1, status: "published",
            }),
          });
        }
        // Content fetch for edit form
        if (url.includes("/api/admin/lessons/1") && !url.includes("/api/admin/lessons?")) {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              content: [{ type: "paragraph", text: "Original content" }],
            }),
          });
        }
        if (url.match(/\/api\/admin\/lessons$/)) {
          return Promise.resolve({
            ok: true,
            json: async () => mockLessonsResponse,
          });
        }
        if (url.includes("/api/admin/tracks")) {
          return Promise.resolve({
            ok: true,
            json: async () => mockTracksResponse,
          });
        }
        return Promise.resolve({ ok: false, json: async () => ({}) });
      });

      render(<AdminLessonsPage />);

      await waitFor(() => {
        expect(screen.getByText("Installing Droid")).toBeInTheDocument();
      });

      // Click edit on first lesson
      const editButtons = screen.getAllByRole("button", { name: /edit/i });
      fireEvent.click(editButtons[0]);

      // Wait for content to load
      await waitFor(() => {
        expect(screen.getByRole("button", { name: /update lesson/i })).not.toBeDisabled();
      });

      // Change only the title, not the content
      const titleInput = document.getElementById("lesson-title") as HTMLInputElement;
      fireEvent.change(titleInput, { target: { value: "Updated Title" } });

      // Submit
      const updateButton = screen.getByRole("button", { name: /update lesson/i });
      fireEvent.click(updateButton);

      await waitFor(() => {
        expect(putCalls.length).toBe(1);
      });

      // The PUT payload should NOT contain a content field since user didn't edit it
      expect(putCalls[0]).not.toHaveProperty("content");
    });

    it("includes content in PUT payload when content was explicitly edited", async () => {
      const putCalls: Record<string, unknown>[] = [];

      mockFetch.mockImplementation((url: string, options?: RequestInit) => {
        if (options?.method === "PUT" && url.includes("/api/admin/lessons/")) {
          const body = JSON.parse(options.body as string);
          putCalls.push(body);
          return Promise.resolve({
            ok: true,
            json: async () => ({
              id: 1, slug: "installing-droid", title: "Installing Droid",
              trackId: 1, description: "How to install Droid",
              duration: 4, order: 1, status: "published",
            }),
          });
        }
        if (url.includes("/api/admin/lessons/1") && !url.includes("/api/admin/lessons?")) {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              content: [{ type: "paragraph", text: "Original content" }],
            }),
          });
        }
        if (url.match(/\/api\/admin\/lessons$/)) {
          return Promise.resolve({
            ok: true,
            json: async () => mockLessonsResponse,
          });
        }
        if (url.includes("/api/admin/tracks")) {
          return Promise.resolve({
            ok: true,
            json: async () => mockTracksResponse,
          });
        }
        return Promise.resolve({ ok: false, json: async () => ({}) });
      });

      render(<AdminLessonsPage />);

      await waitFor(() => {
        expect(screen.getByText("Installing Droid")).toBeInTheDocument();
      });

      const editButtons = screen.getAllByRole("button", { name: /edit/i });
      fireEvent.click(editButtons[0]);

      // Wait for content to load
      await waitFor(() => {
        expect(screen.getByRole("button", { name: /update lesson/i })).not.toBeDisabled();
      });

      // Edit the content field
      const contentTextarea = document.getElementById("lesson-content") as HTMLTextAreaElement;
      fireEvent.change(contentTextarea, {
        target: { value: '[{"type":"paragraph","text":"Edited content"}]' },
      });

      // Submit
      const updateButton = screen.getByRole("button", { name: /update lesson/i });
      fireEvent.click(updateButton);

      await waitFor(() => {
        expect(putCalls.length).toBe(1);
      });

      // The PUT payload SHOULD contain a content field since user edited it
      expect(putCalls[0]).toHaveProperty("content");
      expect(putCalls[0].content).toEqual([{ type: "paragraph", text: "Edited content" }]);
    });

    it("keeps save disabled if content fetch fails", async () => {
      mockFetch.mockImplementation((url: string) => {
        if (url.includes("/api/admin/lessons/") && !url.includes("/api/admin/lessons?")) {
          return Promise.reject(new Error("Network error"));
        }
        if (url.match(/\/api\/admin\/lessons$/)) {
          return Promise.resolve({
            ok: true,
            json: async () => mockLessonsResponse,
          });
        }
        if (url.includes("/api/admin/tracks")) {
          return Promise.resolve({
            ok: true,
            json: async () => mockTracksResponse,
          });
        }
        return Promise.resolve({ ok: false, json: async () => ({}) });
      });

      render(<AdminLessonsPage />);

      await waitFor(() => {
        expect(screen.getByText("Installing Droid")).toBeInTheDocument();
      });

      const editButtons = screen.getAllByRole("button", { name: /edit/i });
      fireEvent.click(editButtons[0]);

      // After failed fetch, save button should remain disabled
      await waitFor(() => {
        const saveButton = screen.getByRole("button", { name: /loading content/i });
        expect(saveButton).toBeDisabled();
      });

      // Wait a bit to make sure it stays disabled
      await new Promise((r) => setTimeout(r, 100));
      const saveButton = screen.getByRole("button", { name: /loading content/i });
      expect(saveButton).toBeDisabled();
    });
  });
});
