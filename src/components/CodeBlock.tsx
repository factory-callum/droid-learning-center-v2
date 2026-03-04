"use client";

import { useState, useCallback, useRef, type ReactNode } from "react";

interface CodeBlockProps {
  /** The language label (e.g., "typescript", "bash"). */
  language?: string;
  /** The code content (pre > code children). */
  children: ReactNode;
}

/**
 * CodeBlock — A wrapper for code blocks that adds a copy-to-clipboard button
 * and a language label header.
 *
 * Client component. Provides horizontal scroll for long lines.
 * Copy button shows a brief "Copied!" confirmation.
 *
 * @example
 * <CodeBlock language="typescript">
 *   <pre><code>const x = 42;</code></pre>
 * </CodeBlock>
 */
export function CodeBlock({ language, children }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const codeRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleCopy = useCallback(async () => {
    if (!codeRef.current) return;

    // Extract text content from the rendered code block
    const codeElement =
      codeRef.current.querySelector("code") ?? codeRef.current;
    const text = codeElement.textContent ?? "";

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      // Clipboard API failed — no-op
    }
  }, []);

  return (
    <div className="group relative my-6 rounded-lg border border-neutral-800 bg-dark-base-secondary">
      {/* Header with language label and copy button */}
      <div className="flex items-center justify-between border-b border-neutral-800 px-4 py-2">
        {language ? (
          <span className="font-mono text-xs text-neutral-500">{language}</span>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Copied" : "Copy code"}
          className="flex min-h-[44px] items-center gap-1 rounded-sm px-2 py-1 font-mono text-xs text-neutral-500 transition-colors duration-150 hover:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-accent-100 focus:ring-offset-1 focus:ring-offset-dark-base-secondary"
        >
          {copied ? (
            <>
              <CopiedIcon />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <CopyIcon />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Code content with horizontal scroll */}
      <div ref={codeRef} className="overflow-x-auto [&>pre]:my-0 [&>pre]:rounded-t-none [&>pre]:border-0">
        {children}
      </div>
    </div>
  );
}

function CopyIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CopiedIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5 text-[var(--color-success)]"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
