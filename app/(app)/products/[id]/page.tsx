"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo } from "react";
import {
  ArrowLeft,
  Clock,
  PencilLine,
  Sliders,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Separator } from "@/components/ui/separator";
import { MarginChip } from "@/components/pricing/MarginChip";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import {
  calculateCostBreakdown,
  calculateGrossProfit,
  calculateGrossProfitPercent,
  calculateMarkupPercent,
  calculateProductionTime,
  formatProductionTime,
  getEffectiveProductCost,
  hasManualCostOverride,
  marginHealth,
  markupToFactor,
  suggestPrice,
} from "@/lib/calculations";
import { cn } from "@/lib/utils";
import { PROGRAM_COLOR_MAP } from "@/lib/product-colors";

export default function ProductDetailPage() {
  const params = useParams();
  const id = String(params.id);
  const product = useAppStore((s) => s.seed.products.find((p) => p.id === id));

  const analysis = useMemo(() => {
    if (!product) return null;
    const breakdown = calculateCostBreakdown(
      product.materials,
      product.labourTasks,
      product.packaging,
      product.otherCosts,
    );
    const overridden = hasManualCostOverride(product);
    const cost = getEffectiveProductCost(product);
    const gp = calculateGrossProfit(product.retailPrice, cost);
    const gpPct = calculateGrossProfitPercent(product.retailPrice, cost);
    const markup = calculateMarkupPercent(product.retailPrice, cost);
    const factor = markupToFactor(markup);
    const time = calculateProductionTime(product.labourTasks);
    const suggested = suggestPrice(cost);
    const health = marginHealth(gpPct);
    return {
      breakdown,
      cost,
      gp,
      gpPct,
      markup,
      factor,
      time,
      suggested,
      health,
      overridden,
    };
  }, [product]);

  if (!product || !analysis) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-lg font-semibold">Product not found</h2>
        <Button variant="link" asChild className="mt-2">
          <Link href="/products">Back to products</Link>
        </Button>
      </div>
    );
  }

  const color = PROGRAM_COLOR_MAP[product.imageColor];

  return (
    <div className="space-y-5 pt-2">
      <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
        <Link href="/products">
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to products
        </Link>
      </Button>

      {/* Header */}
      <GlassCard variant="strong" className="p-6">
        <div className="flex flex-wrap items-start gap-5">
          <div
            className={cn(
              "h-16 w-16 rounded-2xl flex items-center justify-center shrink-0 text-white font-semibold text-lg",
              color.bg,
            )}
          >
            {product.name.split(" ")[0].slice(0, 3).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-2xl font-semibold tracking-tight">{product.name}</h2>
              <MarginChip gpPercent={analysis.gpPct} size="md" />
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              {product.category} · {product.sku} · {product.unitsSoldLast30Days} sold in the last 30 days
            </p>
            {product.description && (
              <p className="mt-2 text-sm max-w-2xl">{product.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <PencilLine className="h-3.5 w-3.5" /> Edit
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/scenarios">
                <Sliders className="h-3.5 w-3.5" /> Try a scenario
              </Link>
            </Button>
          </div>
        </div>
      </GlassCard>

      {/* Cost breakdown + pricing card */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <GlassCard className="lg:col-span-3">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold">What it really costs</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Materials + labour (time × hourly rate) + packaging + other.
              </p>
            </div>
            <div className="text-right">
              <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium flex items-center justify-end gap-2">
                True cost per unit
                {analysis.overridden && (
                  <span className="rounded-full bg-accent/15 text-accent px-2 py-0.5 text-[0.62rem] font-semibold tracking-wide">
                    Overridden
                  </span>
                )}
              </div>
              <div className="text-2xl font-semibold tabular-nums">
                {fmtZAR(analysis.cost)}
              </div>
              {analysis.overridden && (
                <div className="text-[0.7rem] text-muted-foreground mt-0.5">
                  Computed breakdown: {fmtZAR(analysis.breakdown.total)}
                </div>
              )}
            </div>
          </div>

          {/* Cost bar */}
          <div className="flex h-3 rounded-full overflow-hidden border border-white/60 bg-white/50">
            <div
              className="bg-primary"
              style={{ width: `${analysis.breakdown.percentages.materials}%` }}
              title={`Materials ${analysis.breakdown.percentages.materials}%`}
            />
            <div
              className="bg-accent"
              style={{ width: `${analysis.breakdown.percentages.labour}%` }}
              title={`Labour ${analysis.breakdown.percentages.labour}%`}
            />
            <div
              className="bg-chart-4"
              style={{ width: `${analysis.breakdown.percentages.packaging}%` }}
              title={`Packaging ${analysis.breakdown.percentages.packaging}%`}
            />
            <div
              className="bg-chart-2"
              style={{ width: `${analysis.breakdown.percentages.other}%` }}
              title={`Other ${analysis.breakdown.percentages.other}%`}
            />
          </div>
          <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <BarLegend
              color="bg-primary"
              label="Materials"
              amount={analysis.breakdown.materials}
              pct={analysis.breakdown.percentages.materials}
            />
            <BarLegend
              color="bg-accent"
              label="Labour"
              amount={analysis.breakdown.labour}
              pct={analysis.breakdown.percentages.labour}
            />
            <BarLegend
              color="bg-chart-4"
              label="Packaging"
              amount={analysis.breakdown.packaging}
              pct={analysis.breakdown.percentages.packaging}
            />
            <BarLegend
              color="bg-chart-2"
              label="Other"
              amount={analysis.breakdown.other}
              pct={analysis.breakdown.percentages.other}
            />
          </div>

          <Separator className="my-5" />

          {/* Line-item lists */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <LineList title="Materials" items={product.materials.map((m) => ({
              label: m.name,
              meta: `${m.quantity} ${m.unit} @ ${fmtZAR(m.unitPrice)}`,
              value: m.quantity * m.unitPrice,
            }))} />
            <LineList
              title="Labour tasks"
              items={product.labourTasks.map((l) => ({
                label: l.name,
                meta: `${l.timeMinutes}min @ R${l.hourlyRate}/h`,
                value: (l.timeMinutes / 60) * l.hourlyRate,
              }))}
              footer={
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  Total time: {formatProductionTime(analysis.time)}
                </span>
              }
            />
            <LineList title="Packaging" items={product.packaging.map((p) => ({
              label: p.name,
              meta: `${p.quantity} ${p.unit} @ ${fmtZAR(p.unitPrice)}`,
              value: p.quantity * p.unitPrice,
            }))} />
            <LineList
              title="Other variable costs"
              items={product.otherCosts.map((o) => ({
                label: o.name,
                meta: "Per-unit lump sum",
                value: o.amount,
              }))}
            />
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-2">
          <h3 className="text-sm font-semibold">Pricing</h3>
          <p className="text-xs text-muted-foreground mt-0.5 mb-4">
            Your current price, plus suggestions at common margin bands.
          </p>

          {/* Current */}
          <div
            className={cn(
              "rounded-2xl p-4 border",
              analysis.health === "healthy" && "bg-primary/10 border-primary/20",
              analysis.health === "tight" && "bg-accent/15 border-accent/25",
              analysis.health === "unviable" && "bg-destructive/10 border-destructive/20",
            )}
          >
            <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
              Your price
            </div>
            <div className="mt-1 text-3xl font-semibold tabular-nums">
              {fmtZAR(product.retailPrice)}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
              <div>
                <div className="text-muted-foreground">Profit / unit</div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-primary">
                  {fmtZAR(analysis.gp)}
                </div>
              </div>
              <div>
                <div className="text-muted-foreground">Markup</div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums">
                  {analysis.markup.toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="text-muted-foreground">Factor</div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums">
                  ×{analysis.factor.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          <Separator className="my-4" />

          {/* Suggested ladders */}
          <div className="space-y-2">
            <SuggestedRow label="Minimum" sub="15% margin" price={analysis.suggested.minimum} tone="danger" />
            <SuggestedRow label="Recommended" sub="30% margin" price={analysis.suggested.recommended} tone="accent" />
            <SuggestedRow label="Premium" sub="50% margin" price={analysis.suggested.premium} tone="primary" />
          </div>

          <div className="mt-4 text-[0.72rem] text-muted-foreground leading-relaxed">
            <strong className="text-foreground">Rule of thumb:</strong> SA makers need 30%+ to
            absorb hidden costs, mark-downs, and the time between making and getting paid.
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

function BarLegend({
  color,
  label,
  amount,
  pct,
}: {
  color: string;
  label: string;
  amount: number;
  pct: number;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn("h-2 w-2 rounded-full", color)} />
      <div>
        <div className="text-[0.68rem] uppercase tracking-widest text-muted-foreground font-medium">
          {label}
        </div>
        <div className="text-sm font-semibold tabular-nums">
          {fmtZAR(amount)}{" "}
          <span className="text-[0.7rem] text-muted-foreground font-normal">{pct}%</span>
        </div>
      </div>
    </div>
  );
}

function LineList({
  title,
  items,
  footer,
}: {
  title: string;
  items: Array<{ label: string; meta: string; value: number }>;
  footer?: React.ReactNode;
}) {
  return (
    <div>
      <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium mb-2">
        {title}
      </div>
      <ul className="space-y-1.5">
        {items.length === 0 && (
          <li className="text-xs text-muted-foreground">None recorded.</li>
        )}
        {items.map((it, i) => (
          <li key={i} className="rounded-xl bg-white/55 border border-white/50 px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{it.label}</div>
                <div className="text-[0.7rem] text-muted-foreground truncate">{it.meta}</div>
              </div>
              <div className="text-sm font-semibold tabular-nums shrink-0">
                {fmtZAR(it.value)}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {footer && <div className="mt-2">{footer}</div>}
    </div>
  );
}

function SuggestedRow({
  label,
  sub,
  price,
  tone,
}: {
  label: string;
  sub: string;
  price: number;
  tone: "danger" | "accent" | "primary";
}) {
  const palette = {
    danger: "text-destructive",
    accent: "text-accent",
    primary: "text-primary",
  }[tone];
  return (
    <div className="flex items-center justify-between rounded-2xl bg-white/55 border border-white/50 px-3 py-2.5">
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-[0.7rem] text-muted-foreground">{sub}</div>
      </div>
      <div className={cn("text-base font-semibold tabular-nums", palette)}>
        {fmtZAR(price)}
      </div>
    </div>
  );
}
