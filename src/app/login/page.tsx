import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Log In — Droid Learning Center",
  description:
    "Sign in to access advanced learning tracks and track your progress.",
};

/**
 * Login page — wrapped in Suspense to support useSearchParams
 * during static generation.
 */
export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[80vh] items-center justify-center">
          <span className="font-mono text-sm text-neutral-500">Loading...</span>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
