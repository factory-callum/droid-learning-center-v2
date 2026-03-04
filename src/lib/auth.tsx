"use client";

import {
  createContext,
  useContext,
  useCallback,
  useSyncExternalStore,
  type ReactNode,
} from "react";

interface User {
  name: string;
  email: string;
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string) => void;
  loginSSO: () => void;
  logout: () => void;
}

const AUTH_STORAGE_KEY = "dlc-auth";

let listeners: Array<() => void> = [];

/**
 * Cached snapshot of the current auth user. Only re-parsed from
 * localStorage inside emitChange(), so getSnapshot() always returns
 * a referentially stable value — required by useSyncExternalStore.
 */
let cachedSnapshot: User | null = null;
let snapshotInitialized = false;

function readFromStorage(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(AUTH_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored) as User;
    }
  } catch {
    // Invalid JSON in localStorage
  }
  return null;
}

function emitChange(): void {
  cachedSnapshot = readFromStorage();
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(callback: () => void): () => void {
  listeners = [...listeners, callback];
  return () => {
    listeners = listeners.filter((l) => l !== callback);
  };
}

function getSnapshot(): User | null {
  if (!snapshotInitialized) {
    cachedSnapshot = readFromStorage();
    snapshotInitialized = true;
  }
  return cachedSnapshot;
}

function getServerSnapshot(): User | null {
  return null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const user = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const login = useCallback((email: string) => {
    const name = email.split("@")[0] ?? email;
    const newUser: User = { name, email };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(newUser));
    emitChange();
  }, []);

  const loginSSO = useCallback(() => {
    const ssoUser: User = { name: "demo", email: "demo@factory.ai" };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(ssoUser));
    emitChange();
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    emitChange();
  }, []);

  const value: AuthContextValue = {
    user,
    isAuthenticated: user !== null,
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

/**
 * Reset the cached auth snapshot. Only needed in tests to avoid stale
 * state across test cases.
 */
export function resetAuthCache(): void {
  cachedSnapshot = null;
  snapshotInitialized = false;
  listeners = [];
}
