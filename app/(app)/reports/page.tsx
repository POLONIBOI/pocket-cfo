"use client";

import { useMemo } from "react";
import { ArrowDownRight, ArrowUpRight, Download, Sparkles } from "lucide-react";

import { GlassCard } from "@/components/glass/GlassCard";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ProfitTrendChart } from "@/components/charts/ProfitTrendChart";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR, fmtZARCompact } from "@/lib/money";
import { cn } from "@/lib/utils";

const EXPENSE_LABELS: Record<string, string> = {
  materials: "Materials",
  labor: "Labour",
  rent: "Rent",
  utilities: "Utilities",
  marketing: "Marketing",
  transport: "Transport",
  equipment: "Equipment",
  professional_fees: "Professional fees",
  stock: "Stock",
  other: "Other",
};

const INCOME_LABELS: Record<string, string> = {
  sales: "Sales",
  services: "Services",
  grants: "Grants",
  investments: "Investments",
  other: "Other",
};

export default function ReportsPage() {
  const financials = useAppStore((s) => s.seed.financials);
  const income = useAppStore((s) => s.seed.income);
  const expenses = useAppStore((s) => s.seed.expenses);

  const sorted = useMemo(
    () => [...financials].sort((a, b) => (a.year - b.year) * 12 + (a.month - b.month)),
    [financials],
  );
  const ytd = sorted.reduce(
    (a, f) => {
      a.revenue += f.totalRevenue;
      a.expenses += f.totalExpenses;
      a.profit += f.netProfit;
      return a;
    },
    { revenue: 0, expenses: 0, profit: 0 },
  );

  const expenseByCategory = useMemo(() => {
    const m = new Map<string, number>();
    expenses.forEach((e) => m.set(e.category, (m.get(e.category) ?? 0) + e.amount));
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  const incomeByCategory = useMemo(() => {
    const m = new Map<string, number>();
    income.forEach((e) => m.set(e.category, (m.get(e.category) ?? 0) + e.amount));
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [income]);

  const totalCurrentExpenses = expenseByCategory.reduce((a, [, v]) => a + v, 0) || 1;
  const totalCurrentIncome = incomeByCategory.reduce((a, [, v]) => a + v, 0) || 1;

  const madeMoney = ytd.profit > 0;

  return (
    <div className="space-y-5">
      {/* The big answer */}
      <GlassCard variant="strong" className="p-8 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-10 -right-10 h-72 w-72 rounded-full blur-[100px] opacity-60"
          style={{ background: madeMoney ? "#8DE9C2" : "#FFB4B4" }}
        />
        <div className="relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-[0.7rem] font-semibold tracking-widest uppercase">
            <Sparkles className="h-3 w-3" /> Trailing 12 months
          </div>
          <h1 className="mt-3 text-3xl sm:text-5xl font-semibold tracking-tight leading-tight max-w-3xl">
            {madeMoney ? (
              <>
                Yes — you made{" "}
                <span className="text-primary tabular-nums">{fmtZAR(ytd.profit)}</span>.
              </>
            ) : (
              <>
                Not yet — you lost{" "}
                <span className="text-destructive tabular-nums">{fmtZAR(Math.abs(ytd.profit))}</span>.
              </>
            )}
          </h1>
          <p className="mt-3 text-base text-muted-foreground max-w-2xl">
            Across the last 12 months, {fmtZAR(ytd.revenue)} came in and {fmtZAR(ytd.expenses)} went out.
            {madeMoney
              ? " That's money that can pay you, hire help, or reinvest."
              : " Worth reviewing your top expense categories below."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" size="sm">
              <Download className="h-3.5 w-3.5" /> Export PDF
            </Button>
            <Button variant="ghost" size="sm">Share with accountant</Button>
          </div>
        </div>
      </GlassCard>

      {/* KPI tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Kpi label="Money in (12 months)" value={fmtZAR(ytd.revenue)} icon={<ArrowUpRight className="h-4 w-4 text-primary" />} />
        <Kpi label="Money out (12 months)" value={fmtZAR(ytd.expenses)} icon={<ArrowDownRight className="h-4 w-4 text-chart-3" />} />
        <Kpi label="Profit" value={fmtZAR(ytd.profit)} tone={madeMoney ? "primary" : "danger"} />
      </div>

      {/* Chart */}
      <GlassCard>
        <div className="flex items-start justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold">Monthly profit trend</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Revenue vs expenses over the last 12 months. Line shows profit.
            </p>
          </div>
        </div>
        <ProfitTrendChart data={sorted} mode="combo" />
      </GlassCard>

      {/* Category breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <GlassCard>
          <h3 className="text-sm font-semibold">Where money comes from</h3>
          <p className="text-xs text-muted-foreground mt-0.5 mb-4">
            Income by category, current month.
          </p>
          <ul className="space-y-3">
            {incomeByCategory.length === 0 && (
              <li className="text-sm text-muted-foreground">No income yet this month.</li>
            )}
            {incomeByCategory.map(([cat, amt]) => {
              const pct = Math.round((amt / totalCurrentIncome) * 100);
              return (
                <li key={cat}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{INCOME_LABELS[cat] ?? cat}</span>
                    <span className="tabular-nums">
                      {fmtZARCompact(amt)}{" "}
                      <span className="text-muted-foreground">· {pct}%</span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/50 overflow-hidden">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </GlassCard>

        <GlassCard>
          <h3 className="text-sm font-semibold">Where money goes</h3>
          <p className="text-xs text-muted-foreground mt-0.5 mb-4">
            Expenses by category, current month.
          </p>
          <ul className="space-y-3">
            {expenseByCategory.length === 0 && (
              <li className="text-sm text-muted-foreground">No expenses yet.</li>
            )}
            {expenseByCategory.map(([cat, amt]) => {
              const pct = Math.round((amt / totalCurrentExpenses) * 100);
              return (
                <li key={cat}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{EXPENSE_LABELS[cat] ?? cat}</span>
                    <span className="tabular-nums">
                      {fmtZARCompact(amt)}{" "}
                      <span className="text-muted-foreground">· {pct}%</span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/50 overflow-hidden">
                    <div
                      className="h-full bg-chart-3"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </GlassCard>
      </div>

      <Separator className="my-2" />
      <p className="text-xs text-muted-foreground text-center max-w-2xl mx-auto">
        Numbers are based on data synced from this Pocket CFO account. SARS-ready
        formats and VAT breakdowns available under Tax.
      </p>
    </div>
  );
}

function Kpi({
  label,
  value,
  icon,
  tone = "neutral",
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  tone?: "primary" | "danger" | "neutral";
}) {
  return (
    <div
      className={cn(
        "rounded-[22px] p-4 backdrop-blur-xl border",
        tone === "primary" && "bg-primary/10 border-primary/20",
        tone === "danger" && "bg-destructive/10 border-destructive/20",
        tone === "neutral" && "bg-white/55 border-white/50",
      )}
    >
      <div className="flex items-center justify-between">
        <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
          {label}
        </div>
        {icon}
      </div>
      <div
        className={cn(
          "mt-1 text-2xl font-semibold tabular-nums",
          tone === "primary" && "text-primary",
          tone === "danger" && "text-destructive",
        )}
      >
        {value}
      </div>
    </div>
  );
}
