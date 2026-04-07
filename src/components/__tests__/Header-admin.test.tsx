/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { Header } from "../Header";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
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

// Mutable auth state
let mockAuthValue = {
  user: null as { name: string; email: string; isAdmin?: boolean } | null,
  isAuthenticated: false,
  loading: false,
  login: vi.fn(),
  loginSSO: vi.fn(),
  logout: vi.fn(),
};

vi.mock("@/lib/auth", () => ({
  useAuth: () => mockAuthValue,
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe("Header admin link", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows Admin link for admin users", () => {
    mockAuthValue = {
      ...mockAuthValue,
      user: { name: "Admin", email: "admin@factory.ai", isAdmin: true },
      isAuthenticated: true,
    };

    render(<Header />);

    const adminLinks = screen.getAllByRole("link", { name: /admin/i });
    expect(adminLinks.length).toBeGreaterThan(0);
    expect(adminLinks[0]).toHaveAttribute("href", "/admin");
  });

  it("does not show Admin link for regular users", () => {
    mockAuthValue = {
      ...mockAuthValue,
      user: { name: "User", email: "user@example.com", isAdmin: false },
      isAuthenticated: true,
    };

    render(<Header />);

    const adminLinks = screen.queryAllByRole("link", { name: /^admin$/i });
    expect(adminLinks.length).toBe(0);
  });

  it("does not show Admin link for unauthenticated users", () => {
    mockAuthValue = {
      ...mockAuthValue,
      user: null,
      isAuthenticated: false,
    };

    render(<Header />);

    const adminLinks = screen.queryAllByRole("link", { name: /^admin$/i });
    expect(adminLinks.length).toBe(0);
  });
});
