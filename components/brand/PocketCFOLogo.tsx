import { cn } from "@/lib/utils";

/**
 * Pocket CFO mark — a stylised "pocket" with a calm coin-glow inside.
 * Uses currentColor for the shell so it tints with nav text, and a
 * brand-tone fill for the coin glow so it pops on dark or light.
 */
export function PocketCFOLogo({
  className,
  size = 32,
  withWordmark = false,
}: {
  className?: string;
  size?: number;
  withWordmark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-current", className)}>
      <svg
        viewBox="0 0 48 48"
        width={size}
        height={size}
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="cfo-coin" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#23C28F" />
            <stop offset="100%" stopColor="#0E9F6E" />
          </linearGradient>
        </defs>
        {/* Pocket shell — rounded trapezoid, stroke = currentColor */}
        <path
          d="M8 14 C8 11.2, 10.2 9, 13 9 H35 C37.8 9, 40 11.2, 40 14 V32 C40 37.5, 35.5 42, 30 42 H18 C12.5 42, 8 37.5, 8 32 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Coin / pulse inside */}
        <circle cx="24" cy="25" r="6.2" fill="url(#cfo-coin)" />
        <circle cx="24" cy="25" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.25" />
        {/* Pocket flap hint */}
        <path d="M16 9 V14 H32 V9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {withWordmark && (
        <span className="flex flex-col leading-[1.02]">
          <span className="text-[0.95em] font-semibold tracking-tight">Pocket CFO</span>
          <span className="text-[0.55em] font-medium text-muted-foreground tracking-widest uppercase">
            Your money, sorted.
          </span>
        </span>
      )}
    </span>
  );
}
