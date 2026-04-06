"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth, sanitizeReturnUrl } from "@/lib/auth";

/**
 * LoginForm — the login form client component.
 *
 * Separated from page.tsx to allow wrapping with Suspense
 * (required by Next.js for useSearchParams during static generation).
 */
export function LoginForm() {
  const { login, loginSSO, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  const rawReturnUrl = searchParams.get("returnUrl");
  const redirectTo = sanitizeReturnUrl(rawReturnUrl);

  // If already authenticated, redirect immediately
  if (!loading && isAuthenticated) {
    router.replace(redirectTo);
    return null;
  }

  function validateEmail(value: string): string | null {
    if (!value.trim()) {
      return "Please enter your email address.";
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return "Please enter a valid email address.";
    }
    return null;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const validationError = validateEmail(email);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    await login(email);
    router.push(redirectTo);
  }

  async function handleSSO() {
    setError(null);
    await loginSSO();
    router.push(redirectTo);
  }

  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Header */}
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="mb-4 inline-flex items-center gap-2 font-mono text-sm text-neutral-400 transition-colors hover:text-neutral-200"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="2"
                y="2"
                width="20"
                height="20"
                rx="4"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M8 8h8M8 12h5"
                stroke="var(--accent-100)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </Link>
          <h1 className="font-mono text-2xl font-semibold text-light-base-primary">
            Log In
          </h1>
          <p className="mt-2 text-sm text-neutral-400">
            Sign in to access advanced learning tracks and track your progress.
          </p>
        </div>

        {/* Email form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block font-mono text-xs uppercase tracking-wide text-neutral-400"
            >
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="you@company.com"
              autoComplete="email"
              className="w-full min-h-[44px] rounded-sm border border-neutral-700 bg-dark-base-primary px-3 py-2.5 text-sm text-light-base-primary placeholder-neutral-600 outline-none transition-colors focus:border-accent-100 focus:ring-1 focus:ring-accent-100"
            />
          </div>

          {/* Error message */}
          {error && (
            <p className="text-sm text-[var(--color-error)]" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-sm bg-accent-100 px-4 py-2.5 font-mono text-sm font-semibold uppercase tracking-wide text-dark-base-primary transition-colors hover:bg-accent-200"
          >
            Log In
          </button>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-neutral-800" />
          <span className="font-mono text-xs text-neutral-600">or</span>
          <div className="h-px flex-1 bg-neutral-800" />
        </div>

        {/* SSO Mock */}
        <button
          type="button"
          onClick={handleSSO}
          className="w-full min-h-[44px] rounded-sm border border-neutral-700 bg-dark-base-secondary px-4 py-2.5 font-mono text-sm font-semibold uppercase tracking-wide text-neutral-200 transition-colors hover:border-neutral-500 hover:text-light-base-primary"
        >
          Continue with SSO
        </button>

        {/* Back link */}
        <p className="mt-6 text-center text-sm text-neutral-500">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center text-accent-100 transition-colors hover:text-accent-200"
          >
            ← Back to Home
          </Link>
        </p>
      </div>
    </div>
  );
}
