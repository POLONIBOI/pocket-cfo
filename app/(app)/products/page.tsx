"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Clock, Package, Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Input } from "@/components/ui/input";
import { MarginChip } from "@/components/pricing/MarginChip";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import {
  getEffectiveProductCost,
  calculateGrossProfit,
  calculateGrossProfitPercent,
  calculateProductionTime,
  formatProductionTime,
} from "@/lib/calculations";
import { cn } from "@/lib/utils";
import { PROGRAM_COLOR_MAP } from "@/lib/product-colors";

export default function ProductsListPage() {
  const products = useAppStore((s) => s.seed.products);
  const [query, setQuery] = useState("");

  const enriched = useMemo(
    () =>
      products.map((p) => {
        const cost = getEffectiveProductCost(p);
        const gp = calculateGrossProfit(p.retailPrice, cost);
        const gpPct = calculateGrossProfitPercent(p.retailPrice, cost);
        const time = calculateProductionTime(p.labourTasks);
        return { ...p, cost, gp, gpPct, time };
      }),
    [products],
  );

  const filtered = enriched.filter((p) =>
    query ? p.name.toLowerCase().includes(query.toLowerCase()) : true,
  );

  const avgMargin =
    enriched.length === 0
      ? 0
      : enriched.reduce((a, p) => a + p.gpPct, 0) / enriched.length;

  return (
    <div className="space-y-5 pt-2">
      <GlassCard className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9 h-10 bg-white/60 backdrop-blur-xl rounded-2xl border-white/50"
          />
        </div>
        <div className="text-sm text-muted-foreground">
          {products.length} products · average margin{" "}
          <span className="font-semibold text-foreground tabular-nums">
            {avgMargin.toFixed(1)}%
          </span>
        </div>
        <Button asChild size="lg">
          <Link href="/products/new">
            <Plus className="h-4 w-4" /> New product
          </Link>
        </Button>
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((p) => {
          const color = PROGRAM_COLOR_MAP[p.imageColor];
          return (
            <Link key={p.id} href={`/products/${p.id}`}>
              <GlassCard interactive className="h-full">
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      "h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 text-white font-semibold text-sm",
                      color.bg,
                    )}
                  >
                    {p.name.split(" ")[0].slice(0, 3).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold truncate">{p.name}</h3>
                    <p className="text-xs text-muted-foreground truncate">
                      {p.category} · {p.sku}
                    </p>
                  </div>
                  <MarginChip gpPercent={p.gpPct} />
                </div>

                {p.description && (
                  <p className="mt-3 text-xs text-muted-foreground line-clamp-2">
                    {p.description}
                  </p>
                )}

                <div className="mt-4 pt-4 border-t border-white/40 grid grid-cols-3 gap-2">
                  <div>
                    <div className="text-[0.65rem] uppercase tracking-widest text-muted-foreground font-medium">
                      True cost
                    </div>
                    <div className="mt-0.5 text-sm font-semibold tabular-nums">
                      {fmtZAR(p.cost)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[0.65rem] uppercase tracking-widest text-muted-foreground font-medium">
                      Retail
                    </div>
                    <div className="mt-0.5 text-sm font-semibold tabular-nums">
                      {fmtZAR(p.retailPrice)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[0.65rem] uppercase tracking-widest text-muted-foreground font-medium">
                      Profit / unit
                    </div>
                    <div className="mt-0.5 text-sm font-semibold tabular-nums text-primary">
                      {fmtZAR(p.gp)}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-[0.72rem] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {formatProductionTime(p.time)} to make
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Package className="h-3 w-3" /> {p.unitsSoldLast30Days} sold
                  </span>
                </div>
              </GlassCard>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
