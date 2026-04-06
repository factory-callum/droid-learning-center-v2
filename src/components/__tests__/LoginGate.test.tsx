/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";

// ---------------------------------------------------------------------------
// Mocks — must be defined before the component import
// ---------------------------------------------------------------------------

const mockReplace = vi.fn();
const mockPathname = vi.fn<() => string>().mockReturnValue("/tracks/daily-workflow/effective-prompting");

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname(),
  useRouter: () => ({
    replace: mockReplace,
    push: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

let mockUser: { name: string; email: string } | null = null;
let mockLoading = false;

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    user: mockUser,
    isAuthenticated: mockUser !== null,
    loading: mockLoading,
    login: vi.fn(async () => {}),
    loginSSO: vi.fn(async () => {}),
    logout: vi.fn(async () => {}),
  }),
}));

import { LoginGate } from "@/components/LoginGate";

describe("LoginGate", () => {
  beforeEach(() => {
    mockUser = null;
    mockLoading = false;
    mockReplace.mockClear();
    mockPathname.mockReturnValue(
      "/tracks/daily-workflow/effective-prompting",
    );
  });

  // =========================================================================
  // Unauthenticated — auto-redirect
  // =========================================================================

  it("calls router.replace with /login?returnUrl= when unauthenticated", () => {
    render(
      <LoginGate>
        <p>Protected content</p>
      </LoginGate>,
    );

    expect(mockReplace).toHaveBeenCalledWith(
      "/login?returnUrl=" +
        encodeURIComponent(
          "/tracks/daily-workflow/effective-prompting",
        ),
    );
  });

  it("does NOT render children when unauthenticated", () => {
    render(
      <LoginGate>
        <p>Protected content</p>
      </LoginGate>,
    );

    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("shows a loading/redirect indicator when unauthenticated", () => {
    render(
      <LoginGate>
        <p>Protected content</p>
      </LoginGate>,
    );

    expect(screen.getByText(/redirecting to login/i)).toBeInTheDocument();
  });

  it("encodes special characters in pathname for returnUrl", () => {
    mockPathname.mockReturnValue("/tracks/some path/with spaces");
    render(
      <LoginGate>
        <p>Content</p>
      </LoginGate>,
    );

    expect(mockReplace).toHaveBeenCalledWith(
      "/login?returnUrl=" +
        encodeURIComponent("/tracks/some path/with spaces"),
    );
  });

  // =========================================================================
  // Loading state — shows spinner, does NOT redirect
  // =========================================================================

  it("shows loading spinner while auth is loading", () => {
    mockLoading = true;
    render(
      <LoginGate>
        <p>Protected content</p>
      </LoginGate>,
    );

    expect(screen.getByText(/redirecting to login/i)).toBeInTheDocument();
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("does NOT call router.replace while auth is loading", () => {
    mockLoading = true;
    render(
      <LoginGate>
        <p>Protected content</p>
      </LoginGate>,
    );

    expect(mockReplace).not.toHaveBeenCalled();
  });

  // =========================================================================
  // Authenticated — renders children
  // =========================================================================

  it("renders children when authenticated", () => {
    mockUser = { name: "alice", email: "alice@example.com" };
    render(
      <LoginGate>
        <p>Protected content</p>
      </LoginGate>,
    );

    expect(screen.getByText("Protected content")).toBeInTheDocument();
  });

  it("does NOT call router.replace when authenticated", () => {
    mockUser = { name: "alice", email: "alice@example.com" };
    render(
      <LoginGate>
        <p>Protected content</p>
      </LoginGate>,
    );

    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("does NOT show loading spinner when authenticated", () => {
    mockUser = { name: "alice", email: "alice@example.com" };
    render(
      <LoginGate>
        <p>Protected content</p>
      </LoginGate>,
    );

    expect(screen.queryByText(/redirecting/i)).not.toBeInTheDocument();
  });
});
