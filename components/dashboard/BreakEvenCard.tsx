"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, TriangleAlert } from "lucide-react";

import { GlassCard } from "@/components/glass/GlassCard";
import { AnimatedNumber } from "@/components/glass/AnimatedNumber";
import { fmtZAR } from "@/lib/money";
import { cn } from "@/lib/utils";

type BreakEvenCardProps = {
  fixedCosts: number;
  weightedGP: number;
  breakEvenPoint: number;
  currentSales: number;
  salesGap: number;
  progressPercent: number;
};

export function BreakEvenCard({
  fixedCosts,
  weightedGP,
  breakEvenPoint,
  currentSales,
  salesGap,
  progressPercent,
}: BreakEvenCardProps) {
  const onTrack = progressPercent >= 100;
  const almost = progressPercent >= 80 && progressPercent < 100;

  return (
    <GlassCard variant="strong" padded={false} className="p-7 relative overflow-hidden">
      <div
        className="pointer-events-none absolute -top-20 -right-20 h-80 w-80 rounded-full blur-[100px] opacity-60"
        style={{ background: onTrack ? "#8DE9C2" : almost ? "#FFD7A1" : "#FFB4B4" }}
      />
      <div className="relative">
        <div className="flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.18em] font-medium text-muted-foreground">
          {onTrack ? (
            <>
              <CheckCircle2 className="h-3 w-3 text-primary" /> Break-even hit
            </>
          ) : almost ? (
            <>
              <TriangleAlert className="h-3 w-3 text-accent" /> Break-even almost hit
            </>
          ) : (
            "Break-even this month"
          )}
        </div>

        <div className="mt-2 flex items-baseline gap-3">
          <span className="text-[0.95rem] font-medium text-muted-foreground">R</span>
          <AnimatedNumber
            value={breakEvenPoint}
            format="number"
            className="text-[4.5rem] font-semibold leading-none tracking-tight"
          />
          <span className="text-sm text-muted-foreground tabular-nums">/ month</span>
        </div>

        <p className="mt-3 text-sm text-muted-foreground max-w-xl leading-relaxed">
          {onTrack ? (
            <>
              You&apos;re <span className="text-foreground font-semibold tabular-nums">R{currentSales.toLocaleString("en-ZA")}</span> in sales this month — already past break-even. Every extra sale is profit.
            </>
          ) : (
            <>
              To cover {fmtZAR(fixedCosts)} of fixed costs at your weighted margin of{" "}
              <span className="text-foreground font-semibold">{weightedGP.toFixed(1)}%</span>,
              you need to sell{" "}
              <span className="text-foreground font-semibold tabular-nums">
                {fmtZAR(breakEvenPoint)}
              </span>{" "}
              a month. You&apos;re at{" "}
              <span className="text-foreground font-semibold tabular-nums">
                {fmtZAR(currentSales)}
              </span>
              {salesGap > 0 ? (
                <>
                  {" — R"}
                  <span className="text-foreground font-semibold tabular-nums">
                    {salesGap.toLocaleString("en-ZA")}
                  </span>
                  {" to go."}
                </>
              ) : (
                " — past the line, nicely done."
              )}
            </>
          )}
        </p>

        {/* Progress bar */}
        <div className="mt-5">
          <div className="flex justify-between items-center text-xs mb-2">
            <span className="text-muted-foreground">Progress to break-even</span>
            <span className="font-semibold tabular-nums">{progressPercent.toFixed(0)}%</span>
          </div>
          <div className="h-3 rounded-full bg-white/50 border border-white/60 overflow-hidden relative">
            <div
              className={cn(
                "h-full transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                onTrack ? "bg-primary" : almost ? "bg-accent" : "bg-gradient-to-r from-primary/60 to-primary",
              )}
              style={{ width: `${Math.min(100, progressPercent)}%` }}
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-white/40">
          <div className="flex flex-wrap gap-6 text-xs">
            <div>
              <div className="text-muted-foreground">Weighted margin</div>
              <div className="mt-0.5 text-sm font-semibold tabular-nums">
                {weightedGP.toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">Fixed costs</div>
              <div className="mt-0.5 text-sm font-semibold tabular-nums">
                {fmtZAR(fixedCosts)}
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">This month sales</div>
              <div className="mt-0.5 text-sm font-semibold tabular-nums">
                {fmtZAR(currentSales)}
              </div>
            </div>
          </div>
          <Link
            href="/scenarios"
            className="text-xs font-semibold text-primary inline-flex items-center gap-1 hover:underline"
          >
            Run a scenario <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </GlassCard>
  );
}
