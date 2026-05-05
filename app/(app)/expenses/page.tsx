"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Plus, Receipt, ScanLine, Search } from "lucide-react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScanModal } from "@/components/cfo/ScanModal";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import type { ExpenseCategory } from "@/lib/data/types";

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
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

export default function ExpensesListPage() {
  const expenses = useAppStore((s) => s.seed.expenses);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ExpenseCategory | "all">("all");
  const [scanOpen, setScanOpen] = useState(false);

  const filtered = useMemo(
    () =>
      expenses
        .filter((e) => {
          if (category !== "all" && e.category !== category) return false;
          if (query) {
            const q = query.toLowerCase();
            if (
              !e.vendorName.toLowerCase().includes(q) &&
              !e.description?.toLowerCase().includes(q)
            )
              return false;
          }
          return true;
        })
        .sort((a, b) => b.date.localeCompare(a.date)),
    [expenses, query, category],
  );

  const total = filtered.reduce((a, e) => a + e.amount, 0);
  const withReceipts = filtered.filter((e) => e.receiptUrl).length;

  return (
    <div className="space-y-5 pt-2">
      <GlassCard className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search vendors or notes…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9 h-10 bg-white/60 backdrop-blur-xl rounded-2xl border-white/50"
          />
        </div>
        <Select value={category} onValueChange={(v) => v && setCategory(v as ExpenseCategory | "all")}>
          <SelectTrigger className="w-[180px] h-10 rounded-2xl bg-white/60 border-white/50">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {(Object.keys(CATEGORY_LABELS) as ExpenseCategory[]).map((c) => (
              <SelectItem key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="text-sm text-muted-foreground">
          <span className="font-semibold tabular-nums">{fmtZAR(total)}</span> ·{" "}
          {filtered.length} entries · {withReceipts} with receipt
        </div>
        <Button variant="outline" size="lg" onClick={() => setScanOpen(true)}>
          <ScanLine className="h-4 w-4" /> Scan receipt
        </Button>
        <Button asChild size="lg">
          <Link href="/expenses/new">
            <Plus className="h-4 w-4" /> Log expense
          </Link>
        </Button>
      </GlassCard>

      <ScanModal open={scanOpen} onOpenChange={setScanOpen} />

      <GlassCard padded={false} className="overflow-hidden">
        <div className="divide-y divide-white/40">
          {filtered.length === 0 && (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No expenses match your filters.
            </div>
          )}
          {filtered.map((e) => (
            <div
              key={e.id}
              className="px-5 py-3.5 flex items-center gap-3 hover:bg-white/50 transition-colors"
            >
              {/* Receipt thumbnail — mock */}
              <div
                className={
                  "h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 " +
                  (e.receiptUrl
                    ? "bg-gradient-to-br from-amber-200 to-orange-300 text-white"
                    : "bg-white/70 text-muted-foreground")
                }
              >
                {e.receiptUrl ? (
                  <span className="text-[0.6rem] font-semibold uppercase">IMG</span>
                ) : (
                  <Receipt className="h-4 w-4" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">
                  {e.vendorName} · {e.description}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {format(new Date(e.date), "d MMM yyyy")} · {CATEGORY_LABELS[e.category]}
                  {e.hasValidTaxInvoice ? " · Tax invoice" : ""}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-semibold tabular-nums">
                  −{fmtZAR(e.amount)}
                </div>
                {e.vatAmount > 0 && (
                  <div className="text-[0.7rem] text-muted-foreground">
                    incl. {fmtZAR(e.vatAmount)} VAT
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
