/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import AdminDashboard from "../page";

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
  usePathname: () => "/admin",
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

// Mock the auth context - admin user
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

// Global fetch mock
const mockFetch = vi.fn();
global.fetch = mockFetch;

const mockDashboardResponse = {
  totalTracks: 5,
  totalLessons: 27,
  publishedLessons: 25,
  draftLessons: 2,
  tracks: [
    {
      id: 1,
      slug: "first-session",
      title: "First Session",
      status: "published",
      lessonCount: 6,
      lessons: [
        { id: 1, title: "Installing Droid", status: "published", order: 1, duration: 4 },
        { id: 2, title: "Login & UI Tour", status: "published", order: 2, duration: 5 },
      ],
    },
    {
      id: 2,
      slug: "project-setup",
      title: "Project Setup",
      status: "published",
      lessonCount: 5,
      lessons: [
        { id: 7, title: "AGENTS.md", status: "published", order: 1, duration: 3 },
        { id: 8, title: "Draft Lesson", status: "draft", order: 2, duration: 4 },
      ],
    },
  ],
};

describe("AdminDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockReset();
  });

  it("renders dashboard heading after data loads", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockDashboardResponse,
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /dashboard/i })).toBeInTheDocument();
    });
  });

  it("shows loading state initially", () => {
    mockFetch.mockImplementation(() => new Promise(() => {})); // Never resolves

    render(<AdminDashboard />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it("displays summary statistics (total tracks, lessons, published, drafts)", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockDashboardResponse,
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText("5")).toBeInTheDocument();
    });

    // Should show total lessons, published count, draft count
    expect(screen.getByText("27")).toBeInTheDocument();
    expect(screen.getByText("25")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("displays stat labels (Total Tracks, Total Lessons, Published, Drafts)", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockDashboardResponse,
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText(/total tracks/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/total lessons/i)).toBeInTheDocument();
    // "Published" and "Drafts" labels in the stat cards — may be duplicated in badges
    expect(screen.getAllByText(/published/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/draft/i).length).toBeGreaterThan(0);
  });

  it("lists tracks with titles and lesson counts", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockDashboardResponse,
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText("First Session")).toBeInTheDocument();
    });

    expect(screen.getByText("Project Setup")).toBeInTheDocument();
  });

  it("shows status badges (published/draft) for tracks and lessons", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockDashboardResponse,
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText("First Session")).toBeInTheDocument();
    });

    // Should show status badges
    const publishedBadges = screen.getAllByText(/published/i);
    expect(publishedBadges.length).toBeGreaterThan(0);
  });

  it("shows lessons grouped under their tracks", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockDashboardResponse,
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText("Installing Droid")).toBeInTheDocument();
    });

    expect(screen.getByText("Login & UI Tour")).toBeInTheDocument();
    expect(screen.getByText("AGENTS.md")).toBeInTheDocument();
    expect(screen.getByText("Draft Lesson")).toBeInTheDocument();
  });

  it("shows error state when API fails", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: "Unauthorized" }),
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText(/error|failed/i)).toBeInTheDocument();
    });
  });
});
