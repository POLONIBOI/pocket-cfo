import * as React from "react";
import { cn } from "@/lib/utils";

type GlassCardProps = React.HTMLAttributes<HTMLDivElement> & {
  variant?: "default" | "strong" | "subtle";
  padded?: boolean;
  interactive?: boolean;
};

/**
 * The glass primitive used everywhere.
 * - default: translucent white glass with blur
 * - strong:  near-opaque frosted glass (for primary hero cards)
 * - subtle:  lighter glass (for nested surfaces)
 */
export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, variant = "default", padded = true, interactive = false, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "rounded-[28px] relative",
          variant === "default" &&
            "glass",
          variant === "strong" &&
            "glass-strong",
          variant === "subtle" &&
            "bg-white/40 backdrop-blur-xl border border-white/30",
          padded && "p-5",
          interactive &&
            "transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:shadow-[0_1px_0_0_rgba(255,255,255,0.65)_inset,0_28px_52px_-28px_rgba(15,23,42,0.26)]",
          className,
        )}
        {...props}
      />
    );
  },
);
GlassCard.displayName = "GlassCard";
