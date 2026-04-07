/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import AdminLayout from "../layout";

// Mock next/navigation
const mockReplace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: mockReplace,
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

// Mutable auth state for tests
let mockAuthValue = {
  user: { name: "Admin", email: "admin@factory.ai", isAdmin: true } as { name: string; email: string; isAdmin?: boolean } | null,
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

describe("AdminLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthValue = {
      user: { name: "Admin", email: "admin@factory.ai", isAdmin: true },
      isAuthenticated: true,
      loading: false,
      login: vi.fn(),
      loginSSO: vi.fn(),
      logout: vi.fn(),
    };
  });

  it("renders children when user is admin", () => {
    render(
      <AdminLayout>
        <div data-testid="admin-content">Admin Content</div>
      </AdminLayout>
    );
    expect(screen.getByTestId("admin-content")).toBeInTheDocument();
  });

  it("shows access denied for non-admin user", () => {
    mockAuthValue = {
      ...mockAuthValue,
      user: { name: "User", email: "user@example.com", isAdmin: false },
    };

    render(
      <AdminLayout>
        <div data-testid="admin-content">Admin Content</div>
      </AdminLayout>
    );

    expect(screen.getByText(/access denied/i)).toBeInTheDocument();
    expect(screen.queryByTestId("admin-content")).not.toBeInTheDocument();
  });

  it("redirects unauthenticated user to login", () => {
    mockAuthValue = {
      ...mockAuthValue,
      user: null,
      isAuthenticated: false,
    };

    render(
      <AdminLayout>
        <div data-testid="admin-content">Admin Content</div>
      </AdminLayout>
    );

    expect(mockReplace).toHaveBeenCalledWith("/login?returnUrl=/admin");
    expect(screen.queryByTestId("admin-content")).not.toBeInTheDocument();
  });

  it("shows loading state while auth is loading", () => {
    mockAuthValue = {
      ...mockAuthValue,
      loading: true,
    };

    render(
      <AdminLayout>
        <div data-testid="admin-content">Admin Content</div>
      </AdminLayout>
    );

    expect(screen.getByText(/loading/i)).toBeInTheDocument();
    expect(screen.queryByTestId("admin-content")).not.toBeInTheDocument();
  });

  it("renders admin navigation links (Dashboard, Upload, Format Guide)", () => {
    render(
      <AdminLayout>
        <div>Content</div>
      </AdminLayout>
    );

    expect(screen.getByRole("link", { name: /dashboard/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /upload/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /format guide/i })).toBeInTheDocument();
  });

  it("navigation links have correct hrefs", () => {
    render(
      <AdminLayout>
        <div>Content</div>
      </AdminLayout>
    );

    expect(screen.getByRole("link", { name: /dashboard/i })).toHaveAttribute("href", "/admin");
    expect(screen.getByRole("link", { name: /upload/i })).toHaveAttribute("href", "/admin/upload");
    expect(screen.getByRole("link", { name: /format guide/i })).toHaveAttribute("href", "/admin/format-guide");
  });
});
