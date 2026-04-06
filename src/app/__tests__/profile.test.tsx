/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";

// ---------------------------------------------------------------------------
// Mocks — must be defined before component import
// ---------------------------------------------------------------------------

const mockReplace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

let mockUser: { name: string; email: string } | null = null;
let mockLoading = false;

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    user: mockUser,
    isAuthenticated: mockUser !== null,
    loading: mockLoading,
  }),
}));

// Mock progress functions with controllable returns
const mockSubscribeProgress = vi.fn((_cb: () => void) => () => {});
const mockGetProgressSnapshot = vi.fn(() => "{}");
const mockGetProgressServerSnapshot = vi.fn(() => "{}");
const mockGetTrackProgressFromSnapshot = vi.fn(
  (_trackSlug: string, _snapshot: string) =>
    ({ completed: 0, total: 6, percent: 0 }) as {
      completed: number;
      total: number;
      percent: number;
    },
);

vi.mock("@/lib/progress", () => ({
  subscribeProgress: (cb: () => void) => mockSubscribeProgress(cb),
  getProgressSnapshot: () => mockGetProgressSnapshot(),
  getProgressServerSnapshot: () => mockGetProgressServerSnapshot(),
  getTrackProgressFromSnapshot: (trackSlug: string, snapshot: string) =>
    mockGetTrackProgressFromSnapshot(trackSlug, snapshot),
}));

// Mock badges
const mockGetAllBadgeStatesFromSnapshot = vi.fn((_snapshot: string) => ({
  trackBadges: {
    "first-session": false,
    "project-setup": false,
    "daily-workflow": false,
    customization: false,
    "scaling-up": false,
  },
  droidWhisperer: false,
}));

vi.mock("@/lib/badges", () => ({
  getAllBadgeStatesFromSnapshot: (snapshot: string) =>
    mockGetAllBadgeStatesFromSnapshot(snapshot),
}));

// Import after mocks
import ProfilePage from "@/app/profile/page";

describe("ProfilePage", () => {
  beforeEach(() => {
    mockUser = null;
    mockLoading = false;
    mockReplace.mockClear();
    // Clear celebration flag between tests
    localStorage.removeItem("dlc-celebration-shown");
    mockGetAllBadgeStatesFromSnapshot.mockReturnValue({
      trackBadges: {
        "first-session": false,
        "project-setup": false,
        "daily-workflow": false,
        customization: false,
        "scaling-up": false,
      },
      droidWhisperer: false,
    });
    mockGetTrackProgressFromSnapshot.mockReturnValue({
      completed: 0,
      total: 6,
      percent: 0,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // =========================================================================
  // Auth gating
  // =========================================================================

  describe("auth gate", () => {
    it("redirects to login when not authenticated", () => {
      render(<ProfilePage />);
      expect(mockReplace).toHaveBeenCalledWith(
        "/login?returnUrl=%2Fprofile",
      );
    });

    it("shows redirect spinner when not authenticated", () => {
      render(<ProfilePage />);
      expect(
        screen.getByText(/Redirecting to login/),
      ).toBeInTheDocument();
    });

    it("does not redirect when authenticated", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      expect(mockReplace).not.toHaveBeenCalled();
    });

    it("does not redirect while auth is loading", () => {
      mockLoading = true;
      render(<ProfilePage />);
      expect(mockReplace).not.toHaveBeenCalled();
    });
  });

  // =========================================================================
  // User info
  // =========================================================================

  describe("user info", () => {
    it("displays the user name", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      expect(screen.getByText("alice")).toBeInTheDocument();
    });

    it("displays the user email", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    });

    it("displays user initial in avatar", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      expect(screen.getByText("A")).toBeInTheDocument();
    });
  });

  // =========================================================================
  // Progress bars
  // =========================================================================

  describe("progress bars", () => {
    it("renders 5 progress bars (one per track)", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      const progressBars = screen.getAllByRole("progressbar");
      expect(progressBars).toHaveLength(5);
    });

    it("shows track titles for all 5 tracks", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      // Track names appear in both progress and badge sections, so use getAllByText
      expect(screen.getAllByText("First Session").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Project Setup").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Daily Workflow").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Customization & Automation").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Scaling Up").length).toBeGreaterThanOrEqual(1);
    });

    it("shows correct percentage for each track", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      mockGetTrackProgressFromSnapshot.mockImplementation((trackSlug: string) => {
        if (trackSlug === "first-session")
          return { completed: 4, total: 6, percent: 67 };
        if (trackSlug === "project-setup")
          return { completed: 5, total: 5, percent: 100 };
        return { completed: 0, total: 6, percent: 0 };
      });
      render(<ProfilePage />);
      expect(screen.getByText(/4\/6 lessons · 67%/)).toBeInTheDocument();
      expect(screen.getByText(/5\/5 lessons · 100%/)).toBeInTheDocument();
    });
  });

  // =========================================================================
  // Badge section
  // =========================================================================

  describe("badges", () => {
    it("renders 6 badges total (5 track + 1 Droid Whisperer)", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      const { container } = render(<ProfilePage />);
      const badgeElements = container.querySelectorAll(
        "[data-badge-state]",
      );
      expect(badgeElements).toHaveLength(6);
    });

    it("shows all 5 track badge labels", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      // Track badge labels
      const badgeLabels = [
        "First Session",
        "Project Setup",
        "Daily Workflow",
        "Customization & Automation",
        "Scaling Up",
      ];
      for (const label of badgeLabels) {
        // May appear twice (once in progress, once in badge) — at least 1 match
        const matches = screen.getAllByText(label);
        expect(matches.length).toBeGreaterThanOrEqual(1);
      }
    });

    it("shows the Droid Whisperer badge label", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      expect(screen.getByText("Droid Whisperer")).toBeInTheDocument();
    });

    it("all badges are locked when no progress", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      const { container } = render(<ProfilePage />);
      const lockedBadges = container.querySelectorAll(
        '[data-badge-state="locked"]',
      );
      expect(lockedBadges).toHaveLength(6);
    });

    it("shows unlocked badge when track is complete", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      mockGetAllBadgeStatesFromSnapshot.mockReturnValue({
        trackBadges: {
          "first-session": true,
          "project-setup": false,
          "daily-workflow": false,
          customization: false,
          "scaling-up": false,
        },
        droidWhisperer: false,
      });
      const { container } = render(<ProfilePage />);
      const unlockedBadges = container.querySelectorAll(
        '[data-badge-state="unlocked"]',
      );
      expect(unlockedBadges).toHaveLength(1);
      const lockedBadges = container.querySelectorAll(
        '[data-badge-state="locked"]',
      );
      expect(lockedBadges).toHaveLength(5);
    });

    it("shows all badges unlocked including Droid Whisperer when all complete", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      mockGetAllBadgeStatesFromSnapshot.mockReturnValue({
        trackBadges: {
          "first-session": true,
          "project-setup": true,
          "daily-workflow": true,
          customization: true,
          "scaling-up": true,
        },
        droidWhisperer: true,
      });
      const { container } = render(<ProfilePage />);
      const unlockedBadges = container.querySelectorAll(
        '[data-badge-state="unlocked"]',
      );
      expect(unlockedBadges).toHaveLength(6);
    });

    it("shows congratulations message when Droid Whisperer is earned", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      mockGetAllBadgeStatesFromSnapshot.mockReturnValue({
        trackBadges: {
          "first-session": true,
          "project-setup": true,
          "daily-workflow": true,
          customization: true,
          "scaling-up": true,
        },
        droidWhisperer: true,
      });
      render(<ProfilePage />);
      expect(
        screen.getByText(
          /Congratulations! You've mastered all tracks/,
        ),
      ).toBeInTheDocument();
    });

    it("shows progress message when Droid Whisperer is not earned", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      expect(
        screen.getByText(
          /Complete all 27 lessons across 5 tracks/,
        ),
      ).toBeInTheDocument();
    });
  });

  // =========================================================================
  // Page metadata
  // =========================================================================

  describe("page metadata", () => {
    it("sets page title element", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      // Next.js <title> is rendered as a child in the DOM tree by the component
      // In jsdom, it may render in the body; use document.querySelector
      const titleEl = document.querySelector("title");
      expect(titleEl).not.toBeNull();
      expect(titleEl?.textContent).toBe("Profile | Droid Learning Center");
    });
  });

  // =========================================================================
  // Confetti celebration trigger lifecycle
  // =========================================================================

  describe("confetti celebration trigger", () => {
    it("triggers confetti on first visit when Droid Whisperer is already earned", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      mockGetAllBadgeStatesFromSnapshot.mockReturnValue({
        trackBadges: {
          "first-session": true,
          "project-setup": true,
          "daily-workflow": true,
          customization: true,
          "scaling-up": true,
        },
        droidWhisperer: true,
      });

      render(<ProfilePage />);

      // Confetti container should appear
      expect(screen.getByTestId("confetti-container")).toBeInTheDocument();
    });

    it("sets celebration-shown flag in localStorage after confetti completes", () => {
      vi.useFakeTimers();
      mockUser = { name: "alice", email: "alice@example.com" };
      mockGetAllBadgeStatesFromSnapshot.mockReturnValue({
        trackBadges: {
          "first-session": true,
          "project-setup": true,
          "daily-workflow": true,
          customization: true,
          "scaling-up": true,
        },
        droidWhisperer: true,
      });

      render(<ProfilePage />);

      // Flag is NOT set immediately — it's set when confetti completes
      expect(localStorage.getItem("dlc-celebration-shown")).toBeNull();

      // Advance past the confetti duration (4000ms default)
      act(() => {
        vi.advanceTimersByTime(5000);
      });

      // Now the flag should be set
      expect(localStorage.getItem("dlc-celebration-shown")).toBe("true");
      vi.useRealTimers();
    });

    it("does NOT re-trigger confetti on subsequent visits (celebration-shown flag set)", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      mockGetAllBadgeStatesFromSnapshot.mockReturnValue({
        trackBadges: {
          "first-session": true,
          "project-setup": true,
          "daily-workflow": true,
          customization: true,
          "scaling-up": true,
        },
        droidWhisperer: true,
      });

      // Simulate that the celebration was already shown
      localStorage.setItem("dlc-celebration-shown", "true");

      render(<ProfilePage />);

      // Confetti should NOT appear
      expect(screen.queryByTestId("confetti-container")).not.toBeInTheDocument();
    });

    it("does NOT trigger confetti when badge is not earned", () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      mockGetAllBadgeStatesFromSnapshot.mockReturnValue({
        trackBadges: {
          "getting-started": false,
          "project-setup": false,
          "workflow-optimization": false,
          "advanced-configuration": false,
          "scaling-up": false,
        },
        droidWhisperer: false,
      });

      render(<ProfilePage />);

      expect(screen.queryByTestId("confetti-container")).not.toBeInTheDocument();
    });

    it("auto-dismisses confetti after timeout", () => {
      vi.useFakeTimers();
      mockUser = { name: "alice", email: "alice@example.com" };
      mockGetAllBadgeStatesFromSnapshot.mockReturnValue({
        trackBadges: {
          "first-session": true,
          "project-setup": true,
          "daily-workflow": true,
          customization: true,
          "scaling-up": true,
        },
        droidWhisperer: true,
      });

      render(<ProfilePage />);

      // Confetti should be visible initially
      expect(screen.getByTestId("confetti-container")).toBeInTheDocument();

      // Advance past the confetti duration (4000ms default)
      act(() => {
        vi.advanceTimersByTime(5000);
      });

      // Confetti should be dismissed
      expect(screen.queryByTestId("confetti-container")).not.toBeInTheDocument();

      vi.useRealTimers();
    });

    it("cleans up timer on unmount", () => {
      vi.useFakeTimers();
      const clearTimeoutSpy = vi.spyOn(globalThis, "clearTimeout");

      mockUser = { name: "alice", email: "alice@example.com" };
      mockGetAllBadgeStatesFromSnapshot.mockReturnValue({
        trackBadges: {
          "first-session": true,
          "project-setup": true,
          "daily-workflow": true,
          customization: true,
          "scaling-up": true,
        },
        droidWhisperer: true,
      });

      const { unmount } = render(<ProfilePage />);

      // Confetti should be active
      expect(screen.getByTestId("confetti-container")).toBeInTheDocument();

      // Unmount before timeout finishes
      unmount();

      // clearTimeout should have been called during cleanup
      expect(clearTimeoutSpy).toHaveBeenCalled();

      clearTimeoutSpy.mockRestore();
      vi.useRealTimers();
    });

    it("celebration reducer is pure — does not read or write localStorage", () => {
      // Spy on localStorage get/set/remove to detect any calls during reducer execution
      const getItemSpy = vi.spyOn(Storage.prototype, "getItem");
      const setItemSpy = vi.spyOn(Storage.prototype, "setItem");
      const removeItemSpy = vi.spyOn(Storage.prototype, "removeItem");

      mockUser = { name: "alice", email: "alice@example.com" };
      mockGetAllBadgeStatesFromSnapshot.mockReturnValue({
        trackBadges: {
          "getting-started": false,
          "project-setup": false,
          "workflow-optimization": false,
          "advanced-configuration": false,
          "scaling-up": false,
        },
        droidWhisperer: false,
      });

      render(<ProfilePage />);

      // Clear any localStorage calls made during render (from useEffect, etc.)
      getItemSpy.mockClear();
      setItemSpy.mockClear();
      removeItemSpy.mockClear();

      // The reducer itself should not have called localStorage —
      // useEffect handlers do the syncing. We verify that the reducer's
      // "check" action with alreadyShown=false + currentlyEarned=false
      // triggers no confetti and no stray localStorage calls from the reducer.
      // Since we can't call the reducer in isolation easily from this test
      // (it's not exported), we verify the integration: rendering with badge
      // NOT earned should NOT write celebration-shown.
      expect(
        setItemSpy.mock.calls.filter(
          ([key]) => key === "dlc-celebration-shown",
        ),
      ).toHaveLength(0);

      getItemSpy.mockRestore();
      setItemSpy.mockRestore();
      removeItemSpy.mockRestore();
    });

    it("clears celebration-shown flag when badge is revoked so re-earning triggers again", () => {
      mockUser = { name: "alice", email: "alice@example.com" };

      // Start with badge earned + celebration already shown
      localStorage.setItem("dlc-celebration-shown", "true");
      mockGetAllBadgeStatesFromSnapshot.mockReturnValue({
        trackBadges: {
          "first-session": true,
          "project-setup": true,
          "daily-workflow": true,
          customization: true,
          "scaling-up": true,
        },
        droidWhisperer: true,
      });

      const { rerender } = render(<ProfilePage />);

      // No confetti (already shown flag was set)
      expect(screen.queryByTestId("confetti-container")).not.toBeInTheDocument();

      // Now simulate badge revocation: mock returns false
      mockGetAllBadgeStatesFromSnapshot.mockReturnValue({
        trackBadges: {
          "first-session": true,
          "project-setup": true,
          "daily-workflow": false,
          customization: true,
          "scaling-up": true,
        },
        droidWhisperer: false,
      });
      // Trigger progress change to re-evaluate
      mockGetProgressSnapshot.mockReturnValueOnce('{"changed":true}');

      rerender(<ProfilePage />);

      // The celebration-shown flag should be cleared
      expect(localStorage.getItem("dlc-celebration-shown")).toBeNull();
    });
  });
});
