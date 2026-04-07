"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";

/** Navigation links visible at all times. */
const publicLinks = [
  { href: "/", label: "Home" },
  { href: "/tracks", label: "Tracks" },
];

export function Header() {
  const pathname = usePathname();
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  /** Check whether a nav link is "active" based on the current path. */
  function isActive(href: string): boolean {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  const navLinks = [
    ...publicLinks,
    ...(isAuthenticated ? [{ href: "/profile", label: "Profile" }] : []),
    ...(isAuthenticated && user?.isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-dashed border-neutral-800 bg-dark-base-primary/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-4">
        {/* Logo / Wordmark */}
        <Link
          href="/"
          className="flex min-h-[44px] items-center gap-2 font-mono text-sm font-semibold tracking-tight text-light-base-primary transition-colors hover:text-accent-100"
          aria-label="Droid Learning Center home"
        >
          {/* Factory-style logo glyph */}
          <svg
            aria-hidden="true"
            width="24"
            height="24"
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
          <span className="hidden sm:inline">Droid Learning Center</span>
          <span className="sm:hidden">DLC</span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          className="hidden items-center gap-1 sm:flex"
          aria-label="Main navigation"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-sm px-3 py-1.5 font-mono text-xs uppercase tracking-wide transition-colors ${
                isActive(link.href)
                  ? "bg-accent-100/15 text-accent-100"
                  : "text-neutral-400 hover:text-neutral-100"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Auth section + Mobile hamburger */}
        <div className="flex items-center gap-3">
          {/* Auth display — desktop */}
          <div className="hidden items-center gap-3 sm:flex">
            {isAuthenticated && user ? (
              <>
                <div className="flex items-center gap-2">
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-100/20 text-xs font-semibold text-accent-100"
                    aria-hidden="true"
                  >
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-mono text-xs text-neutral-300">
                    {user.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-sm px-3 py-1.5 font-mono text-xs uppercase tracking-wide text-neutral-500 transition-colors hover:text-neutral-100"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="rounded-sm border border-accent-100/30 bg-accent-100/10 px-3 py-1.5 font-mono text-xs uppercase tracking-wide text-accent-100 transition-colors hover:bg-accent-100/20"
              >
                Login
              </Link>
            )}
          </div>

          {/* Mobile hamburger button */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-11 w-11 items-center justify-center rounded-sm text-neutral-400 transition-colors hover:text-neutral-100 sm:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M5 5l10 10M15 5L5 15"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3 5h14M3 10h14M3 15h14"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile dropdown menu */}
      {mobileOpen && (
        <div className="border-t border-dashed border-neutral-800 bg-dark-base-primary px-4 pb-4 pt-2 sm:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-[44px] items-center rounded-sm px-3 font-mono text-xs uppercase tracking-wide transition-colors ${
                  isActive(link.href)
                    ? "bg-accent-100/15 text-accent-100"
                    : "text-neutral-400 hover:text-neutral-100"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Auth section — mobile */}
          <div className="mt-3 border-t border-dashed border-neutral-800 pt-3">
            {isAuthenticated && user ? (
              <div className="flex min-h-[44px] items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-100/20 text-xs font-semibold text-accent-100"
                    aria-hidden="true"
                  >
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-mono text-xs text-neutral-300">
                    {user.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="flex min-h-[44px] items-center rounded-sm px-3 py-2 font-mono text-xs uppercase tracking-wide text-neutral-500 transition-colors hover:text-neutral-100"
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-sm border border-accent-100/30 bg-accent-100/10 px-3 py-2 font-mono text-xs uppercase tracking-wide text-accent-100 transition-colors hover:bg-accent-100/20"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
