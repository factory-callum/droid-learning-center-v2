"use client";

import { useAuth } from "@/lib/auth";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

interface LoginGateProps {
  children: ReactNode;
}

/**
 * LoginGate — wraps content that requires authentication.
 *
 * If the user is not authenticated, shows a prompt directing them to log in,
 * with a redirect back to the current page. If authenticated, renders children.
 */
export function LoginGate({ children }: LoginGateProps) {
  const { isAuthenticated } = useAuth();
  const pathname = usePathname();

  if (isAuthenticated) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      {/* Lock icon */}
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-neutral-700 bg-neutral-900">
        <svg
          width="28"
          height="28"
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="6"
            y="12"
            width="16"
            height="12"
            rx="2"
            fill="var(--neutral-600)"
          />
          <path
            d="M9 12V9a5 5 0 0 1 10 0v3"
            stroke="var(--neutral-600)"
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="14" cy="18" r="1.5" fill="var(--neutral-900)" />
        </svg>
      </div>

      <h2 className="mb-2 font-mono text-xl font-semibold text-light-base-primary">
        Login Required
      </h2>
      <p className="mb-6 max-w-md text-sm text-neutral-400">
        This content requires authentication. Log in to access advanced tracks
        and continue your learning journey.
      </p>

      <Link
        href={`/login?redirect=${encodeURIComponent(pathname)}`}
        className="inline-flex items-center gap-2 rounded-sm bg-accent-100 px-5 py-2.5 font-mono text-sm font-semibold uppercase tracking-wide text-dark-base-primary transition-colors hover:bg-accent-200"
      >
        Log In to Continue
      </Link>
    </div>
  );
}
