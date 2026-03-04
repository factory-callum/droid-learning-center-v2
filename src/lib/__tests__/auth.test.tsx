/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider, useAuth, resetAuthCache } from "@/lib/auth";

const AUTH_KEY = "dlc-auth";

/** Helper component that exposes auth state to the test DOM */
function AuthDisplay() {
  const { user, isAuthenticated, login, loginSSO, logout } = useAuth();
  return (
    <div>
      <span data-testid="authed">{String(isAuthenticated)}</span>
      <span data-testid="user">{user ? user.email : "none"}</span>
      <span data-testid="name">{user ? user.name : "none"}</span>
      <button onClick={() => login("alice@example.com")}>login-email</button>
      <button onClick={loginSSO}>login-sso</button>
      <button onClick={logout}>logout</button>
    </div>
  );
}

function renderAuth() {
  return render(
    <AuthProvider>
      <AuthDisplay />
    </AuthProvider>,
  );
}

describe("auth context", () => {
  beforeEach(() => {
    localStorage.clear();
    resetAuthCache();
  });

  // =========================================================================
  // Initial state
  // =========================================================================

  it("starts unauthenticated when localStorage is empty", () => {
    renderAuth();
    expect(screen.getByTestId("authed")).toHaveTextContent("false");
    expect(screen.getByTestId("user")).toHaveTextContent("none");
  });

  // =========================================================================
  // Email login
  // =========================================================================

  it("login(email) sets user and isAuthenticated", async () => {
    const user = userEvent.setup();
    renderAuth();
    await user.click(screen.getByText("login-email"));

    expect(screen.getByTestId("authed")).toHaveTextContent("true");
    expect(screen.getByTestId("user")).toHaveTextContent("alice@example.com");
    expect(screen.getByTestId("name")).toHaveTextContent("alice");
  });

  it("login(email) persists to localStorage", async () => {
    const user = userEvent.setup();
    renderAuth();
    await user.click(screen.getByText("login-email"));

    const stored = JSON.parse(localStorage.getItem(AUTH_KEY)!);
    expect(stored.email).toBe("alice@example.com");
    expect(stored.name).toBe("alice");
  });

  // =========================================================================
  // SSO login
  // =========================================================================

  it("loginSSO() sets user to demo@factory.ai", async () => {
    const user = userEvent.setup();
    renderAuth();
    await user.click(screen.getByText("login-sso"));

    expect(screen.getByTestId("authed")).toHaveTextContent("true");
    expect(screen.getByTestId("user")).toHaveTextContent("demo@factory.ai");
    expect(screen.getByTestId("name")).toHaveTextContent("demo");
  });

  it("loginSSO() persists to localStorage", async () => {
    const user = userEvent.setup();
    renderAuth();
    await user.click(screen.getByText("login-sso"));

    const stored = JSON.parse(localStorage.getItem(AUTH_KEY)!);
    expect(stored.email).toBe("demo@factory.ai");
  });

  // =========================================================================
  // Logout
  // =========================================================================

  it("logout() clears user and sets isAuthenticated false", async () => {
    const user = userEvent.setup();
    renderAuth();
    await user.click(screen.getByText("login-email"));
    expect(screen.getByTestId("authed")).toHaveTextContent("true");

    await user.click(screen.getByText("logout"));
    expect(screen.getByTestId("authed")).toHaveTextContent("false");
    expect(screen.getByTestId("user")).toHaveTextContent("none");
  });

  it("logout() clears localStorage", async () => {
    const user = userEvent.setup();
    renderAuth();
    await user.click(screen.getByText("login-email"));
    expect(localStorage.getItem(AUTH_KEY)).not.toBeNull();

    await user.click(screen.getByText("logout"));
    expect(localStorage.getItem(AUTH_KEY)).toBeNull();
  });

  // =========================================================================
  // Persistence
  // =========================================================================

  it("restores auth from localStorage on mount", () => {
    localStorage.setItem(
      AUTH_KEY,
      JSON.stringify({ name: "bob", email: "bob@corp.com" }),
    );
    resetAuthCache();

    renderAuth();
    expect(screen.getByTestId("authed")).toHaveTextContent("true");
    expect(screen.getByTestId("user")).toHaveTextContent("bob@corp.com");
    expect(screen.getByTestId("name")).toHaveTextContent("bob");
  });

  // =========================================================================
  // Snapshot stability
  // =========================================================================

  it("getSnapshot returns referentially stable value across renders", () => {
    localStorage.setItem(
      AUTH_KEY,
      JSON.stringify({ name: "test", email: "test@x.com" }),
    );
    resetAuthCache();

    const references: Array<{ name: string; email: string } | null> = [];

    function Capture() {
      const { user } = useAuth();
      references.push(user);
      return null;
    }

    const { rerender } = render(
      <AuthProvider>
        <Capture />
      </AuthProvider>,
    );

    rerender(
      <AuthProvider>
        <Capture />
      </AuthProvider>,
    );

    // Both renders should return the exact same object reference
    expect(references.length).toBeGreaterThanOrEqual(2);
    expect(references[0]).toBe(references[1]);
  });

  // =========================================================================
  // useAuth outside provider
  // =========================================================================

  it("throws when useAuth is called outside AuthProvider", () => {
    // Suppress React error boundary console output
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    expect(() => render(<AuthDisplay />)).toThrow(
      "useAuth must be used within an AuthProvider",
    );

    consoleSpy.mockRestore();
  });
});
