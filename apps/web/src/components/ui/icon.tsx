const PATHS = {
  flame: "M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1-3-.500-6 2-9.500z",
  snow: "M12 2v20M3.500 7l17 10M20.500 7l-17 10M9.500 3.500L12 6l2.500-2.500M9.500 20.500L12 18l2.500 2.500",
  pot: "M9 3h6l-2 4h-2zM11 7c-4 2-6 5-6 8.500C5 19 8 21 12 21s7-2 7-5.500C19 12 17 9 13 7M12 11v6M10 12.500h3M10.500 15.500h3",
  pen: "M4 20l1-4L16 5l3 3L8 19z",
  chevron: "M9 5l7 7-7 7",
  book: "M12 6c-2-1.500-5-2-8-1.500V18c3-.500 6 0 8 1.500 2-1.500 5-2 8-1.500V4.500C17 4 14 4.500 12 6zM12 6v13",
  cup: "M7 4h10v5a5 5 0 0 1-10 0zM7 5H4c0 3 1 5 3 5M17 5h3c0 3-1 5-3 5M12 14v4M8 20h8",
  coin: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 3v3M12 18v3M3 12h3M18 12h3",
  spade: "M12 3c3 4 7 6 7 10a3.500 3.500 0 0 1-6 2.300L14 20h-4l1-4.700A3.500 3.500 0 0 1 5 13c0-4 4-6 7-10z",
  bolt: "M13 2L5 14h6l-1 8 8-12h-6z",
  clock: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 2",
  chart: "M4 19h16M5 15l5-5 3 3 6-7",
  team: "M5 21V5l7-2v18M12 8l7 2v11M3 21h18M8 8v0M8 12v0M8 16v0M15.500 13v0M15.500 17v0",
  lock: "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3",
  chevronsUp: "M5 12l7-7 7 7M5 20l7-7 7 7",
  play: "M7 4l12 8-12 8z",
} as const;

export type IconName = keyof typeof PATHS;

/** Line icon in the current text colour. Decorative: label it in the text. */
export function Icon({ name, size = 16, className = "" }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      className={`flex-shrink-0 ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
