/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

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
    expect(screen.getByText("Getting Started")).toBeInTheDocument();
    expect(screen.getByText("Project Setup")).toBeInTheDocument();
    expect(screen.getByText("Workflow Optimization")).toBeInTheDocument();
    expect(screen.getByText("Advanced Configuration")).toBeInTheDocument();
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
    // Multiple tracks have 3 lessons (track 1, 2, and 3)
    const threeLesson = screen.getAllByText("3 lessons");
    expect(threeLesson.length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText("4 lessons")).toBeDefined();
    expect(screen.getByText("2 lessons")).toBeDefined();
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
      screen.getByText(/Learn the fundamentals of Factory and Droid/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Configure your projects for maximum AI-assisted productivity/),
    ).toBeInTheDocument();
  });

  it("gated track cards link to track route even when unauthenticated", () => {
    render(<TracksPage />);
    // Auth gating happens at the lesson level via LoginGate, not at the track card level
    const workflowCard = screen.getByText("Workflow Optimization").closest("a");
    expect(workflowCard).toHaveAttribute(
      "href",
      "/tracks/workflow-optimization/specification-mode",
    );
  });

  it("gated track cards link to first lesson when authenticated", () => {
    mockUser = { name: "test", email: "test@test.com" };
    render(<TracksPage />);
    const workflowCard = screen.getByText("Workflow Optimization").closest("a");
    expect(workflowCard).toHaveAttribute(
      "href",
      "/tracks/workflow-optimization/specification-mode",
    );
  });
});
