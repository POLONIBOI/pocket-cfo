"use client";

import { ArrowUpRight, ArrowDownRight } from "lucide-react";

import { GlassCard } from "@/components/glass/GlassCard";
import { AnimatedNumber } from "@/components/glass/AnimatedNumber";
import { cn } from "@/lib/utils";
import { fmtZAR } from "@/lib/money";

type HeroProfitProps = {
  profit: number;
  revenue: number;
  expenses: number;
  monthLabel: string;
  deltaPct?: number; // change vs previous month
};

export function HeroProfit({ profit, revenue, expenses, monthLabel, deltaPct = 0 }: HeroProfitProps) {
  const positive = profit >= 0;
  const deltaPositive = deltaPct >= 0;

  return (
    <GlassCard
      variant="strong"
      padded={false}
      className="overflow-hidden relative p-8"
    >
      {/* Ambient glow behind the number */}
      <div
        className="pointer-events-none absolute -top-16 -right-20 h-80 w-80 rounded-full blur-[80px] opacity-60"
        style={{ background: "radial-gradient(circle, #8DE9C2 0%, transparent 70%)" }}
      />

      <div className="relative">
        <div className="flex items-center justify-between">
          <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground font-medium">
            {monthLabel} · Profit
          </div>
          {deltaPct !== 0 && (
            <div
              className={cn(
                "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.72rem] font-medium tabular-nums",
                deltaPositive
                  ? "bg-primary/15 text-primary"
                  : "bg-destructive/15 text-destructive",
              )}
            >
              {deltaPositive ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {deltaPositive ? "+" : ""}
              {deltaPct.toFixed(1)}% vs last month
            </div>
          )}
        </div>

        <div className="mt-3 flex items-baseline gap-2">
          <span className={cn("text-[0.95rem] font-medium", positive ? "text-primary" : "text-destructive")}>
            {positive ? "+" : ""}R
          </span>
          <AnimatedNumber
            value={Math.abs(profit)}
            format="number"
            duration={1}
            className={cn(
              "text-[5.5rem] font-semibold leading-none tracking-tight",
              positive ? "text-foreground" : "text-destructive",
            )}
          />
        </div>

        <p className="mt-4 max-w-md text-sm text-muted-foreground">
          {positive
            ? `You brought in R${revenue.toLocaleString("en-ZA")} and spent R${expenses.toLocaleString("en-ZA")} this month. That's money in the bank.`
            : `You're spending more than you're earning this month. Time to review expenses.`}
        </p>

        {/* Income vs Expense inline bar */}
        <div className="mt-6">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-primary" />
              <span className="text-muted-foreground">Money in</span>
              <span className="font-semibold text-foreground tnum tabular-nums">
                {fmtZAR(revenue)}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-chart-3" />
              <span className="text-muted-foreground">Money out</span>
              <span className="font-semibold text-foreground tnum tabular-nums">
                {fmtZAR(expenses)}
              </span>
            </span>
          </div>
          <div className="flex h-2 overflow-hidden rounded-full bg-white/40 border border-white/50">
            <div
              className="bg-primary"
              style={{
                width: `${revenue + expenses === 0 ? 0 : (revenue / (revenue + expenses)) * 100}%`,
              }}
            />
            <div
              className="bg-chart-3"
              style={{
                width: `${revenue + expenses === 0 ? 0 : (expenses / (revenue + expenses)) * 100}%`,
              }}
            />
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
