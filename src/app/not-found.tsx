import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page Not Found | Droid Learning Center",
};

export default function NotFound() {
  return (
    <main className="flex min-h-[80vh] flex-col items-center justify-center bg-dark-base-primary px-4 text-center">
      {/* Large 404 display */}
      <h1 className="font-mono text-7xl font-bold tracking-tight text-neutral-800 sm:text-9xl">
        404
      </h1>

      {/* Message */}
      <h2 className="mt-4 font-mono text-xl font-semibold text-light-base-primary sm:text-2xl">
        Page Not Found
      </h2>
      <p className="mt-2 max-w-md text-sm text-neutral-500">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
        Head back to the learning center to continue your journey.
      </p>

      {/* Factory-styled CTA */}
      <Link
        href="/"
        className="mt-8 inline-flex min-h-[44px] items-center gap-2 rounded-sm border border-accent-100/30 bg-accent-100/10 px-5 py-2.5 font-mono text-sm uppercase tracking-wide text-accent-100 transition-colors hover:bg-accent-100/20"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M10 12L6 8l4-4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Back to Home
      </Link>

      {/* Factory branding */}
      <div className="mt-16 flex items-center gap-2 text-neutral-700">
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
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
        <span className="font-mono text-xs">Droid Learning Center</span>
      </div>
    </main>
  );
}
