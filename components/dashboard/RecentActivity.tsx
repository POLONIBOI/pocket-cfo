"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, FileText, Receipt } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

import { GlassCard } from "@/components/glass/GlassCard";
import { cn } from "@/lib/utils";
import { fmtZAR } from "@/lib/money";
import type { ExpenseEntry, IncomeEntry } from "@/lib/data/types";

type ActivityRow =
  | { kind: "income"; entry: IncomeEntry }
  | { kind: "expense"; entry: ExpenseEntry };

type RecentActivityProps = {
  income: IncomeEntry[];
  expenses: ExpenseEntry[];
  limit?: number;
};

export function RecentActivity({ income, expenses, limit = 7 }: RecentActivityProps) {
  const rows: ActivityRow[] = [
    ...income.map((e) => ({ kind: "income" as const, entry: e })),
    ...expenses.map((e) => ({ kind: "expense" as const, entry: e })),
  ]
    .sort((a, b) => (b.entry.date > a.entry.date ? 1 : -1))
    .slice(0, limit);

  return (
    <GlassCard>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-[0.95rem] font-semibold">Recent activity</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Money in and out, newest first.
          </p>
        </div>
        <Link
          href="/income"
          className="text-xs font-medium text-primary hover:underline"
        >
          View all
        </Link>
      </div>

      <ul className="space-y-1">
        {rows.length === 0 && (
          <li className="text-sm text-muted-foreground py-6 text-center">
            No transactions yet.
          </li>
        )}
        {rows.map((r) => {
          const e = r.entry;
          const date = new Date(e.date);
          const isInv = "invoiceNumber" in e && e.invoiceNumber;
          return (
            <li
              key={e.id}
              className="flex items-center gap-3 py-2.5 px-2 rounded-2xl hover:bg-white/50 transition-colors"
            >
              <div
                className={cn(
                  "h-10 w-10 rounded-2xl flex items-center justify-center shrink-0",
                  r.kind === "income"
                    ? "bg-primary/15 text-primary"
                    : "bg-chart-3/15 text-chart-3",
                )}
              >
                {r.kind === "income" ? (
                  isInv ? (
                    <FileText className="h-4 w-4" />
                  ) : (
                    <ArrowDownLeft className="h-4 w-4" />
                  )
                ) : (
                  <Receipt className="h-4 w-4" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">
                  {r.kind === "income"
                    ? e.description ?? "Income"
                    : `${("vendorName" in e && e.vendorName) || ""} · ${e.description ?? ""}`}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {formatDistanceToNow(date, { addSuffix: true })} ·{" "}
                  <span className="capitalize">{e.category.replace("_", " ")}</span>
                  {r.kind === "income" && "customerName" in e && e.customerName
                    ? ` · ${e.customerName}`
                    : ""}
                </div>
              </div>
              <div
                className={cn(
                  "text-sm font-semibold tabular-nums whitespace-nowrap",
                  r.kind === "income" ? "text-primary" : "text-foreground",
                )}
              >
                {r.kind === "income" ? "+" : "−"}
                {fmtZAR(e.amount)}
                {r.kind === "income" ? (
                  <ArrowUpRight className="inline-block h-3 w-3 ml-1 opacity-60" />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </GlassCard>
  );
}
