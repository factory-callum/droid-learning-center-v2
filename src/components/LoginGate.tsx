"use client";

import { useAuth } from "@/lib/auth";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";

interface LoginGateProps {
  children: ReactNode;
}

/**
 * LoginGate — wraps content that requires authentication.
 *
 * If the user is not authenticated, auto-redirects to `/login?returnUrl=<currentPath>`
 * using `router.replace()`. Shows a loading spinner while checking auth or redirecting.
 * If authenticated, renders children.
 */
export function LoginGate({ children }: LoginGateProps) {
  const { isAuthenticated, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace(
        "/login?returnUrl=" + encodeURIComponent(pathname),
      );
    }
  }, [isAuthenticated, loading, pathname, router]);

  if (loading || !isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4">
        <div className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-neutral-700 border-t-accent-100" />
        <p className="font-mono text-sm text-neutral-400">Redirecting to login…</p>
      </div>
    );
  }

  return <>{children}</>;
}
