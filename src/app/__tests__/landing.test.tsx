/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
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

import HomePage from "@/app/page";

describe("Landing Page", () => {
  beforeEach(() => {
    mockUser = null;
    window.localStorage.removeItem("dlc-progress");
  });

  it("renders the hero headline 'Become a Droid Whisperer'", () => {
    render(<HomePage />);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent(/Become a/);
    expect(heading).toHaveTextContent(/Droid Whisperer/);
  });

  it("renders a subheadline about learning tracks", () => {
    render(<HomePage />);
    expect(
      screen.getByText(/Master Factory and Droid through five guided learning tracks/),
    ).toBeInTheDocument();
  });

  it("renders a primary CTA linking to /tracks", () => {
    render(<HomePage />);
    const cta = screen.getByText("Start Learning");
    expect(cta).toBeInTheDocument();
    expect(cta.closest("a")).toHaveAttribute("href", "/tracks");
  });

  it("renders all 5 track cards in order", () => {
    render(<HomePage />);
    const trackCards = screen.getAllByText(/^Track \d$/);
    expect(trackCards).toHaveLength(5);
    expect(trackCards[0]).toHaveTextContent("Track 1");
    expect(trackCards[1]).toHaveTextContent("Track 2");
    expect(trackCards[2]).toHaveTextContent("Track 3");
    expect(trackCards[3]).toHaveTextContent("Track 4");
    expect(trackCards[4]).toHaveTextContent("Track 5");
  });

  it("renders at least 3 value proposition sections", () => {
    render(<HomePage />);
    // Check for the 4 value prop titles
    expect(screen.getByText("Structured Learning Paths")).toBeInTheDocument();
    expect(screen.getByText("Interactive Exercises")).toBeInTheDocument();
    expect(screen.getByText("Enterprise-Grade Patterns")).toBeInTheDocument();
    expect(screen.getByText("Track Your Progress")).toBeInTheDocument();
  });

  it("renders the Learning Tracks section heading", () => {
    render(<HomePage />);
    expect(screen.getByText("Learning Tracks")).toBeInTheDocument();
  });

  it("renders all 5 track titles", () => {
    render(<HomePage />);
    expect(screen.getByText("Getting Started")).toBeInTheDocument();
    expect(screen.getByText("Project Setup")).toBeInTheDocument();
    expect(screen.getByText("Workflow Optimization")).toBeInTheDocument();
    expect(screen.getByText("Advanced Configuration")).toBeInTheDocument();
    expect(screen.getByText("Scaling Up")).toBeInTheDocument();
  });

  it("renders track descriptions", () => {
    render(<HomePage />);
    expect(
      screen.getByText(/Learn the fundamentals of Factory and Droid/),
    ).toBeInTheDocument();
  });

  it("renders the 'Get Started Now' CTA at the bottom", () => {
    render(<HomePage />);
    const bottomCta = screen.getByText("Get Started Now");
    expect(bottomCta).toBeInTheDocument();
    expect(bottomCta.closest("a")).toHaveAttribute("href", "/tracks");
  });

  it("shows lock indicators on tracks 3-5 when unauthenticated", () => {
    render(<HomePage />);
    const loginRequiredLabels = screen.getAllByText("Login required");
    expect(loginRequiredLabels).toHaveLength(3);
  });

  it("does not show lock indicators on tracks 3-5 when authenticated", () => {
    mockUser = { name: "test", email: "test@test.com" };
    render(<HomePage />);
    expect(screen.queryByText("Login required")).not.toBeInTheDocument();
  });
});
