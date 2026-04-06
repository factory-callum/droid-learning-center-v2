/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// ---------------------------------------------------------------------------
// Mocks — must be defined before component import
// ---------------------------------------------------------------------------

const mockPush = vi.fn();
const mockReplace = vi.fn();

let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  useSearchParams: () => mockSearchParams,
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

const mockLogin = vi.fn(async () => {});
const mockLoginSSO = vi.fn(async () => {});
let mockIsAuthenticated = false;
let mockLoading = false;

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    user: mockIsAuthenticated
      ? { name: "test", email: "test@example.com" }
      : null,
    isAuthenticated: mockIsAuthenticated,
    loading: mockLoading,
    login: mockLogin,
    loginSSO: mockLoginSSO,
    logout: vi.fn(async () => {}),
  }),
  sanitizeReturnUrl: (url: string | null | undefined) => {
    if (!url) return "/";
    if (url.startsWith("/") && !url.startsWith("//")) return url;
    return "/";
  },
}));

import { LoginForm } from "@/app/login/LoginForm";

describe("LoginForm", () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockReplace.mockClear();
    mockLogin.mockClear();
    mockLoginSSO.mockClear();
    mockIsAuthenticated = false;
    mockLoading = false;
    mockSearchParams = new URLSearchParams();
  });

  // =========================================================================
  // Basic rendering
  // =========================================================================

  it("renders email input and submit button", () => {
    render(<LoginForm />);
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /log in/i }),
    ).toBeInTheDocument();
  });

  it("renders SSO button", () => {
    render(<LoginForm />);
    expect(
      screen.getByRole("button", { name: /continue with sso/i }),
    ).toBeInTheDocument();
  });

  // =========================================================================
  // Form validation
  // =========================================================================

  it("shows error when submitting empty email", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.click(screen.getByRole("button", { name: /log in/i }));

    expect(
      screen.getByText(/please enter your email address/i),
    ).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("shows error when submitting invalid email format", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email address/i), "notanemail");
    await user.click(screen.getByRole("button", { name: /log in/i }));

    expect(
      screen.getByText(/please enter a valid email address/i),
    ).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("clears error when user types after an error", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    // Trigger empty error
    await user.click(screen.getByRole("button", { name: /log in/i }));
    expect(
      screen.getByText(/please enter your email address/i),
    ).toBeInTheDocument();

    // Type something — error should disappear
    await user.type(screen.getByLabelText(/email address/i), "a");
    expect(
      screen.queryByText(/please enter your email address/i),
    ).not.toBeInTheDocument();
  });

  // =========================================================================
  // Successful login
  // =========================================================================

  it("calls login and redirects on valid email submission", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(
      screen.getByLabelText(/email address/i),
      "alice@example.com",
    );
    await user.click(screen.getByRole("button", { name: /log in/i }));

    expect(mockLogin).toHaveBeenCalledWith("alice@example.com");
    expect(mockPush).toHaveBeenCalledWith("/");
  });

  it("calls loginSSO and redirects on SSO button click", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(
      screen.getByRole("button", { name: /continue with sso/i }),
    );

    expect(mockLoginSSO).toHaveBeenCalledOnce();
    expect(mockPush).toHaveBeenCalledWith("/");
  });

  // =========================================================================
  // returnUrl handling
  // =========================================================================

  it("reads returnUrl param and redirects to it after login", async () => {
    mockSearchParams = new URLSearchParams(
      "returnUrl=/tracks/daily-workflow/effective-prompting",
    );
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(
      screen.getByLabelText(/email address/i),
      "alice@example.com",
    );
    await user.click(screen.getByRole("button", { name: /log in/i }));

    expect(mockPush).toHaveBeenCalledWith(
      "/tracks/daily-workflow/effective-prompting",
    );
  });

  it("reads returnUrl param and redirects to it after SSO", async () => {
    mockSearchParams = new URLSearchParams("returnUrl=/profile");
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.click(
      screen.getByRole("button", { name: /continue with sso/i }),
    );

    expect(mockPush).toHaveBeenCalledWith("/profile");
  });

  it("defaults to / when no returnUrl param", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(
      screen.getByLabelText(/email address/i),
      "bob@corp.com",
    );
    await user.click(screen.getByRole("button", { name: /log in/i }));

    expect(mockPush).toHaveBeenCalledWith("/");
  });

  // =========================================================================
  // returnUrl sanitization
  // =========================================================================

  it("sanitizes malicious returnUrl (absolute URL) to /", async () => {
    mockSearchParams = new URLSearchParams("returnUrl=https://evil.com");
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(
      screen.getByLabelText(/email address/i),
      "alice@example.com",
    );
    await user.click(screen.getByRole("button", { name: /log in/i }));

    expect(mockPush).toHaveBeenCalledWith("/");
  });

  it("sanitizes protocol-relative returnUrl to /", async () => {
    mockSearchParams = new URLSearchParams("returnUrl=//evil.com");
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(
      screen.getByLabelText(/email address/i),
      "alice@example.com",
    );
    await user.click(screen.getByRole("button", { name: /log in/i }));

    expect(mockPush).toHaveBeenCalledWith("/");
  });

  // =========================================================================
  // Already authenticated
  // =========================================================================

  it("redirects immediately if already authenticated", () => {
    mockIsAuthenticated = true;
    render(<LoginForm />);

    expect(mockReplace).toHaveBeenCalledWith("/");
  });

  it("redirects to returnUrl if already authenticated", () => {
    mockIsAuthenticated = true;
    mockSearchParams = new URLSearchParams("returnUrl=/profile");
    render(<LoginForm />);

    expect(mockReplace).toHaveBeenCalledWith("/profile");
  });

  it("does NOT redirect while auth is loading", () => {
    mockIsAuthenticated = false;
    mockLoading = true;
    render(<LoginForm />);

    expect(mockReplace).not.toHaveBeenCalled();
  });
});
