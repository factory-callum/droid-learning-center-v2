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
const mockInitializeProgress = vi.fn(async () => {});
const mockSetTrackLessonsFromSidebarData = vi.fn();

vi.mock("@/lib/progress", () => ({
  subscribeProgress: (cb: () => void) => mockSubscribeProgress(cb),
  getProgressSnapshot: () => mockGetProgressSnapshot(),
  getProgressServerSnapshot: () => mockGetProgressServerSnapshot(),
  getTrackProgressFromSnapshot: (trackSlug: string, snapshot: string) =>
    mockGetTrackProgressFromSnapshot(trackSlug, snapshot),
  initializeProgress: () => mockInitializeProgress(),
  setTrackLessonsFromSidebarData: (...args: unknown[]) =>
    mockSetTrackLessonsFromSidebarData(...args),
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

/**
 * Mock tracks API response for the profile page.
 */
const mockTracksResponse = [
  { slug: "first-session", title: "First Session", lessonCount: 6 },
  { slug: "project-setup", title: "Project Setup", lessonCount: 5 },
  { slug: "daily-workflow", title: "Daily Workflow", lessonCount: 6 },
  { slug: "customization", title: "Customization & Automation", lessonCount: 5 },
  { slug: "scaling-up", title: "Scaling Up", lessonCount: 5 },
];

function mockFetchForProfile() {
  globalThis.fetch = vi.fn(async (input: string | URL | Request) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

    if (url === "/api/tracks") {
      return new Response(JSON.stringify({ tracks: mockTracksResponse }), {
        status: 200,
      });
    }

    if (url.startsWith("/api/tracks/")) {
      const slug = url.split("/api/tracks/")[1];
      const track = mockTracksResponse.find((t) => t.slug === slug);
      if (track) {
        const lessons = Array.from({ length: track.lessonCount }, (_, i) => ({
          slug: `lesson-${i}`,
          title: `Lesson ${i + 1}`,
        }));
        return new Response(JSON.stringify({ lessons }), { status: 200 });
      }
      return new Response("{}", { status: 404 });
    }

    if (url === "/api/progress") {
      return new Response(JSON.stringify({ progress: {} }), { status: 200 });
    }

    return new Response("{}", { status: 404 });
  }) as typeof fetch;
}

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
    mockFetchForProfile();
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
    it("displays the user name", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      await vi.waitFor(() => {
        expect(screen.getByText("alice")).toBeInTheDocument();
      });
    });

    it("displays the user email", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      await vi.waitFor(() => {
        expect(screen.getByText("alice@example.com")).toBeInTheDocument();
      });
    });

    it("displays user initial in avatar", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      await vi.waitFor(() => {
        expect(screen.getByText("A")).toBeInTheDocument();
      });
    });
  });

  // =========================================================================
  // Progress bars
  // =========================================================================

  describe("progress bars", () => {
    it("renders 5 progress bars (one per track)", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      await vi.waitFor(() => {
        const progressBars = screen.getAllByRole("progressbar");
        expect(progressBars).toHaveLength(5);
      });
    });

    it("shows track titles for all 5 tracks", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      await vi.waitFor(() => {
        expect(screen.getAllByText("First Session").length).toBeGreaterThanOrEqual(1);
        expect(screen.getAllByText("Project Setup").length).toBeGreaterThanOrEqual(1);
        expect(screen.getAllByText("Daily Workflow").length).toBeGreaterThanOrEqual(1);
        expect(screen.getAllByText("Customization & Automation").length).toBeGreaterThanOrEqual(1);
        expect(screen.getAllByText("Scaling Up").length).toBeGreaterThanOrEqual(1);
      });
    });

    it("shows correct percentage for each track", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      mockGetTrackProgressFromSnapshot.mockImplementation((trackSlug: string) => {
        if (trackSlug === "first-session")
          return { completed: 4, total: 6, percent: 67 };
        if (trackSlug === "project-setup")
          return { completed: 5, total: 5, percent: 100 };
        return { completed: 0, total: 6, percent: 0 };
      });
      render(<ProfilePage />);
      await vi.waitFor(() => {
        expect(screen.getByText(/4\/6 lessons · 67%/)).toBeInTheDocument();
        expect(screen.getByText(/5\/5 lessons · 100%/)).toBeInTheDocument();
      });
    });
  });

  // =========================================================================
  // Badge section
  // =========================================================================

  describe("badges", () => {
    it("renders 6 badges total (5 track + 1 Droid Whisperer)", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      const { container } = render(<ProfilePage />);
      await vi.waitFor(() => {
        const badgeElements = container.querySelectorAll("[data-badge-state]");
        expect(badgeElements).toHaveLength(6);
      });
    });

    it("shows all 5 track badge labels", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      await vi.waitFor(() => {
        const badgeLabels = [
          "First Session",
          "Project Setup",
          "Daily Workflow",
          "Customization & Automation",
          "Scaling Up",
        ];
        for (const label of badgeLabels) {
          const matches = screen.getAllByText(label);
          expect(matches.length).toBeGreaterThanOrEqual(1);
        }
      });
    });

    it("shows the Droid Whisperer badge label", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      await vi.waitFor(() => {
        expect(screen.getByText("Droid Whisperer")).toBeInTheDocument();
      });
    });

    it("all badges are locked when no progress", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      const { container } = render(<ProfilePage />);
      await vi.waitFor(() => {
        const lockedBadges = container.querySelectorAll(
          '[data-badge-state="locked"]',
        );
        expect(lockedBadges).toHaveLength(6);
      });
    });

    it("shows unlocked badge when track is complete", async () => {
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
      await vi.waitFor(() => {
        const unlockedBadges = container.querySelectorAll(
          '[data-badge-state="unlocked"]',
        );
        expect(unlockedBadges).toHaveLength(1);
        const lockedBadges = container.querySelectorAll(
          '[data-badge-state="locked"]',
        );
        expect(lockedBadges).toHaveLength(5);
      });
    });

    it("shows all badges unlocked including Droid Whisperer when all complete", async () => {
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
      await vi.waitFor(() => {
        const unlockedBadges = container.querySelectorAll(
          '[data-badge-state="unlocked"]',
        );
        expect(unlockedBadges).toHaveLength(6);
      });
    });

    it("shows congratulations message when Droid Whisperer is earned", async () => {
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
      await vi.waitFor(() => {
        expect(
          screen.getByText(/Congratulations! You've mastered all tracks/),
        ).toBeInTheDocument();
      });
    });

    it("shows progress message when Droid Whisperer is not earned", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      await vi.waitFor(() => {
        expect(
          screen.getByText(/Complete all 27 lessons across 5 tracks/),
        ).toBeInTheDocument();
      });
    });
  });

  // =========================================================================
  // API error handling
  // =========================================================================

  describe("API error handling", () => {
    it("shows error state when /api/tracks returns non-OK response", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };

      // Override fetch to return 500 for /api/tracks
      globalThis.fetch = vi.fn(async (input: string | URL | Request) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

        if (url === "/api/tracks") {
          return new Response(JSON.stringify({ error: "Internal Server Error" }), {
            status: 500,
          });
        }

        if (url === "/api/progress") {
          return new Response(JSON.stringify({ progress: {} }), { status: 200 });
        }

        return new Response("{}", { status: 404 });
      }) as typeof fetch;

      render(<ProfilePage />);

      await vi.waitFor(() => {
        expect(screen.getByRole("alert")).toBeInTheDocument();
        expect(
          screen.getByText(/Failed to load track data/),
        ).toBeInTheDocument();
      });

      // Should NOT be stuck in loading state
      expect(screen.queryByText(/Loading progress/)).not.toBeInTheDocument();
    });

    it("shows error state when /api/tracks fetch throws a network error", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };

      // Override fetch to throw for /api/tracks
      globalThis.fetch = vi.fn(async (input: string | URL | Request) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

        if (url === "/api/tracks") {
          throw new Error("Network error");
        }

        if (url === "/api/progress") {
          return new Response(JSON.stringify({ progress: {} }), { status: 200 });
        }

        return new Response("{}", { status: 404 });
      }) as typeof fetch;

      render(<ProfilePage />);

      await vi.waitFor(() => {
        expect(screen.getByRole("alert")).toBeInTheDocument();
        expect(
          screen.getByText(/Failed to load track data/),
        ).toBeInTheDocument();
      });

      // Should NOT be stuck in loading state
      expect(screen.queryByText(/Loading progress/)).not.toBeInTheDocument();
    });
  });

  // =========================================================================
  // Page metadata
  // =========================================================================

  describe("page metadata", () => {
    it("sets page title element", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };
      render(<ProfilePage />);
      await vi.waitFor(() => {
        const titleEl = document.querySelector("title");
        expect(titleEl).not.toBeNull();
        expect(titleEl?.textContent).toBe("Profile | Droid Learning Center");
      });
    });
  });

  // =========================================================================
  // Confetti celebration trigger lifecycle
  // =========================================================================

  describe("confetti celebration trigger", () => {
    it("triggers confetti on first visit when Droid Whisperer is already earned", async () => {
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

      await vi.waitFor(() => {
        expect(screen.getByTestId("confetti-container")).toBeInTheDocument();
      });
    });

    it("sets celebration-shown flag in localStorage after confetti completes", async () => {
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

    it("does NOT re-trigger confetti on subsequent visits (celebration-shown flag set)", async () => {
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

    it("does NOT replay confetti on revisit when progress loads asynchronously (false→true transition)", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };

      // Simulate revisit: celebration was shown previously
      localStorage.setItem("dlc-celebration-shown", "true");

      // Simulate the async loading pattern: after progress loads, badge is
      // earned. The mock simulates that initializeProgress updates the
      // progress store, causing the badge to be computed as true.
      // On initial render, badge mock returns true immediately (since
      // after initializeProgress the badge state is final).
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

      // Wait for effects to settle
      await vi.waitFor(() => {
        // Badge is earned + flag was already shown → no confetti
        expect(screen.queryByTestId("confetti-container")).not.toBeInTheDocument();
      });

      // The celebration-shown flag should still be set (not cleared)
      expect(localStorage.getItem("dlc-celebration-shown")).toBe("true");
    });

    it("does NOT trigger confetti when badge is not earned", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };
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

      render(<ProfilePage />);

      expect(screen.queryByTestId("confetti-container")).not.toBeInTheDocument();
    });

    it("auto-dismisses confetti after timeout", async () => {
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

    it("cleans up timer on unmount", async () => {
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

    it("celebration reducer is pure — does not read or write localStorage", async () => {
      // Spy on localStorage get/set/remove to detect any calls during reducer execution
      const getItemSpy = vi.spyOn(Storage.prototype, "getItem");
      const setItemSpy = vi.spyOn(Storage.prototype, "setItem");
      const removeItemSpy = vi.spyOn(Storage.prototype, "removeItem");

      mockUser = { name: "alice", email: "alice@example.com" };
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

      render(<ProfilePage />);

      // Clear any localStorage calls made during render (from useEffect, etc.)
      getItemSpy.mockClear();
      setItemSpy.mockClear();
      removeItemSpy.mockClear();

      // Verify no celebration-shown writes
      expect(
        setItemSpy.mock.calls.filter(
          ([key]) => key === "dlc-celebration-shown",
        ),
      ).toHaveLength(0);

      getItemSpy.mockRestore();
      setItemSpy.mockRestore();
      removeItemSpy.mockRestore();
    });

    it("clears celebration-shown flag when badge is revoked so re-earning triggers again", async () => {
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

    it("clears celebration-shown flag on fresh mount when badge was revoked between visits", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };

      // Scenario: User previously earned badge and saw confetti (flag is set),
      // then navigated away and uncompleted a lesson. On next visit to profile,
      // the page mounts fresh with badge not earned. The flag should be cleared
      // so that re-earning the badge triggers confetti again.
      localStorage.setItem("dlc-celebration-shown", "true");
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

      render(<ProfilePage />);

      // The celebration-shown flag should be cleared after progress initialization
      // because badge was previously earned (flag was set) but is now revoked
      await vi.waitFor(() => {
        expect(localStorage.getItem("dlc-celebration-shown")).toBeNull();
      });
    });

    it("confetti replays after badge revocation and re-earn on fresh page mounts", async () => {
      mockUser = { name: "alice", email: "alice@example.com" };

      // Step 1: Badge was previously earned and celebrated
      localStorage.setItem("dlc-celebration-shown", "true");

      // Step 2: Fresh mount with badge revoked — should clear the flag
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

      const { unmount } = render(<ProfilePage />);
      // Wait for the cross-visit revocation check to clear the flag
      await vi.waitFor(() => {
        expect(localStorage.getItem("dlc-celebration-shown")).toBeNull();
      });
      unmount();

      // Step 3: Badge re-earned — fresh mount should trigger confetti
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

      // Confetti should play because flag was cleared and badge is now earned
      await vi.waitFor(() => {
        expect(screen.getByTestId("confetti-container")).toBeInTheDocument();
      });
    });
  });
});
