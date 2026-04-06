/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider, useAuth, sanitizeReturnUrl } from "@/lib/auth";

/**
 * Helper: set up global.fetch mock for /api/auth/me that returns the given user,
 * or 401 if user is null.
 */
function mockFetch(
  meUser: { name: string; email: string; isAdmin?: boolean } | null = null,
) {
  const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const urlStr = typeof url === "string" ? url : url instanceof URL ? url.toString() : url.url;
    const method = init?.method?.toUpperCase() ?? "GET";

    if (urlStr.endsWith("/api/auth/me") && method === "GET") {
      if (meUser) {
        return new Response(JSON.stringify({ user: meUser }), { status: 200 });
      }
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    if (urlStr.endsWith("/api/auth/login") && method === "POST") {
      const body = JSON.parse(init?.body as string);
      const name = body.email.split("@")[0];
      return new Response(
        JSON.stringify({ user: { name, email: body.email } }),
        { status: 200 },
      );
    }

    if (urlStr.endsWith("/api/auth/sso") && method === "POST") {
      return new Response(
        JSON.stringify({ user: { name: "demo", email: "demo@factory.ai" } }),
        { status: 200 },
      );
    }

    if (urlStr.endsWith("/api/auth/logout") && method === "POST") {
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }

    return new Response("Not found", { status: 404 });
  }) as unknown as typeof global.fetch;

  global.fetch = fetchMock;
  return fetchMock;
}

/** Helper component that exposes auth state to the test DOM */
function AuthDisplay() {
  const { user, isAuthenticated, loading, login, loginSSO, logout } = useAuth();
  return (
    <div>
      <span data-testid="authed">{String(isAuthenticated)}</span>
      <span data-testid="loading">{String(loading)}</span>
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
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // =========================================================================
  // Initial state
  // =========================================================================

  it("starts in loading state and resolves to unauthenticated when /me returns 401", async () => {
    mockFetch(null);
    renderAuth();

    // Initially loading
    expect(screen.getByTestId("loading")).toHaveTextContent("true");

    // After fetch resolves
    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("authed")).toHaveTextContent("false");
    expect(screen.getByTestId("user")).toHaveTextContent("none");
  });

  // =========================================================================
  // Email login
  // =========================================================================

  it("login(email) sets user and isAuthenticated", async () => {
    mockFetch(null);
    const user = userEvent.setup();
    renderAuth();

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });

    await user.click(screen.getByText("login-email"));

    await waitFor(() => {
      expect(screen.getByTestId("authed")).toHaveTextContent("true");
    });
    expect(screen.getByTestId("user")).toHaveTextContent("alice@example.com");
    expect(screen.getByTestId("name")).toHaveTextContent("alice");
  });

  it("login(email) calls POST /api/auth/login", async () => {
    const fetchMock = mockFetch(null);
    const user = userEvent.setup();
    renderAuth();

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });

    await user.click(screen.getByText("login-email"));

    const loginCall = (fetchMock as ReturnType<typeof vi.fn>).mock.calls.find(
      (args: unknown[]) =>
        String(args[0]).includes("/api/auth/login") &&
        (args[1] as RequestInit | undefined)?.method === "POST",
    );
    expect(loginCall).toBeTruthy();
    const body = JSON.parse(loginCall![1].body as string);
    expect(body.email).toBe("alice@example.com");
  });

  // =========================================================================
  // SSO login
  // =========================================================================

  it("loginSSO() sets user to demo@factory.ai", async () => {
    mockFetch(null);
    const user = userEvent.setup();
    renderAuth();

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });

    await user.click(screen.getByText("login-sso"));

    await waitFor(() => {
      expect(screen.getByTestId("authed")).toHaveTextContent("true");
    });
    expect(screen.getByTestId("user")).toHaveTextContent("demo@factory.ai");
    expect(screen.getByTestId("name")).toHaveTextContent("demo");
  });

  it("loginSSO() calls POST /api/auth/sso", async () => {
    const fetchMock = mockFetch(null);
    const user = userEvent.setup();
    renderAuth();

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });

    await user.click(screen.getByText("login-sso"));

    const ssoCall = (fetchMock as ReturnType<typeof vi.fn>).mock.calls.find(
      (args: unknown[]) =>
        String(args[0]).includes("/api/auth/sso") &&
        (args[1] as RequestInit | undefined)?.method === "POST",
    );
    expect(ssoCall).toBeTruthy();
  });

  // =========================================================================
  // Logout
  // =========================================================================

  it("logout() clears user and sets isAuthenticated false", async () => {
    mockFetch({ name: "alice", email: "alice@example.com" });
    const user = userEvent.setup();
    renderAuth();

    await waitFor(() => {
      expect(screen.getByTestId("authed")).toHaveTextContent("true");
    });

    await user.click(screen.getByText("logout"));

    await waitFor(() => {
      expect(screen.getByTestId("authed")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("user")).toHaveTextContent("none");
  });

  it("logout() calls POST /api/auth/logout", async () => {
    const fetchMock = mockFetch({ name: "alice", email: "alice@example.com" });
    const user = userEvent.setup();
    renderAuth();

    await waitFor(() => {
      expect(screen.getByTestId("authed")).toHaveTextContent("true");
    });

    await user.click(screen.getByText("logout"));

    const logoutCall = (fetchMock as ReturnType<typeof vi.fn>).mock.calls.find(
      (args: unknown[]) =>
        String(args[0]).includes("/api/auth/logout") &&
        (args[1] as RequestInit | undefined)?.method === "POST",
    );
    expect(logoutCall).toBeTruthy();
  });

  // =========================================================================
  // Persistence (session check on mount)
  // =========================================================================

  it("restores auth from session on mount when /me returns user", async () => {
    mockFetch({ name: "bob", email: "bob@corp.com" });
    renderAuth();

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });

    expect(screen.getByTestId("authed")).toHaveTextContent("true");
    expect(screen.getByTestId("user")).toHaveTextContent("bob@corp.com");
    expect(screen.getByTestId("name")).toHaveTextContent("bob");
  });

  // =========================================================================
  // Network error handling
  // =========================================================================

  it("treats network error as unauthenticated", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("Network error")) as unknown as typeof global.fetch;
    renderAuth();

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });

    expect(screen.getByTestId("authed")).toHaveTextContent("false");
    expect(screen.getByTestId("user")).toHaveTextContent("none");
  });

  // =========================================================================
  // useAuth outside provider
  // =========================================================================

  it("throws when useAuth is called outside AuthProvider", () => {
    // Suppress React error boundary console output
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<AuthDisplay />)).toThrow(
      "useAuth must be used within an AuthProvider",
    );

    consoleSpy.mockRestore();
  });

  // =========================================================================
  // Race condition: login called before /me resolves
  // =========================================================================

  it("login called before /me resolves does not get overwritten by stale /me response", async () => {
    // Set up a slow /me that resolves to 401 AFTER a successful login.
    // Without the fix, the late /me 401 would overwrite the login user -> null.
    const meResolvers: Array<(value: Response) => void> = [];

    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const urlStr = typeof url === "string" ? url : url instanceof URL ? url.toString() : url.url;
      const method = init?.method?.toUpperCase() ?? "GET";

      if (urlStr.endsWith("/api/auth/me") && method === "GET") {
        // Return a promise that we control - it won't resolve until we tell it to
        return new Promise<Response>((resolve, reject) => {
          // Check if signal is already aborted
          if (init?.signal?.aborted) {
            reject(new DOMException("The operation was aborted.", "AbortError"));
            return;
          }
          meResolvers.push(resolve);
          // Listen for abort
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("The operation was aborted.", "AbortError"));
          });
        });
      }

      if (urlStr.endsWith("/api/auth/login") && method === "POST") {
        const body = JSON.parse(init?.body as string);
        const name = body.email.split("@")[0];
        return new Response(
          JSON.stringify({ user: { name, email: body.email } }),
          { status: 200 },
        );
      }

      return new Response("Not found", { status: 404 });
    }) as unknown as typeof global.fetch;

    global.fetch = fetchMock;
    const user = userEvent.setup();
    renderAuth();

    // At this point /me is in flight but hasn't resolved
    expect(screen.getByTestId("loading")).toHaveTextContent("true");

    // User logs in immediately (before /me resolves)
    await user.click(screen.getByText("login-email"));

    // Login should succeed - user should be alice
    await waitFor(() => {
      expect(screen.getByTestId("authed")).toHaveTextContent("true");
    });
    expect(screen.getByTestId("user")).toHaveTextContent("alice@example.com");

    // Now even if /me would have resolved (it was aborted), the user stays alice.
    // The stale /me request was either aborted or its result ignored.
    // If any meResolvers are still pending (wasn't aborted), resolve them now to 401.
    for (const resolve of meResolvers) {
      resolve(
        new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }),
      );
    }

    // Wait a tick to ensure any stale state updates would have been processed
    await new Promise((r) => setTimeout(r, 50));

    // User should STILL be alice, not overwritten by the stale /me 401
    expect(screen.getByTestId("authed")).toHaveTextContent("true");
    expect(screen.getByTestId("user")).toHaveTextContent("alice@example.com");
  });

  it("loginSSO called before /me resolves does not get overwritten by stale /me response", async () => {
    const meResolvers: Array<(value: Response) => void> = [];

    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const urlStr = typeof url === "string" ? url : url instanceof URL ? url.toString() : url.url;
      const method = init?.method?.toUpperCase() ?? "GET";

      if (urlStr.endsWith("/api/auth/me") && method === "GET") {
        return new Promise<Response>((resolve, reject) => {
          if (init?.signal?.aborted) {
            reject(new DOMException("The operation was aborted.", "AbortError"));
            return;
          }
          meResolvers.push(resolve);
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("The operation was aborted.", "AbortError"));
          });
        });
      }

      if (urlStr.endsWith("/api/auth/sso") && method === "POST") {
        return new Response(
          JSON.stringify({ user: { name: "demo", email: "demo@factory.ai" } }),
          { status: 200 },
        );
      }

      return new Response("Not found", { status: 404 });
    }) as unknown as typeof global.fetch;

    global.fetch = fetchMock;
    const user = userEvent.setup();
    renderAuth();

    // /me is in flight
    expect(screen.getByTestId("loading")).toHaveTextContent("true");

    // User clicks SSO login before /me resolves
    await user.click(screen.getByText("login-sso"));

    await waitFor(() => {
      expect(screen.getByTestId("authed")).toHaveTextContent("true");
    });
    expect(screen.getByTestId("user")).toHaveTextContent("demo@factory.ai");

    // Resolve stale /me to 401
    for (const resolve of meResolvers) {
      resolve(
        new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }),
      );
    }

    await new Promise((r) => setTimeout(r, 50));

    // User should STILL be demo, not overwritten
    expect(screen.getByTestId("authed")).toHaveTextContent("true");
    expect(screen.getByTestId("user")).toHaveTextContent("demo@factory.ai");
  });
});

// =========================================================================
// sanitizeReturnUrl
// =========================================================================

describe("sanitizeReturnUrl", () => {
  it("returns / for null", () => {
    expect(sanitizeReturnUrl(null)).toBe("/");
  });

  it("returns / for undefined", () => {
    expect(sanitizeReturnUrl(undefined)).toBe("/");
  });

  it("returns / for empty string", () => {
    expect(sanitizeReturnUrl("")).toBe("/");
  });

  it("allows relative paths starting with /", () => {
    expect(sanitizeReturnUrl("/tracks/first-session")).toBe(
      "/tracks/first-session",
    );
  });

  it("rejects absolute URLs", () => {
    expect(sanitizeReturnUrl("https://evil.com")).toBe("/");
  });

  it("rejects protocol-relative URLs", () => {
    expect(sanitizeReturnUrl("//evil.com")).toBe("/");
  });

  it("rejects URLs with other schemes", () => {
    expect(sanitizeReturnUrl("javascript:alert(1)")).toBe("/");
  });

  it("allows paths with query strings", () => {
    expect(sanitizeReturnUrl("/profile?tab=badges")).toBe(
      "/profile?tab=badges",
    );
  });
});
