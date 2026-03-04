"use client";

import { useState, useCallback, useId, type ReactNode } from "react";

interface ExpandableExampleProps {
  /** Title displayed in the collapsed header. */
  title: string;
  /** Content revealed when expanded. Supports nested MDX. */
  children: ReactNode;
}

/**
 * ExpandableExample — A collapsible content section for MDX.
 *
 * Client component. Collapsed by default with a title and chevron indicator.
 * Expands on click with a smooth CSS transition. Multiple instances on the
 * same page operate independently (each has its own local state).
 *
 * Keyboard accessible: focusable, toggles on Enter/Space.
 * Uses aria-expanded for screen readers.
 *
 * @example
 * <ExpandableExample title="See how Droid handles a refactor">
 *   Here's a full agent conversation showing the refactoring workflow...
 * </ExpandableExample>
 */
export function ExpandableExample({ title, children }: ExpandableExampleProps) {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();

  const toggle = useCallback(() => {
    setExpanded((prev) => !prev);
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggle();
      }
    },
    [toggle]
  );

  return (
    <div className="my-6 rounded-md border border-dashed border-neutral-700 bg-dark-base-secondary">
      {/* Header / trigger */}
      <button
        type="button"
        onClick={toggle}
        onKeyDown={handleKeyDown}
        aria-expanded={expanded}
        aria-controls={contentId}
        className="flex min-h-[44px] w-full items-center justify-between px-4 py-3 text-left font-mono text-sm font-semibold text-neutral-100 transition-colors duration-150 hover:text-accent-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-accent-100"
      >
        <span>{title}</span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
            expanded ? "rotate-180" : "rotate-0"
          }`}
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Expandable content */}
      <div
        id={contentId}
        role="region"
        aria-labelledby={undefined}
        className={`overflow-hidden transition-all duration-200 ease-in-out ${
          expanded ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="border-t border-dashed border-neutral-800 px-4 py-4">
          <div className="prose prose-sm [&>*:last-child]:mb-0">{children}</div>
        </div>
      </div>
    </div>
  );
}
