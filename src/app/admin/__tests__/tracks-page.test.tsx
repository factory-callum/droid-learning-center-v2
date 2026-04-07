/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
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
  usePathname: () => "/admin/tracks",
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

const mockTracksResponse = {
  tracks: [
    {
      id: 1,
      slug: "first-session",
      title: "First Session",
      description: "Getting started with Droid",
      requiresAuth: false,
      order: 1,
      status: "published",
      lessonCount: 6,
    },
    {
      id: 2,
      slug: "project-setup",
      title: "Project Setup",
      description: "Setting up your project",
      requiresAuth: true,
      order: 2,
      status: "draft",
      lessonCount: 5,
    },
  ],
};

describe("AdminTracksPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockReset();
  });

  it("renders tracks heading after data loads", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTracksResponse,
    });

    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /tracks/i })).toBeInTheDocument();
    });
  });

  it("shows loading state initially", () => {
    mockFetch.mockImplementation(() => new Promise(() => {}));
    render(<AdminTracksPage />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it("displays track titles and status badges", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTracksResponse,
    });

    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByText("First Session")).toBeInTheDocument();
    });

    expect(screen.getByText("Project Setup")).toBeInTheDocument();
    expect(screen.getAllByText(/published/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/draft/i).length).toBeGreaterThan(0);
  });

  it("shows Create Track button", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTracksResponse,
    });

    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /create track/i })).toBeInTheDocument();
    });
  });

  it("shows Edit and Delete buttons for each track", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTracksResponse,
    });

    render(<AdminTracksPage />);

    await waitFor(() => {
      const editButtons = screen.getAllByRole("button", { name: /edit/i });
      expect(editButtons).toHaveLength(2);
    });

    const deleteButtons = screen.getAllByRole("button", { name: /delete/i });
    expect(deleteButtons).toHaveLength(2);
  });

  it("opens create form when Create Track is clicked", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTracksResponse,
    });

    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /create track/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /create track/i }));

    expect(screen.getByLabelText(/title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
  });

  it("shows validation error for empty title on create", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTracksResponse,
    });

    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /create track/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /create track/i }));

    // Submit with empty title — find the submit button inside the form
    const submitButtons = screen.getAllByRole("button", { name: /create track/i });
    const submitBtn = submitButtons[submitButtons.length - 1]; // modal submit
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/title is required/i)).toBeInTheDocument();
    });
  });

  it("opens edit form with pre-filled data", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTracksResponse,
    });

    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByText("First Session")).toBeInTheDocument();
    });

    const editButtons = screen.getAllByRole("button", { name: /edit/i });
    fireEvent.click(editButtons[0]);

    const titleInput = screen.getByLabelText(/title/i) as HTMLInputElement;
    expect(titleInput.value).toBe("First Session");
  });

  it("shows delete confirmation dialog with lesson count warning", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTracksResponse,
    });

    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByText("First Session")).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByRole("button", { name: /^delete$/i });
    fireEvent.click(deleteButtons[0]);

    expect(screen.getByText(/are you sure/i)).toBeInTheDocument();
    // Check the warning mentions lessons will be deleted
    expect(screen.getByText(/will also be deleted/i)).toBeInTheDocument();
  });

  it("cancels delete and preserves track", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTracksResponse,
    });

    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByText("First Session")).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByRole("button", { name: /^delete$/i });
    fireEvent.click(deleteButtons[0]);

    // Cancel
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));

    // Dialog should be closed
    expect(screen.queryByText(/are you sure/i)).not.toBeInTheDocument();

    // Track should still be there
    expect(screen.getByText("First Session")).toBeInTheDocument();
  });

  it("shows error state when API fails", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: "Unauthorized" }),
    });

    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByText(/error/i)).toBeInTheDocument();
    });
  });

  it("shows auth required badge for protected tracks", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTracksResponse,
    });

    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByText(/auth required/i)).toBeInTheDocument();
    });
  });

  it("shows lesson count for each track", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockTracksResponse,
    });

    render(<AdminTracksPage />);

    await waitFor(() => {
      expect(screen.getByText(/6 lessons/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/5 lessons/i)).toBeInTheDocument();
  });
});
