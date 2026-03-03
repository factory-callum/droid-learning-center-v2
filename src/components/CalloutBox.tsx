import type { ReactNode } from "react";

export type CalloutVariant = "tip" | "warning" | "info" | "try";

interface CalloutBoxProps {
  /** The variant determines the icon, color, and label. */
  type: CalloutVariant;
  /** Nested MDX content (code blocks, lists, links, etc.). */
  children: ReactNode;
}

const variantConfig: Record<
  CalloutVariant,
  {
    label: string;
    borderColor: string;
    bgColor: string;
    iconColor: string;
    labelColor: string;
    icon: ReactNode;
  }
> = {
  tip: {
    label: "Tip",
    borderColor: "border-l-[var(--color-success)]",
    bgColor: "bg-[rgba(34,197,94,0.08)]",
    iconColor: "text-[var(--color-success)]",
    labelColor: "text-[var(--color-success)]",
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path d="M9 18h6" />
        <path d="M10 22h4" />
        <path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" />
      </svg>
    ),
  },
  warning: {
    label: "Warning",
    borderColor: "border-l-[var(--color-warning)]",
    bgColor: "bg-[rgba(245,158,11,0.08)]",
    iconColor: "text-[var(--color-warning)]",
    labelColor: "text-[var(--color-warning)]",
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    ),
  },
  info: {
    label: "Info",
    borderColor: "border-l-[var(--color-info)]",
    bgColor: "bg-[rgba(59,130,246,0.08)]",
    iconColor: "text-[var(--color-info)]",
    labelColor: "text-[var(--color-info)]",
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="16" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
      </svg>
    ),
  },
  try: {
    label: "Try It",
    borderColor: "border-l-[var(--color-try)]",
    bgColor: "bg-[rgba(239,111,46,0.08)]",
    iconColor: "text-[var(--color-try)]",
    labelColor: "text-[var(--color-try)]",
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
      </svg>
    ),
  },
};

/**
 * CalloutBox — A styled callout for MDX content.
 *
 * Server component. Supports nested MDX content including code blocks, lists, and links.
 *
 * @example
 * <CalloutBox type="tip">
 *   Always commit your AGENTS.md to version control.
 * </CalloutBox>
 */
export function CalloutBox({ type, children }: CalloutBoxProps) {
  const config = variantConfig[type];

  return (
    <aside
      role="note"
      data-callout-type={type}
      className={`my-6 rounded-md border-l-4 ${config.borderColor} ${config.bgColor} p-4`}
    >
      <div className="mb-2 flex items-center gap-2">
        <span className={config.iconColor}>{config.icon}</span>
        <span
          className={`font-mono text-sm font-semibold uppercase tracking-wide ${config.labelColor}`}
        >
          {config.label}
        </span>
      </div>
      <div className="prose prose-sm [&>*:last-child]:mb-0">{children}</div>
    </aside>
  );
}
