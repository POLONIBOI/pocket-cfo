"use client";

import Link from "next/link";
import { format } from "date-fns";
import { AlertCircle, Clock } from "lucide-react";

import { GlassCard } from "@/components/glass/GlassCard";
import { fmtZAR } from "@/lib/money";
import type { Invoice } from "@/lib/data/types";
import { cn } from "@/lib/utils";

export function OutstandingInvoices({ invoices }: { invoices: Invoice[] }) {
  const outstanding = invoices.filter(
    (i) => i.status === "sent" || i.status === "viewed" || i.status === "overdue",
  );
  const overdue = outstanding.filter((i) => i.status === "overdue");
  const owed = outstanding.reduce((a, i) => a + i.amountDue, 0);
  const owedOverdue = overdue.reduce((a, i) => a + i.amountDue, 0);

  return (
    <GlassCard>
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-[0.95rem] font-semibold">Outstanding invoices</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Money you're waiting to collect.
          </p>
        </div>
        <Link href="/invoices" className="text-xs font-medium text-primary hover:underline">
          View all
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="rounded-2xl bg-white/55 border border-white/50 p-3">
          <div className="text-[0.68rem] uppercase tracking-widest text-muted-foreground font-medium">
            Total owed
          </div>
          <div className="mt-1 text-xl font-semibold tabular-nums">{fmtZAR(owed)}</div>
          <div className="text-[0.7rem] text-muted-foreground">{outstanding.length} invoice{outstanding.length === 1 ? "" : "s"}</div>
        </div>
        <div className={cn(
          "rounded-2xl border p-3",
          owedOverdue > 0
            ? "bg-destructive/10 border-destructive/25"
            : "bg-white/55 border-white/50",
        )}>
          <div className={cn(
            "text-[0.68rem] uppercase tracking-widest font-medium",
            owedOverdue > 0 ? "text-destructive" : "text-muted-foreground",
          )}>
            Overdue
          </div>
          <div className={cn(
            "mt-1 text-xl font-semibold tabular-nums",
            owedOverdue > 0 ? "text-destructive" : "text-foreground",
          )}>
            {fmtZAR(owedOverdue)}
          </div>
          <div className={cn(
            "text-[0.7rem]",
            owedOverdue > 0 ? "text-destructive/80" : "text-muted-foreground",
          )}>
            {overdue.length} invoice{overdue.length === 1 ? "" : "s"}
          </div>
        </div>
      </div>

      <ul className="space-y-1">
        {outstanding.length === 0 && (
          <li className="text-sm text-muted-foreground text-center py-4">
            Nothing outstanding — you're all paid up.
          </li>
        )}
        {outstanding.slice(0, 3).map((inv) => (
          <li
            key={inv.id}
            className="flex items-center gap-3 py-2.5 px-2 rounded-2xl hover:bg-white/50 transition-colors"
          >
            <div
              className={cn(
                "h-9 w-9 rounded-2xl flex items-center justify-center shrink-0",
                inv.status === "overdue"
                  ? "bg-destructive/15 text-destructive"
                  : "bg-white/70 text-muted-foreground",
              )}
            >
              {inv.status === "overdue" ? (
                <AlertCircle className="h-4 w-4" />
              ) : (
                <Clock className="h-4 w-4" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <Link
                href={`/invoices/${inv.id}`}
                className="text-sm font-medium truncate block hover:underline"
              >
                {inv.customerName}
              </Link>
              <div className="text-[0.7rem] text-muted-foreground truncate">
                {inv.invoiceNumber} · due {format(new Date(inv.dueDate), "d MMM")}
              </div>
            </div>
            <div className="text-sm font-semibold tabular-nums whitespace-nowrap">
              {fmtZAR(inv.total)}
            </div>
          </li>
        ))}
      </ul>
    </GlassCard>
  );
}
