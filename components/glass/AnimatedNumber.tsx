"use client";

import { useEffect, useRef, useState } from "react";

import { fmtZAR, fmtZARCompact, fmtNumber } from "@/lib/money";
import { cn } from "@/lib/utils";

type AnimatedNumberProps = {
  value: number;
  format?: "zar" | "zar-compact" | "number" | "percent";
  duration?: number;
  className?: string;
  decimals?: number;
  /** Animate roll-up on mount. Defaults to true. */
  animate?: boolean;
};

/**
 * Simple, hydration-safe number that renders its formatted value on SSR
 * and (optionally) rolls up from 0 → value on first client mount using rAF.
 * No framer-motion dependency — keeps the render tree identical server/client.
 */
export function AnimatedNumber({
  value,
  format = "number",
  duration = 900,
  className,
  decimals = 0,
  animate = true,
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!animate || hasAnimated.current) {
      setDisplay(value);
      return;
    }
    hasAnimated.current = true;

    // Roll from 0 → value using rAF + cubic-bezier-ish easing.
    const start = performance.now();
    const from = 0;
    const to = value;
    setDisplay(from);

    let rafId: number;
    const tick = (t: number) => {
      const elapsed = t - start;
      const progress = Math.min(1, elapsed / duration);
      // ease-out cubic-bezier(0.22,1,0.36,1) approximation: 1 - (1-x)^3
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = from + (to - from) * eased;
      setDisplay(current);
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration, animate]);

  return (
    <span className={cn("tnum tabular-nums", className)}>
      {formatValue(display, format, decimals)}
    </span>
  );
}

function formatValue(v: number, format: AnimatedNumberProps["format"], decimals: number): string {
  const rounded = decimals ? Math.round(v * 10 ** decimals) / 10 ** decimals : Math.round(v);
  switch (format) {
    case "zar":
      return fmtZAR(rounded);
    case "zar-compact":
      return fmtZARCompact(rounded);
    case "percent":
      return `${fmtNumber(rounded, decimals)}%`;
    case "number":
    default:
      return fmtNumber(rounded, decimals);
  }
}
