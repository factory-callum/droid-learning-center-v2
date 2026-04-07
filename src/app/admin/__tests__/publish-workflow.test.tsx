/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import AdminLessonsPage from "../lessons/page";
import AdminTracksPage from "../tracks/page";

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

describe("Publish/Unpublish Workflow - Lessons Page", () => {
  const mockLessonsResponse = {
    lessons: [
      {
        id: 1,
        slug: "installing-droid",
        title: "Installing Droid",
        trackId: 1,
        trackSlug: "first-session",
        trackTitle: "First Session",
        description: "How to install",
        duration: 4,
        order: 1,
        status: "published",
      },
      {
        id: 2,
        slug: "draft-lesson",
        title: "Draft Lesson",
        trackId: 1,
        trackSlug: "first-session",
        trackTitle: "First Session",
        description: "A draft lesson",
        duration: 3,
        order: 2,
        status: "draft",
      },
    ],
  };

  const mockTracksResponse = {
    tracks: [{ id: 1, slug: "first-session", title: "First Session" }],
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

  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockReset();
  });

  it("shows Publish button for draft lessons", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(screen.getByText("Draft Lesson")).toBeInTheDocument();
    });

    // There should be a "Publish" button for draft lesson
    expect(screen.getByRole("button", { name: "Publish" })).toBeInTheDocument();
  });

  it("shows Unpublish button for published lessons", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(screen.getByText("Installing Droid")).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: "Unpublish" })).toBeInTheDocument();
  });

  it("calls publish API when Publish button is clicked", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Publish" })).toBeInTheDocument();
    });

    // Click the Publish button
    fireEvent.click(screen.getByRole("button", { name: "Publish" }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        "/api/admin/lessons/2/publish",
        expect.objectContaining({ method: "POST" })
      );
    });
  });

  it("calls unpublish API when Unpublish button is clicked", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Unpublish" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Unpublish" }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        "/api/admin/lessons/1/unpublish",
        expect.objectContaining({ method: "POST" })
      );
    });
  });

  it("shows Preview link for draft lessons", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(screen.getByText("Draft Lesson")).toBeInTheDocument();
    });

    const previewLink = screen.getByRole("link", { name: "Preview" });
    expect(previewLink).toBeInTheDocument();
    expect(previewLink).toHaveAttribute(
      "href",
      "/tracks/first-session/draft-lesson?preview=true"
    );
  });

  it("does not show Preview link for published lessons", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(screen.getByText("Installing Droid")).toBeInTheDocument();
    });

    // Only one Preview link should exist (for draft lesson)
    const previewLinks = screen.getAllByRole("link", { name: "Preview" });
    expect(previewLinks).toHaveLength(1);
  });

  it("shows error when publish API fails", async () => {
    setupFetchMock();
    render(<AdminLessonsPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Publish" })).toBeInTheDocument();
    });

    // Override fetch to fail for publish
    mockFetch.mockImplementation((url: string) => {
      if (typeof url === "string" && url.includes("/publish")) {
        return Promise.resolve({
          ok: false,
          json: async () => ({ error: "Server error" }),
        });
      }
      if (typeof url === "string" && url.includes("/api/admin/lessons")) {
        return Promise.resolve({
          ok: true,
          json: async () => mockLessonsResponse,
        });
      }
      if (typeof url === "string" && url.includes("/api/admin/tracks")) {
        return Promise.resolve({
          ok: true,
          json: async () => mockTracksResponse,
        });
      }
      return Promise.resolve({ ok: false, json: async () => ({}) });
    });

    fireEvent.click(screen.getByRole("button", { name: "Publish" }));

    await waitFor(() => {
      expect(screen.getByText(/server error/i)).toBeInTheDocument();
    });
  });
});

describe("Publish/Unpublish Workflow - Tracks Page", () => {
  const mockTracksResponse = {
    tracks: [
      {
        id: 1,
        slug: "first-session",
        title: "First Session",
        description: "Getting started",
        requiresAuth: false,
        order: 1,
        status: "published",
        lessonCount: 6,
      },
      {
        id: 2,
        slug: "new-track",
        title: "New Track",
        description: "A draft track",
        requiresAuth: false,
        order: 2,
        status: "draft",
        lessonCount: 0,
      },
    ],
  };

  function setupFetchMock() {
    mockFetch.mockImplementation((url: string) => {
      if (url.includes("/api/admin/tracks")) {
        return Promise.resolve({
          ok: true,
          json: async () => mockTracksResponse,
        });
      }
      return Promise.resolve({ ok: false, json: async () => ({}) });
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockReset();
  });

  it("shows Publish button for draft tracks", async () => {
    setupFetchMock();
    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByText("New Track")).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: "Publish" })).toBeInTheDocument();
  });

  it("shows Unpublish button for published tracks", async () => {
    setupFetchMock();
    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByText("First Session")).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: "Unpublish" })).toBeInTheDocument();
  });

  it("calls publish API when Publish button is clicked", async () => {
    setupFetchMock();
    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Publish" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Publish" }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        "/api/admin/tracks/2/publish",
        expect.objectContaining({ method: "POST" })
      );
    });
  });

  it("calls unpublish API when Unpublish button is clicked", async () => {
    setupFetchMock();
    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Unpublish" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Unpublish" }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        "/api/admin/tracks/1/unpublish",
        expect.objectContaining({ method: "POST" })
      );
    });
  });

  it("shows error when unpublish API fails", async () => {
    setupFetchMock();
    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Unpublish" })).toBeInTheDocument();
    });

    mockFetch.mockImplementation((url: string) => {
      if (typeof url === "string" && url.includes("/unpublish")) {
        return Promise.resolve({
          ok: false,
          json: async () => ({ error: "Cannot unpublish" }),
        });
      }
      if (typeof url === "string" && url.includes("/api/admin/tracks")) {
        return Promise.resolve({
          ok: true,
          json: async () => mockTracksResponse,
        });
      }
      return Promise.resolve({ ok: false, json: async () => ({}) });
    });

    fireEvent.click(screen.getByRole("button", { name: "Unpublish" }));

    await waitFor(() => {
      expect(screen.getByText(/cannot unpublish/i)).toBeInTheDocument();
    });
  });
});
