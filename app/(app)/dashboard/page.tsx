"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  ArrowRight,
  Calculator,
  Package,
  ShoppingBag,
  Sliders,
  TriangleAlert,
} from "lucide-react";

import { GlassCard } from "@/components/glass/GlassCard";
import { BreakEvenCard } from "@/components/dashboard/BreakEvenCard";
import { VatAlertCard } from "@/components/dashboard/VatAlertCard";
import { MarginChip } from "@/components/pricing/MarginChip";
import { useAppStore, selectRollingTurnover } from "@/lib/store/useAppStore";
import { fmtZAR, fmtZARCompact } from "@/lib/money";
import {
  getEffectiveProductCost,
  calculateGrossProfitPercent,
  calculateProductionTime,
  calculateBreakEvenPoint,
  calculateWeightedGP,
  calculateAvailableHours,
  calculateRequiredHours,
  calculateCapacityUtilization,
  assessViability,
  aggregateLabourMonthlyCost,
  marginHealth,
} from "@/lib/calculations";
import { cn } from "@/lib/utils";
import { PROGRAM_COLOR_MAP } from "@/lib/product-colors";

export default function DashboardPage() {
  const state = useAppStore((s) => s);
  const products = state.seed.products;
  const fixedCosts = state.seed.fixedCosts;
  const prodSettings = state.seed.productionSettings;
  const sales = state.seed.sales;

  const analysis = useMemo(() => {
    const productSummaries = products.map((p) => {
      const cost = getEffectiveProductCost(p);
      return {
        id: p.id,
        name: p.name,
        costPrice: cost,
        retailPrice: p.retailPrice,
        grossProfitPercent: calculateGrossProfitPercent(p.retailPrice, cost),
        unitsSold: p.unitsSoldLast30Days,
      };
    });

    const totalFixedLines = fixedCosts
      .filter((f) => f.isActive)
      .reduce((a, f) => a + f.monthlyAmount, 0);
    const labourCost = aggregateLabourMonthlyCost(
      prodSettings.employees,
      prodSettings.ownerSalary,
    );
    const totalFixed = totalFixedLines + labourCost;
    const weightedGP = calculateWeightedGP(productSummaries);
    const breakEvenRands = calculateBreakEvenPoint(totalFixed, weightedGP);

    // Current-month sales (from sale log — dated last 30 days)
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    const currentSales = sales
      .filter((s) => new Date(s.date) >= cutoff)
      .reduce((a, s) => a + s.total, 0);

    const salesGap = Math.max(0, breakEvenRands - currentSales);
    const progressPercent =
      breakEvenRands > 0 ? Math.min(100, (currentSales / breakEvenRands) * 100) : 0;

    // Production capacity
    const available = calculateAvailableHours(prodSettings);
    const required = calculateRequiredHours(
      products.map((p) => ({
        productionTimeMinutes: calculateProductionTime(p.labourTasks),
        unitsNeeded: p.unitsSoldLast30Days,
      })),
    );
    const utilization = calculateCapacityUtilization(required, available);

    const viability = assessViability(currentSales, breakEvenRands, available, required);

    const totalRevenue = productSummaries.reduce(
      (a, p) => a + p.retailPrice * p.unitsSold,
      0,
    );
    const totalCogs = productSummaries.reduce(
      (a, p) => a + p.costPrice * p.unitsSold,
      0,
    );
    const grossProfit = totalRevenue - totalCogs;
    const netProfit = grossProfit - totalFixed;

    return {
      productSummaries,
      totalFixed,
      weightedGP,
      breakEvenRands,
      currentSales,
      salesGap,
      progressPercent,
      available,
      required,
      utilization,
      viability,
      totalRevenue,
      totalCogs,
      grossProfit,
      netProfit,
    };
  }, [products, fixedCosts, prodSettings, sales]);

  const turnover = selectRollingTurnover(state);
  const vatThreshold = state.seed.taxSettings.vatThreshold;

  // Products needing attention — top 3 with unviable or tight margin
  const atRiskProducts = useMemo(() => {
    return analysis.productSummaries
      .map((p) => ({ ...p, health: marginHealth(p.grossProfitPercent) }))
      .filter((p) => p.health !== "healthy")
      .sort((a, b) => a.grossProfitPercent - b.grossProfitPercent)
      .slice(0, 3);
  }, [analysis.productSummaries]);

  return (
    <div className="space-y-5 pt-2">
      <BreakEvenCard
        fixedCosts={analysis.totalFixed}
        weightedGP={analysis.weightedGP}
        breakEvenPoint={analysis.breakEvenRands}
        currentSales={analysis.currentSales}
        salesGap={analysis.salesGap}
        progressPercent={analysis.progressPercent}
      />

      {/* Quick jumps */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <QuickAction
          href="/products"
          icon={<Package className="h-4 w-4" />}
          label={`${products.length} products`}
          sub={`Weighted margin ${analysis.weightedGP.toFixed(1)}%`}
        />
        <QuickAction
          href="/calculator"
          icon={<Calculator className="h-4 w-4" />}
          label="Price a new item"
          sub="Cost in, price out — instant."
        />
        <QuickAction
          href="/scenarios"
          icon={<Sliders className="h-4 w-4" />}
          label="Run a what-if"
          sub="Raise prices, grow, hire."
        />
        <QuickAction
          href="/sales"
          icon={<ShoppingBag className="h-4 w-4" />}
          label="Log a sale"
          sub={`${sales.length} logged this month`}
        />
      </div>

      {/* Financial summary + Capacity */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <GlassCard className="lg:col-span-3">
          <h3 className="text-sm font-semibold">This month&apos;s numbers</h3>
          <p className="text-xs text-muted-foreground mt-0.5 mb-4">
            Based on the last 30 days of sales across {products.length} products.
          </p>
          <div className="grid grid-cols-4 gap-3">
            <Tile label="Revenue" value={fmtZAR(analysis.totalRevenue)} tone="neutral" />
            <Tile label="Cost of goods" value={`−${fmtZAR(analysis.totalCogs)}`} tone="neutral" />
            <Tile label="Gross profit" value={fmtZAR(analysis.grossProfit)} tone="primary" />
            <Tile
              label="After fixed costs"
              value={fmtZAR(analysis.netProfit)}
              tone={analysis.netProfit >= 0 ? "primary" : "danger"}
            />
          </div>
          <div className="mt-4 text-xs text-muted-foreground">
            {analysis.viability.recommendations[0] ??
              "Everything tracking healthy — keep it rolling."}
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-2">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold">Production capacity</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Hours you have vs hours you need.
              </p>
            </div>
            <span
              className={cn(
                "text-2xl font-semibold tabular-nums",
                analysis.utilization > 100 && "text-destructive",
                analysis.utilization > 80 && analysis.utilization <= 100 && "text-accent",
                analysis.utilization <= 80 && "text-primary",
              )}
            >
              {analysis.utilization.toFixed(0)}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/50 border border-white/60 overflow-hidden">
            <div
              className={cn(
                "h-full transition-all duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                analysis.utilization > 100
                  ? "bg-destructive"
                  : analysis.utilization > 80
                    ? "bg-accent"
                    : "bg-primary",
              )}
              style={{ width: `${Math.min(100, analysis.utilization)}%` }}
            />
          </div>
          <dl className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Available hours / month</dt>
              <dd className="font-semibold tabular-nums">{analysis.available}h</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Required hours / month</dt>
              <dd className="font-semibold tabular-nums">{analysis.required.toFixed(0)}h</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Headroom</dt>
              <dd className="font-semibold tabular-nums">
                {Math.max(0, analysis.available - analysis.required).toFixed(0)}h
              </dd>
            </div>
          </dl>
          <Link
            href="/production"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            Edit capacity <ArrowRight className="h-3 w-3" />
          </Link>
        </GlassCard>
      </div>

      {/* At-risk products + VAT */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <GlassCard className="lg:col-span-3">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold inline-flex items-center gap-2">
                {atRiskProducts.length > 0 && (
                  <TriangleAlert className="h-4 w-4 text-accent" />
                )}
                Products to watch
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {atRiskProducts.length > 0
                  ? `${atRiskProducts.length} item${atRiskProducts.length === 1 ? "" : "s"} have margin below 30% — pricing review overdue.`
                  : "All products at healthy margin."}
              </p>
            </div>
            <Link
              href="/products"
              className="text-xs font-medium text-primary hover:underline"
            >
              All products →
            </Link>
          </div>
          <ul className="space-y-2">
            {atRiskProducts.length === 0 &&
              analysis.productSummaries.slice(0, 3).map((p) => (
                <li
                  key={p.id}
                  className="flex items-center gap-3 px-2 py-2 rounded-2xl hover:bg-white/55 transition-colors"
                >
                  <div
                    className={cn(
                      "h-9 w-9 rounded-2xl flex items-center justify-center shrink-0 text-white font-semibold text-xs",
                      PROGRAM_COLOR_MAP[
                        products.find((x) => x.id === p.id)?.imageColor ?? "emerald"
                      ].bg,
                    )}
                  >
                    {p.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/products/${p.id}`}
                      className="block text-sm font-medium truncate hover:underline"
                    >
                      {p.name}
                    </Link>
                    <div className="text-xs text-muted-foreground">
                      Cost {fmtZARCompact(p.costPrice)} · Price {fmtZARCompact(p.retailPrice)}
                    </div>
                  </div>
                  <MarginChip gpPercent={p.grossProfitPercent} />
                </li>
              ))}
            {atRiskProducts.map((p) => (
              <li
                key={p.id}
                className="flex items-center gap-3 px-2 py-2 rounded-2xl hover:bg-white/55 transition-colors"
              >
                <div
                  className={cn(
                    "h-9 w-9 rounded-2xl flex items-center justify-center shrink-0 text-white font-semibold text-xs",
                    PROGRAM_COLOR_MAP[
                      products.find((x) => x.id === p.id)?.imageColor ?? "emerald"
                    ].bg,
                  )}
                >
                  {p.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/products/${p.id}`}
                    className="block text-sm font-medium truncate hover:underline"
                  >
                    {p.name}
                  </Link>
                  <div className="text-xs text-muted-foreground">
                    Cost {fmtZARCompact(p.costPrice)} · Price {fmtZARCompact(p.retailPrice)}
                  </div>
                </div>
                <MarginChip gpPercent={p.grossProfitPercent} />
              </li>
            ))}
          </ul>
        </GlassCard>

        <div className="lg:col-span-2">
          <VatAlertCard turnover={turnover} threshold={vatThreshold} />
        </div>
      </div>
    </div>
  );
}

function QuickAction({
  href,
  icon,
  label,
  sub,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  sub: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-[22px] p-4 bg-white/55 backdrop-blur-xl border border-white/50 hover:bg-white/75 hover:-translate-y-0.5 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] shadow-[0_1px_0_0_rgba(255,255,255,0.55)_inset]"
    >
      <div className="h-9 w-9 rounded-2xl flex items-center justify-center bg-primary/15 text-primary">
        {icon}
      </div>
      <div className="mt-3 text-sm font-semibold">{label}</div>
      <div className="text-[0.72rem] text-muted-foreground">{sub}</div>
    </Link>
  );
}

function Tile({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "primary" | "danger" | "neutral";
}) {
  return (
    <div
      className={cn(
        "rounded-2xl p-3 border",
        tone === "primary" && "bg-primary/10 border-primary/20",
        tone === "danger" && "bg-destructive/10 border-destructive/20",
        tone === "neutral" && "bg-white/55 border-white/50",
      )}
    >
      <div className="text-[0.68rem] uppercase tracking-widest text-muted-foreground font-medium">
        {label}
      </div>
      <div
        className={cn(
          "mt-1 text-lg font-semibold tabular-nums",
          tone === "primary" && "text-primary",
          tone === "danger" && "text-destructive",
        )}
      >
        {value}
      </div>
    </div>
  );
}
