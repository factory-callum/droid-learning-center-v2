/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ApiTrack } from "@/types";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: () => "/tracks",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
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

// Mock useAuth
let mockUser: { name: string; email: string } | null = null;
vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    user: mockUser,
    isAuthenticated: mockUser !== null,
    login: vi.fn(),
    loginSSO: vi.fn(),
    logout: vi.fn(),
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock content service (DB queries)
const mockTracks: ApiTrack[] = [
  { id: 1, slug: "first-session", title: "First Session", description: "Get up and running with Droid — install it, explore the interface, and run your first commands.", lessonCount: 6, requiresAuth: false, order: 1, duration: 22, firstLessonSlug: "installing-droid" },
  { id: 2, slug: "project-setup", title: "Project Setup", description: "Configure your projects for maximum AI-assisted productivity with AGENTS.md, model selection, and code review.", lessonCount: 5, requiresAuth: false, order: 2, duration: 19, firstLessonSlug: "agents-md" },
  { id: 3, slug: "daily-workflow", title: "Daily Workflow", description: "Master prompting, context management, specification mode, and other daily patterns to become a power user.", lessonCount: 6, requiresAuth: true, order: 3, duration: 24, firstLessonSlug: "effective-prompting" },
  { id: 4, slug: "customization", title: "Customization & Automation", description: "Extend Droid with custom droids, skills, hooks, headless mode, and MCP integrations.", lessonCount: 5, requiresAuth: true, order: 4, duration: 20, firstLessonSlug: "custom-droids" },
  { id: 5, slug: "scaling-up", title: "Scaling Up", description: "Tackle large-scale features and orchestrated multi-agent missions for enterprise projects.", lessonCount: 5, requiresAuth: true, order: 5, duration: 20, firstLessonSlug: "agent-readiness" },
];

vi.mock("@/lib/content-service", () => ({
  getAllTracks: () => mockTracks,
}));

import TracksPage from "@/app/tracks/page";

describe("Tracks Page", () => {
  beforeEach(() => {
    mockUser = null;
    window.localStorage.removeItem("dlc-progress");
  });

  it("renders the page title 'Learning Tracks'", () => {
    render(<TracksPage />);
    expect(screen.getByText("Learning Tracks")).toBeInTheDocument();
  });

  it("renders all 5 track cards", () => {
    render(<TracksPage />);
    expect(screen.getByText("First Session")).toBeInTheDocument();
    expect(screen.getByText("Project Setup")).toBeInTheDocument();
    expect(screen.getByText("Daily Workflow")).toBeInTheDocument();
    expect(screen.getByText("Customization & Automation")).toBeInTheDocument();
    expect(screen.getByText("Scaling Up")).toBeInTheDocument();
  });

  it("renders tracks in canonical order (Track 1 through Track 5)", () => {
    render(<TracksPage />);
    const trackLabels = screen.getAllByText(/^Track \d$/);
    expect(trackLabels).toHaveLength(5);
    expect(trackLabels[0]).toHaveTextContent("Track 1");
    expect(trackLabels[1]).toHaveTextContent("Track 2");
    expect(trackLabels[2]).toHaveTextContent("Track 3");
    expect(trackLabels[3]).toHaveTextContent("Track 4");
    expect(trackLabels[4]).toHaveTextContent("Track 5");
  });

  it("shows lesson counts for each track", () => {
    render(<TracksPage />);
    // Track 1 has 6 lessons, Track 3 has 6 lessons
    const sixLessons = screen.getAllByText("6 lessons");
    expect(sixLessons.length).toBe(2);
    // Tracks 2, 4, 5 have 5 lessons each
    const fiveLessons = screen.getAllByText("5 lessons");
    expect(fiveLessons.length).toBe(3);
  });

  it("shows lock indicators for tracks 3-5 when unauthenticated", () => {
    render(<TracksPage />);
    const lockLabels = screen.getAllByText("Login required");
    expect(lockLabels).toHaveLength(3);
  });

  it("does not show lock indicators when authenticated", () => {
    mockUser = { name: "test", email: "test@test.com" };
    render(<TracksPage />);
    expect(screen.queryByText("Login required")).not.toBeInTheDocument();
  });

  it("shows progress bars for each track", () => {
    render(<TracksPage />);
    const progressBars = screen.getAllByRole("progressbar");
    expect(progressBars).toHaveLength(5);
  });

  it("all progress bars start at 0%", () => {
    render(<TracksPage />);
    const progressBars = screen.getAllByRole("progressbar");
    for (const bar of progressBars) {
      expect(bar).toHaveAttribute("aria-valuenow", "0");
    }
  });

  it("track descriptions are rendered", () => {
    render(<TracksPage />);
    expect(
      screen.getByText(/Get up and running with Droid/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Configure your projects for maximum AI-assisted productivity/),
    ).toBeInTheDocument();
  });

  it("gated track cards link to track route even when unauthenticated", () => {
    render(<TracksPage />);
    // Auth gating happens at the lesson level via LoginGate, not at the track card level
    const workflowCard = screen.getByText("Daily Workflow").closest("a");
    expect(workflowCard).toHaveAttribute(
      "href",
      "/tracks/daily-workflow/effective-prompting",
    );
  });

  it("gated track cards link to first lesson when authenticated", () => {
    mockUser = { name: "test", email: "test@test.com" };
    render(<TracksPage />);
    const workflowCard = screen.getByText("Daily Workflow").closest("a");
    expect(workflowCard).toHaveAttribute(
      "href",
      "/tracks/daily-workflow/effective-prompting",
    );
  });
});
