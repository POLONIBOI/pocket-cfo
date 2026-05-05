"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { InvoiceStatusChip } from "@/components/invoices/InvoiceStatusChip";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import type { InvoiceStatus } from "@/lib/data/types";
import { cn } from "@/lib/utils";

export default function InvoicesListPage() {
  const invoices = useAppStore((s) => s.seed.invoices);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | "all">("all");

  const filtered = useMemo(() => {
    return invoices
      .filter((i) => {
        if (statusFilter !== "all" && i.status !== statusFilter) return false;
        if (query) {
          const q = query.toLowerCase();
          if (
            !i.customerName.toLowerCase().includes(q) &&
            !i.invoiceNumber.toLowerCase().includes(q)
          )
            return false;
        }
        return true;
      })
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate));
  }, [invoices, statusFilter, query]);

  const totals = useMemo(() => {
    const paid = invoices.filter((i) => i.status === "paid").reduce((a, i) => a + i.total, 0);
    const outstanding = invoices
      .filter((i) => ["sent", "viewed", "overdue"].includes(i.status))
      .reduce((a, i) => a + i.amountDue, 0);
    const overdue = invoices
      .filter((i) => i.status === "overdue")
      .reduce((a, i) => a + i.amountDue, 0);
    return { paid, outstanding, overdue };
  }, [invoices]);

  return (
    <div className="space-y-5 pt-2">
      {/* Summary row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <SummaryTile label="Paid this year" value={fmtZAR(totals.paid)} tone="primary" />
        <SummaryTile label="Outstanding" value={fmtZAR(totals.outstanding)} tone="neutral" />
        <SummaryTile
          label="Overdue"
          value={fmtZAR(totals.overdue)}
          tone={totals.overdue > 0 ? "danger" : "neutral"}
        />
      </div>

      {/* Filter bar */}
      <GlassCard className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search customer or invoice number…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9 h-10 bg-white/60 backdrop-blur-xl rounded-2xl border-white/50"
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(v) => v && setStatusFilter(v as InvoiceStatus | "all")}
        >
          <SelectTrigger className="w-[160px] h-10 rounded-2xl bg-white/60 border-white/50">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any status</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="sent">Sent</SelectItem>
            <SelectItem value="viewed">Viewed</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
          </SelectContent>
        </Select>
        <Button asChild size="lg">
          <Link href="/invoices/new">
            <Plus className="h-4 w-4" /> New invoice
          </Link>
        </Button>
      </GlassCard>

      {/* List */}
      <GlassCard padded={false} className="overflow-hidden">
        <div className="divide-y divide-white/40">
          {filtered.length === 0 && (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No invoices match your filters.
            </div>
          )}
          {filtered.map((inv) => (
            <Link
              key={inv.id}
              href={`/invoices/${inv.id}`}
              className="block px-5 py-4 hover:bg-white/50 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm tabular-nums">
                      {inv.invoiceNumber}
                    </span>
                    <InvoiceStatusChip status={inv.status} />
                  </div>
                  <div className="mt-0.5 text-sm text-muted-foreground truncate">
                    {inv.customerName}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-semibold tabular-nums">
                    {fmtZAR(inv.total)}
                  </div>
                  <div className="text-[0.7rem] text-muted-foreground">
                    {inv.status === "paid"
                      ? `Paid ${inv.paidAt ? format(new Date(inv.paidAt), "d MMM") : ""}`
                      : `Due ${format(new Date(inv.dueDate), "d MMM yyyy")}`}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}

function SummaryTile({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string;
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
      <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
        {label}
      </div>
      <div
        className={cn(
          "mt-1 text-xl font-semibold tabular-nums",
          tone === "primary" && "text-primary",
          tone === "danger" && "text-destructive",
        )}
      >
        {value}
      </div>
    </div>
  );
}
