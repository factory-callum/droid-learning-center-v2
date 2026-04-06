/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// ---------------------------------------------------------------------------
// Mocks — must be defined before the component import
// ---------------------------------------------------------------------------

// Mock next/navigation
const mockPathname = vi.fn<() => string>().mockReturnValue("/");
vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname(),
}));

// Mock next/link as a plain anchor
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
const mockLogin = vi.fn(async () => {});
const mockLoginSSO = vi.fn(async () => {});
const mockLogout = vi.fn(async () => {});

let mockUser: { name: string; email: string } | null = null;
let mockLoading = false;

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    user: mockUser,
    isAuthenticated: mockUser !== null,
    loading: mockLoading,
    login: mockLogin,
    loginSSO: mockLoginSSO,
    logout: mockLogout,
  }),
}));

// Import after mocks
import { Header } from "@/components/Header";

describe("Header", () => {
  beforeEach(() => {
    mockUser = null;
    mockLoading = false;
    mockPathname.mockReturnValue("/");
    mockLogout.mockClear();
  });

  // =========================================================================
  // Basic rendering
  // =========================================================================

  it("renders the logo/wordmark linking to /", () => {
    render(<Header />);
    const logoLink = screen.getByLabelText("Droid Learning Center home");
    expect(logoLink).toHaveAttribute("href", "/");
  });

  it("renders Home and Tracks nav links", () => {
    render(<Header />);
    const nav = screen.getByLabelText("Main navigation");
    expect(within(nav).getByText("Home")).toHaveAttribute("href", "/");
    expect(within(nav).getByText("Tracks")).toHaveAttribute("href", "/tracks");
  });

  // =========================================================================
  // Auth states
  // =========================================================================

  it("shows Login button when not authenticated", () => {
    render(<Header />);
    const loginLink = screen.getByRole("link", { name: "Login" });
    expect(loginLink).toHaveAttribute("href", "/login");
  });

  it("does NOT show Profile link when not authenticated", () => {
    render(<Header />);
    const nav = screen.getByLabelText("Main navigation");
    expect(within(nav).queryByText("Profile")).not.toBeInTheDocument();
  });

  it("shows user name and avatar when authenticated", () => {
    mockUser = { name: "alice", email: "alice@example.com" };
    render(<Header />);
    expect(screen.getByText("alice")).toBeInTheDocument();
    expect(screen.getByText("A")).toBeInTheDocument(); // avatar initial
  });

  it("shows Profile link when authenticated", () => {
    mockUser = { name: "alice", email: "alice@example.com" };
    render(<Header />);
    const nav = screen.getByLabelText("Main navigation");
    expect(within(nav).getByText("Profile")).toHaveAttribute(
      "href",
      "/profile",
    );
  });

  it("shows Logout button when authenticated", () => {
    mockUser = { name: "alice", email: "alice@example.com" };
    render(<Header />);
    expect(
      screen.getByRole("button", { name: "Logout" }),
    ).toBeInTheDocument();
  });

  it("does NOT show Login link when authenticated", () => {
    mockUser = { name: "alice", email: "alice@example.com" };
    render(<Header />);
    expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
  });

  it("calls logout when Logout button is clicked", async () => {
    mockUser = { name: "alice", email: "alice@example.com" };
    const user = userEvent.setup();
    render(<Header />);
    await user.click(screen.getByRole("button", { name: "Logout" }));
    expect(mockLogout).toHaveBeenCalledOnce();
  });

  // =========================================================================
  // Active link styling
  // =========================================================================

  it("applies active style to Home link on /", () => {
    mockPathname.mockReturnValue("/");
    render(<Header />);
    const nav = screen.getByLabelText("Main navigation");
    const homeLink = within(nav).getByText("Home");
    expect(homeLink.className).toContain("text-accent-100");
  });

  it("applies active style to Tracks link on /tracks", () => {
    mockPathname.mockReturnValue("/tracks");
    render(<Header />);
    const nav = screen.getByLabelText("Main navigation");
    const tracksLink = within(nav).getByText("Tracks");
    expect(tracksLink.className).toContain("text-accent-100");
  });

  it("applies active style to Tracks on /tracks/first-session/installing-droid", () => {
    mockPathname.mockReturnValue("/tracks/first-session/installing-droid");
    render(<Header />);
    const nav = screen.getByLabelText("Main navigation");
    const tracksLink = within(nav).getByText("Tracks");
    expect(tracksLink.className).toContain("text-accent-100");
    const homeLink = within(nav).getByText("Home");
    expect(homeLink.className).not.toContain("text-accent-100");
  });

  it("applies active style to Profile link on /profile", () => {
    mockUser = { name: "alice", email: "alice@example.com" };
    mockPathname.mockReturnValue("/profile");
    render(<Header />);
    const nav = screen.getByLabelText("Main navigation");
    const profileLink = within(nav).getByText("Profile");
    expect(profileLink.className).toContain("text-accent-100");
  });

  // =========================================================================
  // Mobile hamburger menu
  // =========================================================================

  it("renders a mobile hamburger button", () => {
    render(<Header />);
    expect(
      screen.getByLabelText("Open menu"),
    ).toBeInTheDocument();
  });

  it("opens mobile menu on hamburger click", async () => {
    const user = userEvent.setup();
    render(<Header />);
    await user.click(screen.getByLabelText("Open menu"));
    expect(screen.getByLabelText("Mobile navigation")).toBeInTheDocument();
  });

  it("closes mobile menu on close button click", async () => {
    const user = userEvent.setup();
    render(<Header />);
    await user.click(screen.getByLabelText("Open menu"));
    expect(screen.getByLabelText("Mobile navigation")).toBeInTheDocument();
    await user.click(screen.getByLabelText("Close menu"));
    expect(screen.queryByLabelText("Mobile navigation")).not.toBeInTheDocument();
  });

  it("shows Login button in mobile menu when not authenticated", async () => {
    const user = userEvent.setup();
    render(<Header />);
    await user.click(screen.getByLabelText("Open menu"));
    const mobileLogin = screen.getAllByRole("link", { name: "Login" });
    expect(mobileLogin.length).toBeGreaterThan(0);
  });

  it("shows user info and Logout in mobile menu when authenticated", async () => {
    mockUser = { name: "bob", email: "bob@corp.com" };
    const user = userEvent.setup();
    render(<Header />);
    await user.click(screen.getByLabelText("Open menu"));
    const allBobTexts = screen.getAllByText("bob");
    expect(allBobTexts.length).toBeGreaterThan(0);
    const logoutButtons = screen.getAllByRole("button", { name: "Logout" });
    expect(logoutButtons.length).toBeGreaterThan(0);
  });
});
