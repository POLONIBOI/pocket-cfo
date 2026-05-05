"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import type { IncomeCategory } from "@/lib/data/types";

const CATEGORY_LABELS: Record<IncomeCategory, string> = {
  sales: "Sales",
  services: "Services",
  grants: "Grants",
  investments: "Investments",
  other: "Other",
};

export default function IncomeListPage() {
  const income = useAppStore((s) => s.seed.income);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<IncomeCategory | "all">("all");

  const filtered = useMemo(
    () =>
      income
        .filter((e) => {
          if (category !== "all" && e.category !== category) return false;
          if (query) {
            const q = query.toLowerCase();
            if (
              !e.description?.toLowerCase().includes(q) &&
              !e.customerName?.toLowerCase().includes(q)
            )
              return false;
          }
          return true;
        })
        .sort((a, b) => b.date.localeCompare(a.date)),
    [income, query, category],
  );

  const total = filtered.reduce((a, e) => a + e.amount, 0);

  return (
    <div className="space-y-5 pt-2">
      <GlassCard className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search income…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9 h-10 bg-white/60 backdrop-blur-xl rounded-2xl border-white/50"
          />
        </div>
        <Select value={category} onValueChange={(v) => v && setCategory(v as IncomeCategory | "all")}>
          <SelectTrigger className="w-[160px] h-10 rounded-2xl bg-white/60 border-white/50">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {(Object.keys(CATEGORY_LABELS) as IncomeCategory[]).map((c) => (
              <SelectItem key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="text-sm text-muted-foreground">
          <span className="font-semibold text-primary tabular-nums">{fmtZAR(total)}</span>{" "}
          · {filtered.length} entries
        </div>
        <Button asChild size="lg">
          <Link href="/income/new">
            <Plus className="h-4 w-4" /> Log income
          </Link>
        </Button>
      </GlassCard>

      <GlassCard padded={false} className="overflow-hidden">
        <div className="divide-y divide-white/40">
          {filtered.length === 0 && (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No income matches your filters.
            </div>
          )}
          {filtered.map((e) => (
            <div
              key={e.id}
              className="px-5 py-3.5 flex items-center gap-4 hover:bg-white/50 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{e.description ?? "Income"}</div>
                <div className="text-xs text-muted-foreground truncate">
                  {format(new Date(e.date), "d MMM yyyy")} · {CATEGORY_LABELS[e.category]}
                  {e.customerName ? ` · ${e.customerName}` : ""}
                  {e.invoiceNumber ? ` · ${e.invoiceNumber}` : ""}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-semibold tabular-nums text-primary">
                  +{fmtZAR(e.amount)}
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
