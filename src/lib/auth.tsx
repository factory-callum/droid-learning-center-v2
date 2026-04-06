"use client";

import {
  createContext,
  useContext,
  useCallback,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";

interface User {
  name: string;
  email: string;
  isAdmin?: boolean;
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string) => Promise<void>;
  loginSSO: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Sanitize a returnUrl to prevent open redirect attacks.
 * Only allows relative paths starting with /.
 */
export function sanitizeReturnUrl(
  returnUrl: string | null | undefined,
): string {
  if (!returnUrl) {
    return "/";
  }
  // Must start with / and not start with // (protocol-relative URL)
  if (returnUrl.startsWith("/") && !returnUrl.startsWith("//")) {
    return returnUrl;
  }
  return "/";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // AbortController ref for the initial /me check.
  // login/loginSSO abort this controller so a stale /me response
  // cannot overwrite the freshly-authenticated user.
  const meAbortRef = useRef<AbortController | null>(null);

  // On mount, check the current session via GET /api/auth/me
  useEffect(() => {
    const controller = new AbortController();
    meAbortRef.current = controller;

    async function checkSession() {
      try {
        const res = await fetch("/api/auth/me", {
          credentials: "include",
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          if (!controller.signal.aborted) {
            setUser(data.user);
          }
        } else {
          if (!controller.signal.aborted) {
            setUser(null);
          }
        }
      } catch {
        // Network error or abort — treat as unauthenticated (unless aborted)
        if (!controller.signal.aborted) {
          setUser(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    checkSession();

    return () => {
      controller.abort();
    };
  }, []);

  const login = useCallback(async (email: string) => {
    // Cancel any in-flight /me check to prevent it from overwriting login result
    meAbortRef.current?.abort();

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
      credentials: "include",
    });
    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
      setLoading(false);
    }
  }, []);

  const loginSSO = useCallback(async () => {
    // Cancel any in-flight /me check to prevent it from overwriting login result
    meAbortRef.current?.abort();

    const res = await fetch("/api/auth/sso", {
      method: "POST",
      credentials: "include",
    });
    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    setUser(null);
  }, []);

  const value: AuthContextValue = {
    user,
    isAuthenticated: user !== null,
    loading,
    login,
    loginSSO,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
