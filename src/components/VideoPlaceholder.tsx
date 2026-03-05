/**
 * VideoPlaceholder — A styled placeholder for future video embedding.
 *
 * Server component. Displays a dashed-border container with a play icon
 * and "Video coming soon" text. Intended to be placed at the top of every
 * lesson MDX file, immediately after the H1 heading.
 *
 * @example
 * <VideoPlaceholder />
 */
export function VideoPlaceholder() {
  return (
    <div
      data-testid="video-placeholder"
      className="my-6 flex w-full items-center justify-center gap-3 rounded-md border border-dashed border-neutral-700 bg-dark-base-secondary px-4 py-12 sm:h-[200px]"
    >
      {/* Play icon (circle with triangle) */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-8 w-8 shrink-0 text-neutral-500"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <polygon points="10,8 16,12 10,16" fill="currentColor" stroke="none" />
      </svg>

      <span className="font-mono text-sm text-neutral-500">
        Video coming soon
      </span>
    </div>
  );
}
