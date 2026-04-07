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
});
