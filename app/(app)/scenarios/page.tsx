"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Factory,
  Home,
  Package,
  ShieldCheck,
  Sliders,
  TrendingDown,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR, fmtZARCompact } from "@/lib/money";
import {
  getEffectiveProductCost,
  aggregateLabourMonthlyCost,
  simulatePriceChange,
  simulateCostChange,
  simulateVolumeChange,
  simulateFixedCostChange,
  simulateStaffingChange,
  simulateGrowthStage,
  type ScenarioResult,
  type GrowthStage,
  GROWTH_PRESETS,
  type ProductForScenario,
} from "@/lib/calculations";
import { cn } from "@/lib/utils";

type Tab = "price" | "cost" | "volume" | "fixed_cost" | "staffing" | "growth";

const TABS: Array<{ key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: "price", label: "Price", icon: TrendingUp },
  { key: "cost", label: "Cost", icon: TrendingDown },
  { key: "volume", label: "Volume", icon: Package },
  { key: "fixed_cost", label: "Fixed costs", icon: ShieldCheck },
  { key: "staffing", label: "Staffing", icon: Users },
  { key: "growth", label: "Growth stage", icon: Factory },
];

export default function ScenariosPage() {
  const products = useAppStore((s) => s.seed.products);
  const fixedCosts = useAppStore((s) => s.seed.fixedCosts);
  const prodSettings = useAppStore((s) => s.seed.productionSettings);

  const productsForSim: ProductForScenario[] = useMemo(
    () =>
      products.map((p) => {
        const cost = getEffectiveProductCost(p);
        return {
          id: p.id,
          name: p.name,
          costPrice: cost,
          retailPrice: p.retailPrice,
          unitsSold: p.unitsSoldLast30Days,
        };
      }),
    [products],
  );

  const totalFixedLines = fixedCosts
    .filter((f) => f.isActive)
    .reduce((a, f) => a + f.monthlyAmount, 0);
  const labourCost = aggregateLabourMonthlyCost(
    prodSettings.employees,
    prodSettings.ownerSalary,
  );
  const totalFixed = totalFixedLines + labourCost;

  const [tab, setTab] = useState<Tab>("price");

  return (
    <div className="space-y-5 pt-2">
      <GlassCard variant="strong" className="p-6">
        <div className="flex items-center gap-2 text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
          <Sliders className="h-3 w-3 text-primary" /> What-if lab
        </div>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">
          Pull a lever, see the impact.
        </h2>
        <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
          Each scenario runs against your real product mix and fixed costs. Try changing the
          numbers — we&apos;ll show you the new break-even and monthly profit.
        </p>
      </GlassCard>

      {/* Tab switcher — animated pill */}
      <div className="flex flex-wrap gap-1 rounded-2xl bg-white/55 border border-white/50 p-1">
        {TABS.map((t) => {
          const active = tab === t.key;
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors",
                active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {active && (
                <>
                  {/* Static pill — guaranteed to render even if framer-motion hiccups */}
                  <span
                    aria-hidden
                    className="absolute inset-0 rounded-xl bg-primary"
                  />
                  {/* Animated pill — decorative glide between tabs */}
                  <motion.span
                    layoutId="scenario-pill"
                    className="absolute inset-0 rounded-xl bg-primary"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  />
                </>
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Keyed wrapper — fully unmounts prior panel, remounts next. Avoids any stale hook state across panel shapes. */}
      <div key={tab} className="animate-[page-in_240ms_var(--ease-apple)]">
        {tab === "price" && (
          <PricePanel products={productsForSim} totalFixed={totalFixed} />
        )}
        {tab === "cost" && (
          <CostPanel products={productsForSim} totalFixed={totalFixed} />
        )}
        {tab === "volume" && (
          <VolumePanel products={productsForSim} totalFixed={totalFixed} />
        )}
        {tab === "fixed_cost" && (
          <FixedCostPanel products={productsForSim} totalFixed={totalFixed} />
        )}
        {tab === "staffing" && (
          <StaffingPanel
            products={productsForSim}
            totalFixed={totalFixed}
            currentEmployees={prodSettings.employees.length}
          />
        )}
        {tab === "growth" && (
          <GrowthPanel products={productsForSim} totalFixed={totalFixed} />
        )}
      </div>
    </div>
  );
}

/* ============================================================
   Panels
   ============================================================ */

function PricePanel({
  products,
  totalFixed,
}: {
  products: ProductForScenario[];
  totalFixed: number;
}) {
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const product = products.find((p) => p.id === productId);
  const [newPrice, setNewPrice] = useState(product?.retailPrice ?? 0);

  const result = useMemo(
    () =>
      product ? simulatePriceChange(product, newPrice, products, totalFixed) : null,
    [product, newPrice, products, totalFixed],
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      <GlassCard className="lg:col-span-2 space-y-4">
        <div>
          <h3 className="text-sm font-semibold">What if I change a price?</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Raising prices usually beats cutting costs — if customers accept it.
          </p>
        </div>
        <div>
          <Label>Product</Label>
          <Select
            value={productId}
            onValueChange={(v) => {
              if (!v) return;
              setProductId(v);
              const p = products.find((x) => x.id === v);
              if (p) setNewPrice(p.retailPrice);
            }}
          >
            <SelectTrigger className="mt-1 bg-white/60 border-white/50 rounded-2xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {products.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {product && (
          <>
            <div>
              <Label>Current price</Label>
              <div className="mt-1 px-3 py-2 rounded-2xl bg-white/40 border border-white/40 tabular-nums text-sm">
                {fmtZAR(product.retailPrice)}
              </div>
            </div>
            <div>
              <Label htmlFor="new-price">New price (R)</Label>
              <Input
                id="new-price"
                type="number"
                value={newPrice}
                onChange={(e) => setNewPrice(parseFloat(e.target.value) || 0)}
                className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
              />
            </div>
            <div className="flex gap-2">
              {[-10, -5, 5, 10, 20].map((pct) => (
                <Button
                  key={pct}
                  variant="outline"
                  size="xs"
                  onClick={() => setNewPrice(Math.round(product.retailPrice * (1 + pct / 100)))}
                >
                  {pct > 0 ? "+" : ""}
                  {pct}%
                </Button>
              ))}
            </div>
          </>
        )}
      </GlassCard>
      <ResultPanel result={result} />
    </div>
  );
}

function CostPanel({
  products,
  totalFixed,
}: {
  products: ProductForScenario[];
  totalFixed: number;
}) {
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [percentChange, setPercentChange] = useState(10);
  const [scope, setScope] = useState<"single" | "all">("all");
  const product = products.find((p) => p.id === productId) ?? products[0];

  const result = useMemo(
    () =>
      product
        ? simulateCostChange(product, percentChange, products, totalFixed, scope)
        : null,
    [product, percentChange, scope, products, totalFixed],
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      <GlassCard className="lg:col-span-2 space-y-4">
        <div>
          <h3 className="text-sm font-semibold">What if costs change?</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Suppliers raising prices, rand falling — test it.
          </p>
        </div>
        <div>
          <Label>Applies to</Label>
          <Select value={scope} onValueChange={(v) => v && setScope(v as typeof scope)}>
            <SelectTrigger className="mt-1 bg-white/60 border-white/50 rounded-2xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All products</SelectItem>
              <SelectItem value="single">Just one product</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {scope === "single" && (
          <div>
            <Label>Product</Label>
            <Select value={productId} onValueChange={(v) => v && setProductId(v)}>
              <SelectTrigger className="mt-1 bg-white/60 border-white/50 rounded-2xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div>
          <Label htmlFor="pct">Cost change (%)</Label>
          <Input
            id="pct"
            type="number"
            value={percentChange}
            onChange={(e) => setPercentChange(parseFloat(e.target.value) || 0)}
            className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
          />
          <div className="mt-2 flex gap-2">
            {[-20, -10, 5, 10, 20].map((p) => (
              <Button key={p} variant="outline" size="xs" onClick={() => setPercentChange(p)}>
                {p > 0 ? "+" : ""}
                {p}%
              </Button>
            ))}
          </div>
        </div>
      </GlassCard>
      <ResultPanel result={result} />
    </div>
  );
}

function VolumePanel({
  products,
  totalFixed,
}: {
  products: ProductForScenario[];
  totalFixed: number;
}) {
  const [multiplier, setMultiplier] = useState(1.5);
  const result = useMemo(
    () => simulateVolumeChange(products, multiplier, totalFixed),
    [products, multiplier, totalFixed],
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      <GlassCard className="lg:col-span-2 space-y-4">
        <div>
          <h3 className="text-sm font-semibold">What if I sold more (or fewer) units?</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Applies across your whole product mix.
          </p>
        </div>
        <div>
          <Label htmlFor="vm">Volume multiplier (1.0 = no change)</Label>
          <Input
            id="vm"
            type="number"
            step="0.1"
            value={multiplier}
            onChange={(e) => setMultiplier(parseFloat(e.target.value) || 0)}
            className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
          />
          <div className="mt-2 flex gap-2 flex-wrap">
            {[0.5, 0.8, 1, 1.2, 1.5, 2].map((m) => (
              <Button key={m} variant="outline" size="xs" onClick={() => setMultiplier(m)}>
                {m === 1 ? "Flat" : `${m}×`}
              </Button>
            ))}
          </div>
        </div>
      </GlassCard>
      <ResultPanel result={result} />
    </div>
  );
}

function FixedCostPanel({
  products,
  totalFixed,
}: {
  products: ProductForScenario[];
  totalFixed: number;
}) {
  const [newFixed, setNewFixed] = useState(totalFixed);
  const result = useMemo(
    () => simulateFixedCostChange(products, totalFixed, newFixed),
    [products, totalFixed, newFixed],
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      <GlassCard className="lg:col-span-2 space-y-4">
        <div>
          <h3 className="text-sm font-semibold">What if rent / fixed costs change?</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Fixed costs move your break-even target up or down.
          </p>
        </div>
        <div>
          <Label>Current monthly fixed costs</Label>
          <div className="mt-1 px-3 py-2 rounded-2xl bg-white/40 border border-white/40 tabular-nums text-sm">
            {fmtZAR(totalFixed)}
          </div>
        </div>
        <div>
          <Label htmlFor="nf">New monthly fixed costs (R)</Label>
          <Input
            id="nf"
            type="number"
            value={newFixed}
            onChange={(e) => setNewFixed(parseFloat(e.target.value) || 0)}
            className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
          />
          <div className="mt-2 flex gap-2 flex-wrap">
            {[-2000, -1000, 1000, 2000, 5000].map((d) => (
              <Button key={d} variant="outline" size="xs" onClick={() => setNewFixed(totalFixed + d)}>
                {d > 0 ? "+" : ""}R{d / 1000}k
              </Button>
            ))}
          </div>
        </div>
      </GlassCard>
      <ResultPanel result={result} />
    </div>
  );
}

function StaffingPanel({
  products,
  totalFixed,
  currentEmployees,
}: {
  products: ProductForScenario[];
  totalFixed: number;
  currentEmployees: number;
}) {
  const [newCount, setNewCount] = useState(currentEmployees + 1);
  const [wagePerEmployee, setWagePerEmployee] = useState(5000);
  const result = useMemo(
    () =>
      simulateStaffingChange(products, totalFixed, newCount, wagePerEmployee, currentEmployees),
    [products, totalFixed, newCount, wagePerEmployee, currentEmployees],
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      <GlassCard className="lg:col-span-2 space-y-4">
        <div>
          <h3 className="text-sm font-semibold">What if I hire (or let someone go)?</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Each employee adds a monthly wage to your fixed costs.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Current employees</Label>
            <div className="mt-1 px-3 py-2 rounded-2xl bg-white/40 border border-white/40 tabular-nums text-sm">
              {currentEmployees}
            </div>
          </div>
          <div>
            <Label htmlFor="nc">New headcount</Label>
            <Input
              id="nc"
              type="number"
              min={0}
              value={newCount}
              onChange={(e) => setNewCount(parseInt(e.target.value) || 0)}
              className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
            />
          </div>
        </div>
        <div>
          <Label htmlFor="wage">Wage per employee / month (R)</Label>
          <Input
            id="wage"
            type="number"
            value={wagePerEmployee}
            onChange={(e) => setWagePerEmployee(parseFloat(e.target.value) || 0)}
            className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
          />
        </div>
      </GlassCard>
      <ResultPanel result={result} />
    </div>
  );
}

function GrowthPanel({
  products,
  totalFixed,
}: {
  products: ProductForScenario[];
  totalFixed: number;
}) {
  const [stage, setStage] = useState<GrowthStage>("small_workshop");
  const result = useMemo(
    () => simulateGrowthStage(products, totalFixed, stage),
    [products, totalFixed, stage],
  );
  const stages: Array<{ key: GrowthStage; icon: React.ComponentType<{ className?: string }> }> = [
    { key: "home_business", icon: Home },
    { key: "small_workshop", icon: Zap },
    { key: "factory", icon: Factory },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      <GlassCard className="lg:col-span-2 space-y-4">
        <div>
          <h3 className="text-sm font-semibold">What if I grew to the next stage?</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            SA-realistic presets. Fixed costs jump — can you sell enough to justify it?
          </p>
        </div>
        <div className="space-y-2">
          {stages.map((s) => {
            const preset = GROWTH_PRESETS[s.key];
            const active = stage === s.key;
            const Icon = s.icon;
            return (
              <button
                key={s.key}
                onClick={() => setStage(s.key)}
                className={cn(
                  "w-full text-left rounded-2xl border px-3 py-3 transition-all",
                  active
                    ? "bg-primary/10 border-primary/40"
                    : "bg-white/55 border-white/50 hover:bg-white/75",
                )}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "h-9 w-9 rounded-2xl flex items-center justify-center shrink-0",
                      active ? "bg-primary text-primary-foreground" : "bg-white/70 text-muted-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold">{preset.label}</div>
                    <div className="text-[0.7rem] text-muted-foreground">
                      {fmtZARCompact(preset.fixedCosts)}/mo fixed · {preset.employees} employees
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </GlassCard>
      <ResultPanel result={result} />
    </div>
  );
}

/* ============================================================
   Shared result panel
   ============================================================ */

function ResultPanel({ result }: { result: ScenarioResult | null }) {
  if (!result) {
    return (
      <GlassCard className="lg:col-span-3 flex items-center justify-center text-sm text-muted-foreground">
        Pick a scenario to preview the impact.
      </GlassCard>
    );
  }

  const tone =
    result.impact.viabilityChange === "improved"
      ? "primary"
      : result.impact.viabilityChange === "worsened"
        ? "danger"
        : "neutral";

  return (
    <GlassCard variant="strong" className="lg:col-span-3 space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
            Projected impact
          </div>
          <h3 className="text-xl font-semibold tracking-tight mt-0.5">{result.label}</h3>
        </div>
        <ImpactPill
          tone={tone}
          label={
            result.impact.viabilityChange === "improved"
              ? "Better"
              : result.impact.viabilityChange === "worsened"
                ? "Worse"
                : "Unchanged"
          }
        />
      </div>

      {/* Side-by-side state */}
      <div className="grid grid-cols-2 gap-3">
        <StateCard title="Now" state={result.currentState} highlighted={false} />
        <StateCard title="Projected" state={result.projectedState} highlighted tone={tone} />
      </div>

      {/* Impact metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/40">
        <ImpactMetric
          label="Profit Δ"
          value={fmtZAR(result.impact.profitChange)}
          pct={result.impact.profitChangePercent}
        />
        <ImpactMetric
          label="Break-even Δ"
          value={fmtZAR(result.impact.bepChange)}
          pct={result.impact.bepChangePercent}
          inverted
        />
        <ImpactMetric
          label="Margin now"
          value={`${result.currentState.gpPercent.toFixed(1)}%`}
        />
        <ImpactMetric
          label="Margin projected"
          value={`${result.projectedState.gpPercent.toFixed(1)}%`}
        />
      </div>

      {/* Insights */}
      <div className="rounded-2xl bg-accent/10 border border-accent/20 p-4 space-y-2 text-sm">
        <div className="flex items-center gap-2 text-xs text-accent font-semibold uppercase tracking-widest">
          <ArrowRight className="h-3 w-3" /> Insights
        </div>
        {result.insights.map((ins, i) => (
          <p key={i} className="leading-relaxed">{ins}</p>
        ))}
      </div>
    </GlassCard>
  );
}

function StateCard({
  title,
  state,
  highlighted,
  tone,
}: {
  title: string;
  state: { monthlyProfit: number; breakEvenPoint: number; gpPercent: number };
  highlighted: boolean;
  tone?: "primary" | "danger" | "neutral";
}) {
  return (
    <div
      className={cn(
        "rounded-2xl p-4 border",
        !highlighted && "bg-white/55 border-white/50",
        highlighted && tone === "primary" && "bg-primary/10 border-primary/25",
        highlighted && tone === "danger" && "bg-destructive/10 border-destructive/25",
        highlighted && tone === "neutral" && "bg-white/70 border-white/55",
      )}
    >
      <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
        {title}
      </div>
      <div className="mt-1 text-xl font-semibold tabular-nums">
        {fmtZAR(state.monthlyProfit)}
      </div>
      <div className="text-[0.7rem] text-muted-foreground">monthly profit</div>
      <div className="mt-3 space-y-1 text-xs">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Break-even</span>
          <span className="tabular-nums">{fmtZAR(state.breakEvenPoint)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Margin</span>
          <span className="tabular-nums">{state.gpPercent.toFixed(1)}%</span>
        </div>
      </div>
    </div>
  );
}

function ImpactMetric({
  label,
  value,
  pct,
  inverted,
}: {
  label: string;
  value: string;
  pct?: number;
  inverted?: boolean;
}) {
  const isPositive = pct !== undefined && (inverted ? pct < 0 : pct > 0);
  const isNegative = pct !== undefined && (inverted ? pct > 0 : pct < 0);
  return (
    <div>
      <div className="text-[0.65rem] uppercase tracking-widest text-muted-foreground font-medium">
        {label}
      </div>
      <div className="mt-0.5 text-sm font-semibold tabular-nums">{value}</div>
      {pct !== undefined && pct !== 0 && (
        <div
          className={cn(
            "text-[0.7rem] tabular-nums",
            isPositive && "text-primary",
            isNegative && "text-destructive",
          )}
        >
          {pct > 0 ? "+" : ""}
          {pct.toFixed(1)}%
        </div>
      )}
    </div>
  );
}

function ImpactPill({ tone, label }: { tone: "primary" | "danger" | "neutral"; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold",
        tone === "primary" && "bg-primary/15 text-primary",
        tone === "danger" && "bg-destructive/15 text-destructive",
        tone === "neutral" && "bg-white/70 text-muted-foreground border border-white/60",
      )}
    >
      {label}
    </span>
  );
}
