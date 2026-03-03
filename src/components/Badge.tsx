interface BadgeProps {
  /** Display label for the badge. */
  label: string;
  /** Whether the badge has been earned (unlocked) or not (locked). */
  unlocked: boolean;
  /** Optional size in pixels. Defaults to 80. */
  size?: number;
}

/**
 * Badge — SVG-based achievement badge with locked/unlocked states.
 *
 * Locked: grayscale with a lock icon overlay.
 * Unlocked: Factory brand orange/colored with a star/checkmark.
 *
 * Server component.
 *
 * @example
 * <Badge label="Getting Started" unlocked={true} />
 * <Badge label="Advanced Config" unlocked={false} />
 */
export function Badge({ label, unlocked, size = 80 }: BadgeProps) {
  return (
    <div
      className="flex flex-col items-center gap-2"
      data-badge-state={unlocked ? "unlocked" : "locked"}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {unlocked ? <UnlockedBadge /> : <LockedBadge />}
      </svg>
      <span
        className={`text-center font-mono text-xs font-medium uppercase tracking-wide ${
          unlocked ? "text-accent-100" : "text-neutral-500"
        }`}
      >
        {label}
      </span>
    </div>
  );
}

function UnlockedBadge() {
  return (
    <>
      {/* Outer hexagon shape */}
      <path
        d="M40 4L70 20V52L40 68L10 52V20L40 4Z"
        fill="var(--accent-300)"
        stroke="var(--accent-100)"
        strokeWidth="2"
      />
      {/* Inner glow circle */}
      <circle cx="40" cy="38" r="18" fill="var(--accent-200)" opacity="0.3" />
      {/* Star icon */}
      <path
        d="M40 22L44.5 31.2L54.7 32.7L47.3 39.9L49 50L40 45.2L31 50L32.7 39.9L25.3 32.7L35.5 31.2L40 22Z"
        fill="var(--accent-100)"
        stroke="var(--dark-base-primary)"
        strokeWidth="0.5"
      />
      {/* Bottom banner */}
      <rect
        x="20"
        y="58"
        width="40"
        height="12"
        rx="2"
        fill="var(--accent-100)"
      />
      <text
        x="40"
        y="67"
        textAnchor="middle"
        fill="var(--dark-base-primary)"
        fontSize="6"
        fontWeight="700"
        fontFamily="var(--font-geist-mono), monospace"
      >
        EARNED
      </text>
    </>
  );
}

function LockedBadge() {
  return (
    <>
      {/* Outer hexagon shape — gray */}
      <path
        d="M40 4L70 20V52L40 68L10 52V20L40 4Z"
        fill="var(--neutral-900)"
        stroke="var(--neutral-700)"
        strokeWidth="2"
      />
      {/* Inner circle — muted */}
      <circle cx="40" cy="36" r="14" fill="var(--neutral-800)" />
      {/* Lock body */}
      <rect
        x="33"
        y="35"
        width="14"
        height="11"
        rx="2"
        fill="var(--neutral-600)"
      />
      {/* Lock shackle */}
      <path
        d="M35 35V31a5 5 0 0 1 10 0v4"
        stroke="var(--neutral-600)"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      {/* Keyhole */}
      <circle cx="40" cy="40" r="1.5" fill="var(--neutral-900)" />
      {/* Bottom banner — muted */}
      <rect
        x="20"
        y="58"
        width="40"
        height="12"
        rx="2"
        fill="var(--neutral-800)"
      />
      <text
        x="40"
        y="67"
        textAnchor="middle"
        fill="var(--neutral-500)"
        fontSize="6"
        fontWeight="700"
        fontFamily="var(--font-geist-mono), monospace"
      >
        LOCKED
      </text>
    </>
  );
}
