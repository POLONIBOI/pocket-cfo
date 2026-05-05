import { CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";
import { marginHealth } from "@/lib/calculations/pricing";

export function MarginChip({
  gpPercent,
  showIcon = true,
  className,
  size = "sm",
}: {
  gpPercent: number;
  showIcon?: boolean;
  className?: string;
  size?: "sm" | "md";
}) {
  const health = marginHealth(gpPercent);
  const palette = {
    healthy: "bg-primary/15 text-primary",
    tight: "bg-accent/20 text-accent",
    unviable: "bg-destructive/15 text-destructive",
  }[health];
  const Icon =
    health === "healthy" ? CircleCheck : health === "tight" ? TriangleAlert : CircleAlert;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full font-medium tabular-nums",
        size === "sm" ? "px-2 py-0.5 text-[0.7rem]" : "px-2.5 py-1 text-xs",
        palette,
        className,
      )}
    >
      {showIcon && <Icon className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"} />}
      {gpPercent.toFixed(1)}% GP
    </span>
  );
}

export function marginHealthLabel(gpPercent: number): string {
  const h = marginHealth(gpPercent);
  return h === "healthy" ? "Healthy" : h === "tight" ? "Tight" : "Unviable";
}
