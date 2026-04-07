import Link from "next/link";
import type { Metadata } from "next";
import { getAllTracks, getStats } from "@/lib/content-service";
import { LandingTrackCards } from "@/components/LandingTrackCards";

/** Use dynamic rendering since content is served from the database. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Droid Learning Center — Become a Droid Whisperer",
  description:
    "Master Factory and Droid through guided learning paths. Become a Droid Whisperer with interactive lessons, quizzes, and hands-on exercises.",
};

const valueProps = [
  {
    title: "Structured Learning Paths",
    description:
      "Five carefully designed tracks take you from first session to orchestrating multi-agent missions. Each track builds on the previous one, ensuring you develop skills in the right order.",
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M4 6h16M4 12h10M4 18h14"
          stroke="var(--accent-100)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    title: "Interactive Exercises",
    description:
      "Every lesson includes quizzes, expandable real-world examples, and hands-on activities. Test your understanding immediately and see how Droid handles real enterprise scenarios.",
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="3"
          stroke="var(--accent-100)"
          strokeWidth="1.5"
        />
        <path
          d="M8 12l3 3 5-6"
          stroke="var(--accent-100)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    title: "Enterprise-Grade Patterns",
    description:
      "Content is designed for professional teams working on large codebases. Learn CI/CD integration, compliance workflows, team configuration, and organizational scaling strategies.",
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="2"
          y="7"
          width="20"
          height="14"
          rx="2"
          stroke="var(--accent-100)"
          strokeWidth="1.5"
        />
        <path
          d="M16 7V5a4 4 0 0 0-8 0v2"
          stroke="var(--accent-100)"
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    title: "Track Your Progress",
    description:
      "Mark lessons as complete, earn track badges, and work toward the coveted Droid Whisperer certification. Your progress persists across sessions so you can learn at your own pace.",
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="var(--accent-100)"
          strokeWidth="1.5"
        />
        <path
          d="M12 7v5l3 3"
          stroke="var(--accent-100)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

export default function HomePage() {
  const tracks = getAllTracks();
  const stats = getStats();

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-dashed border-neutral-800 bg-dark-base-primary px-4 py-16 sm:py-24">
        <div className="mx-auto max-w-[1200px] text-center">
          {/* Decorative badge */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-dashed border-neutral-700 bg-dark-base-secondary px-4 py-1.5">
            <span className="h-2 w-2 rounded-full bg-accent-100" />
            <span className="font-mono text-xs uppercase tracking-wide text-neutral-400">
              Free &amp; Interactive Learning
            </span>
          </div>

          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-light-base-primary sm:text-5xl lg:text-6xl">
            Become a{" "}
            <span className="text-accent-100">Droid Whisperer</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg text-neutral-400 sm:text-xl">
            Master Factory and Droid through five guided learning tracks.
            From your first session to orchestrating multi-agent missions,
            build the skills that transform how your team writes software.
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/tracks"
              className="inline-flex items-center gap-2 rounded-sm bg-accent-100 px-6 py-3 font-mono text-sm font-semibold uppercase tracking-wide text-dark-base-primary transition-colors hover:bg-accent-200"
            >
              Start Learning
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M5 3l4 4-4 4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-sm border border-neutral-700 px-6 py-3 font-mono text-sm uppercase tracking-wide text-neutral-300 transition-colors hover:border-neutral-500 hover:text-neutral-100"
            >
              Log In
            </Link>
          </div>

          {/* Stats — dynamically computed from database */}
          <div className="mx-auto mt-12 flex max-w-md justify-center gap-8 sm:gap-12">
            <div className="text-center">
              <div className="font-mono text-2xl font-bold text-light-base-primary">
                {stats.totalTracks}
              </div>
              <div className="font-mono text-xs uppercase tracking-wide text-neutral-500">
                Tracks
              </div>
            </div>
            <div className="text-center">
              <div className="font-mono text-2xl font-bold text-light-base-primary">
                {stats.totalLessons}
              </div>
              <div className="font-mono text-xs uppercase tracking-wide text-neutral-500">
                Lessons
              </div>
            </div>
            <div className="text-center">
              <div className="font-mono text-2xl font-bold text-light-base-primary">
                {stats.totalDurationMinutes}+
              </div>
              <div className="font-mono text-xs uppercase tracking-wide text-neutral-500">
                Minutes
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Track Overview Cards Section */}
      <section className="border-b border-dashed border-neutral-800 bg-dark-base-primary px-4 py-16">
        <div className="mx-auto max-w-[1200px]">
          <div className="mb-10 text-center">
            <h2 className="font-mono text-sm uppercase tracking-wide text-accent-100">
              Learning Tracks
            </h2>
            <p className="mt-2 text-2xl font-semibold text-light-base-primary sm:text-3xl">
              Five tracks. One complete journey.
            </p>
            <p className="mt-3 mx-auto max-w-xl text-sm text-neutral-400">
              Each track builds on the previous one, progressively unlocking
              more advanced capabilities. Start with the fundamentals and
              advance to enterprise-scale orchestration.
            </p>
          </div>

          <LandingTrackCards tracks={tracks} />
        </div>
      </section>

      {/* Value Proposition Sections */}
      <section className="bg-dark-base-primary px-4 py-16">
        <div className="mx-auto max-w-[1200px]">
          <div className="mb-10 text-center">
            <h2 className="font-mono text-sm uppercase tracking-wide text-accent-100">
              Why This Platform
            </h2>
            <p className="mt-2 text-2xl font-semibold text-light-base-primary sm:text-3xl">
              Built for professional teams
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {valueProps.map((prop) => (
              <div
                key={prop.title}
                className="rounded-md border border-dashed border-neutral-800 bg-dark-base-secondary p-6"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-sm bg-accent-100/10">
                  {prop.icon}
                </div>
                <h3 className="mb-2 text-lg font-semibold text-light-base-primary">
                  {prop.title}
                </h3>
                <p className="text-sm leading-relaxed text-neutral-400">
                  {prop.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="border-t border-dashed border-neutral-800 bg-dark-base-primary px-4 py-16">
        <div className="mx-auto max-w-[1200px] text-center">
          <h2 className="text-2xl font-semibold text-light-base-primary sm:text-3xl">
            Ready to transform your workflow?
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-neutral-400">
            Join thousands of engineers who have accelerated their development
            workflow with Factory and Droid.
          </p>
          <Link
            href="/tracks"
            className="mt-6 inline-flex items-center gap-2 rounded-sm bg-accent-100 px-6 py-3 font-mono text-sm font-semibold uppercase tracking-wide text-dark-base-primary transition-colors hover:bg-accent-200"
          >
            Get Started Now
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M5 3l4 4-4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        </div>
      </section>
    </div>
  );
}
