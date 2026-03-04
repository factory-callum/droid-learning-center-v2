import Link from "next/link";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-dashed border-neutral-800 bg-dark-base-primary">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-4 px-4 py-8 sm:flex-row sm:justify-between">
        {/* Branding */}
        <div className="flex items-center gap-2">
          <svg
            aria-hidden="true"
            width="20"
            height="20"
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
              stroke="var(--neutral-600)"
              strokeWidth="1.5"
            />
            <path
              d="M8 8h8M8 12h5"
              stroke="var(--accent-100)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-mono text-xs text-neutral-500">
            © {year} Factory. All rights reserved.
          </span>
        </div>

        {/* Footer links */}
        <nav aria-label="Footer navigation" className="flex items-center gap-4">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center font-mono text-xs uppercase tracking-wide text-neutral-500 transition-colors hover:text-neutral-300"
          >
            Home
          </Link>
          <Link
            href="/tracks"
            className="inline-flex min-h-[44px] items-center font-mono text-xs uppercase tracking-wide text-neutral-500 transition-colors hover:text-neutral-300"
          >
            Tracks
          </Link>
          <a
            href="https://www.factory.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center font-mono text-xs uppercase tracking-wide text-neutral-500 transition-colors hover:text-neutral-300"
          >
            Factory
          </a>
        </nav>
      </div>
    </footer>
  );
}
