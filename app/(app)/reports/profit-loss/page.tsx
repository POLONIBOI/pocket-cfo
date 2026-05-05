"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";

import { GlassCard } from "@/components/glass/GlassCard";
import { PeriodSelector } from "@/components/reports/PeriodSelector";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import { isInPeriod, makePeriod, type Period } from "@/lib/reports/period";
import type { ExpenseCategory, IncomeCategory } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const INCOME_LABELS: Record<IncomeCategory, string> = {
  sales: "Sales",
  services: "Services",
  grants: "Grants",
  investments: "Investments",
  other: "Other income",
};

const EXPENSE_LABELS: Record<ExpenseCategory, string> = {
  materials: "Materials",
  labor: "Labour",
  rent: "Rent",
  utilities: "Utilities",
  marketing: "Marketing",
  transport: "Transport",
  equipment: "Equipment",
  professional_fees: "Professional fees",
  stock: "Stock",
  other: "Other expenses",
};

export default function ProfitLossPage() {
  const seed = useAppStore((s) => s.seed);
  const [period, setPeriod] = useState<Period>(() => makePeriod("this_month"));

  const data = useMemo(() => {
    const incomeInPeriod = seed.income.filter((i) => isInPeriod(i.date, period));
    const expensesInPeriod = seed.expenses.filter((e) =>
      isInPeriod(e.date, period),
    );

    const incomeByCat = new Map<IncomeCategory, number>();
    for (const i of incomeInPeriod) {
      incomeByCat.set(
        i.category,
        (incomeByCat.get(i.category) ?? 0) + (i.amountExclVat ?? i.amount),
      );
    }
    const expenseByCat = new Map<ExpenseCategory, number>();
    for (const e of expensesInPeriod) {
      expenseByCat.set(
        e.category,
        (expenseByCat.get(e.category) ?? 0) + (e.amountExclVat ?? e.amount),
      );
    }

    const revenue = Array.from(incomeByCat.values()).reduce((a, v) => a + v, 0);
    const expensesTotal = Array.from(expenseByCat.values()).reduce(
      (a, v) => a + v,
      0,
    );
    const netProfit = revenue - expensesTotal;
    const margin = revenue > 0 ? (netProfit / revenue) * 100 : 0;

    return {
      incomeRows: Array.from(incomeByCat.entries()).sort((a, b) => b[1] - a[1]),
      expenseRows: Array.from(expenseByCat.entries()).sort(
        (a, b) => b[1] - a[1],
      ),
      revenue,
      expensesTotal,
      netProfit,
      margin,
      incomeCount: incomeInPeriod.length,
      expenseCount: expensesInPeriod.length,
    };
  }, [seed, period]);

  const madeMoney = data.netProfit >= 0;
  const biggestExpense = data.expenseRows[0];

  return (
    <div className="space-y-5 pt-2">
      {/* Top bar */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">
            Did you make money in {period.label}?
          </h2>
          <p className="text-sm text-muted-foreground max-w-xl">
            Money in, money out, what&apos;s left. Income excludes VAT;
            expenses are net of VAT (claimed input VAT lives on the VAT summary).
          </p>
        </div>
        <PeriodSelector period={period} onChange={setPeriod} />
      </div>

      {/* Hero */}
      <GlassCard variant="strong" className="p-7 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-10 -right-10 h-72 w-72 rounded-full blur-[100px] opacity-50"
          style={{ background: madeMoney ? "#8DE9C2" : "#FFB4B4" }}
        />
        <div className="relative">
          <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
            Net {madeMoney ? "profit" : "loss"} · {period.label}
          </div>
          <div
            className={cn(
              "mt-1 text-5xl font-semibold tracking-tight tabular-nums",
              madeMoney ? "text-primary" : "text-destructive",
            )}
          >
            {madeMoney ? "+" : "−"}
            {fmtZAR(Math.abs(data.netProfit))}
          </div>
          <p className="mt-2 text-sm text-muted-foreground max-w-xl">
            {madeMoney ? (
              <>
                {fmtZAR(data.revenue)} came in, {fmtZAR(data.expensesTotal)}{" "}
                went out — that&apos;s a{" "}
                <span className="text-foreground font-semibold">
                  {data.margin.toFixed(1)}% net margin
                </span>
                .
              </>
            ) : (
              <>
                Expenses ({fmtZAR(data.expensesTotal)}) outpaced income (
                {fmtZAR(data.revenue)}) — review the biggest categories below.
              </>
            )}
          </p>
        </div>
      </GlassCard>

      {/* P&L statement */}
      <GlassCard className="p-0 overflow-hidden">
        <div className="px-5 py-3 border-b border-white/40 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Statement · single-step</h3>
          <span className="text-[0.7rem] text-muted-foreground tabular-nums">
            {data.incomeCount + data.expenseCount} entries
          </span>
        </div>

        <PLSection
          label="Revenue"
          rows={data.incomeRows.map(([cat, amt]) => ({
            label: INCOME_LABELS[cat],
            amount: amt,
            pctOfTotal: data.revenue > 0 ? (amt / data.revenue) * 100 : 0,
          }))}
          total={data.revenue}
          tone="success"
        />

        <div className="border-t border-white/40">
          <PLSection
            label="Expenses"
            rows={data.expenseRows.map(([cat, amt]) => ({
              label: EXPENSE_LABELS[cat],
              amount: amt,
              pctOfTotal:
                data.expensesTotal > 0 ? (amt / data.expensesTotal) * 100 : 0,
            }))}
            total={data.expensesTotal}
            tone="danger"
            negate
          />
        </div>

        <div className="border-t-2 border-foreground/20 px-5 py-4 flex items-center justify-between bg-white/30">
          <span className="text-sm font-semibold">
            Net {madeMoney ? "profit" : "loss"}
          </span>
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "text-[0.7rem] uppercase tracking-widest font-semibold",
                madeMoney ? "text-primary" : "text-destructive",
              )}
            >
              {data.margin.toFixed(1)}% margin
            </span>
            <span
              className={cn(
                "text-xl font-semibold tabular-nums",
                madeMoney ? "text-primary" : "text-destructive",
              )}
            >
              {madeMoney ? "+" : "−"}
              {fmtZAR(Math.abs(data.netProfit))}
            </span>
          </div>
        </div>
      </GlassCard>

      {/* Insights */}
      <GlassCard className="space-y-2.5">
        <div className="flex items-center gap-2 text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
          <Sparkles className="h-3 w-3 text-primary" /> Snapshot
        </div>
        <ul className="space-y-1.5 text-sm">
          {data.incomeRows[0] && (
            <li className="flex items-start gap-2 text-foreground/85">
              <span className="mt-2 h-1 w-1 rounded-full bg-primary shrink-0" />
              <span>
                Top earner: <strong>{INCOME_LABELS[data.incomeRows[0][0]]}</strong>{" "}
                at {fmtZAR(data.incomeRows[0][1])} (
                {((data.incomeRows[0][1] / data.revenue) * 100).toFixed(0)}% of
                revenue)
              </span>
            </li>
          )}
          {biggestExpense && (
            <li className="flex items-start gap-2 text-foreground/85">
              <span className="mt-2 h-1 w-1 rounded-full bg-primary shrink-0" />
              <span>
                Biggest expense: <strong>{EXPENSE_LABELS[biggestExpense[0]]}</strong>{" "}
                at {fmtZAR(biggestExpense[1])} (
                {((biggestExpense[1] / data.expensesTotal) * 100).toFixed(0)}% of
                spend)
              </span>
            </li>
          )}
          <li className="flex items-start gap-2 text-foreground/85">
            <span className="mt-2 h-1 w-1 rounded-full bg-primary shrink-0" />
            <span>
              {madeMoney
                ? `You kept ${fmtZAR(data.netProfit)} for every ${fmtZAR(data.revenue)} of sales — ${data.margin.toFixed(1)}c on the rand.`
                : `You spent ${fmtZAR(Math.abs(data.netProfit))} more than you brought in — review the biggest expense bucket above.`}
            </span>
          </li>
        </ul>
      </GlassCard>

      {/* Cross-link */}
      <Link
        href="/reports/trial-balance"
        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
      >
        See the trial balance for the same period <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

function PLSection({
  label,
  rows,
  total,
  tone,
  negate,
}: {
  label: string;
  rows: Array<{ label: string; amount: number; pctOfTotal: number }>;
  total: number;
  tone: "success" | "danger";
  negate?: boolean;
}) {
  return (
    <div className="px-5 py-3.5">
      <div className="flex items-center justify-between mb-2">
        <span
          className={cn(
            "text-[0.62rem] uppercase tracking-widest font-semibold",
            tone === "success" ? "text-emerald-700" : "text-destructive",
          )}
        >
          {label}
        </span>
        <span className="text-sm font-semibold tabular-nums">
          {negate ? "−" : ""}
          {fmtZAR(total)}
        </span>
      </div>
      {rows.length === 0 ? (
        <p className="text-xs text-muted-foreground py-1">
          Nothing recorded for this period.
        </p>
      ) : (
        <ul className="space-y-1">
          {rows.map((row) => (
            <li
              key={row.label}
              className="flex items-center gap-3 px-2 py-1 rounded-xl hover:bg-white/40 transition-colors"
            >
              <span className="flex-1 min-w-0 text-sm truncate">{row.label}</span>
              <div className="w-24 h-1 rounded-full bg-foreground/10 overflow-hidden shrink-0">
                <div
                  className={cn(
                    "h-full rounded-full",
                    tone === "success" ? "bg-emerald-500" : "bg-destructive",
                  )}
                  style={{ width: `${Math.min(100, row.pctOfTotal)}%` }}
                />
              </div>
              <span className="text-sm tabular-nums shrink-0 w-24 text-right">
                {negate ? "−" : ""}
                {fmtZAR(row.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
