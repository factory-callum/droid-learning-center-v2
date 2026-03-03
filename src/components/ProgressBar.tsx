interface ProgressBarProps {
  /** Percentage of completion (0–100). Clamped to valid range. */
  percent: number;
  /** Size variant: "sm" (4px height) or "md" (8px height). Defaults to "md". */
  size?: "sm" | "md";
}

const sizeStyles: Record<"sm" | "md", string> = {
  sm: "h-1",
  md: "h-2",
};

/**
 * ProgressBar — Displays a horizontal progress indicator.
 *
 * Server component. Uses Factory accent orange (#EF6F2E) for the fill.
 *
 * @example
 * <ProgressBar percent={75} size="md" />
 */
export function ProgressBar({ percent, size = "md" }: ProgressBarProps) {
  const clampedPercent = Math.min(100, Math.max(0, percent));

  return (
    <div
      role="progressbar"
      aria-valuenow={clampedPercent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${clampedPercent}% complete`}
      className={`w-full overflow-hidden rounded-full bg-neutral-900 ${sizeStyles[size]}`}
    >
      <div
        className="h-full rounded-full bg-accent-100 transition-all duration-300"
        style={{ width: `${clampedPercent}%` }}
      />
    </div>
  );
}
