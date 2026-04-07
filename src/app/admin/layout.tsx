"use client";

import { useAuth } from "@/lib/auth";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";
import type { ReactNode } from "react";

const adminNavLinks = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/tracks", label: "Tracks" },
  { href: "/admin/lessons", label: "Lessons" },
  { href: "/admin/upload", label: "Upload" },
  { href: "/admin/format-guide", label: "Format Guide" },
];

/**
 * Admin layout — protects all /admin/* routes.
 * Redirects unauthenticated users to /login.
 * Shows forbidden message for non-admin users.
 * Includes admin navigation sidebar.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace("/login?returnUrl=/admin");
    }
  }, [loading, isAuthenticated, router]);

  function isActive(href: string): boolean {
    if (href === "/admin") return pathname === "/admin";
    return pathname.startsWith(href);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-4" />
          <p className="text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect in useEffect
  }

  if (!user?.isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-400 mb-2">Access Denied</h1>
          <p className="text-gray-400">
            You do not have admin privileges to access this page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4">
      {/* Admin sub-navigation */}
      <nav
        className="flex gap-1 border-b border-dashed border-neutral-800 py-2 mb-4"
        aria-label="Admin navigation"
      >
        {adminNavLinks.map((link) => (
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

      {children}
    </div>
  );
}
