"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Clock, Lightbulb, Save, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { MarginChip } from "@/components/pricing/MarginChip";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import {
  aggregateLabourMonthlyCost,
  calculateFixedCostPerUnit,
  calculateGrossProfit,
  calculateGrossProfitPercent,
  calculateMarkupPercent,
  calculateRetailFromFactor,
  calculateRetailFromMarkup,
  factorToMarkup,
  FACTOR_PRESETS,
  formatProductionTime,
  markupToFactor,
  suggestPrice,
  suggestPriceWithFixedCosts,
} from "@/lib/calculations";
import { cn } from "@/lib/utils";

type PriceMode = "markup" | "factor";

export default function CalculatorPage() {
  const router = useRouter();
  const defaultRate = useAppStore((s) => s.seed.productionSettings.defaultHourlyRate);
  const employees = useAppStore((s) => s.seed.productionSettings.employees);
  const ownerSalary = useAppStore((s) => s.seed.productionSettings.ownerSalary);
  const fixedCosts = useAppStore((s) => s.seed.fixedCosts);
  const createProduct = useAppStore((s) => s.createProduct);

  const [materialCost, setMaterialCost] = useState("");
  const [otherCost, setOtherCost] = useState("");
  const [labourMinutes, setLabourMinutes] = useState("");
  const [hourlyRate, setHourlyRate] = useState(defaultRate.toString());
  const [packagingCost, setPackagingCost] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");

  const [priceMode, setPriceMode] = useState<PriceMode>("factor");
  const [includeFixedCosts, setIncludeFixedCosts] = useState(false);
  const [expectedUnits, setExpectedUnits] = useState("30");

  const totalFixed = useMemo(() => {
    const lines = fixedCosts.filter((f) => f.isActive).reduce((a, f) => a + f.monthlyAmount, 0);
    return lines + aggregateLabourMonthlyCost(employees, ownerSalary);
  }, [fixedCosts, employees, ownerSalary]);

  const calc = useMemo(() => {
    const m = parseFloat(materialCost) || 0;
    const o = parseFloat(otherCost) || 0;
    const mins = parseFloat(labourMinutes) || 0;
    const rate = parseFloat(hourlyRate) || 0;
    const labour = (mins / 60) * rate;
    const pack = parseFloat(packagingCost) || 0;
    const total = m + labour + pack + o;
    const retail = parseFloat(sellingPrice) || 0;
    const gp = calculateGrossProfit(retail, total);
    const gpPct = calculateGrossProfitPercent(retail, total);
    const markup = calculateMarkupPercent(retail, total);
    const factor = markupToFactor(markup);

    const projUnits = Math.max(0, parseFloat(expectedUnits) || 0);
    const fixedPerUnit = includeFixedCosts
      ? calculateFixedCostPerUnit(totalFixed, projUnits)
      : 0;
    const suggested = includeFixedCosts
      ? suggestPriceWithFixedCosts(total, fixedPerUnit)
      : suggestPrice(total);

    return {
      materials: m,
      other: o,
      labour,
      labourMinutes: mins,
      packaging: pack,
      total,
      retail,
      gp,
      gpPct,
      markup,
      factor,
      suggested,
      fixedPerUnit,
    };
  }, [
    materialCost,
    otherCost,
    labourMinutes,
    hourlyRate,
    packagingCost,
    sellingPrice,
    includeFixedCosts,
    expectedUnits,
    totalFixed,
  ]);

  function applyMarkup(pct: number) {
    if (calc.total <= 0) return;
    setSellingPrice(String(calculateRetailFromMarkup(calc.total, pct).toFixed(2)));
  }

  function applyFactor(factor: number) {
    if (calc.total <= 0) return;
    setSellingPrice(String(calculateRetailFromFactor(calc.total, factor).toFixed(2)));
  }

  function saveAsProduct() {
    if (calc.total === 0) {
      toast.error("Enter some costs first.");
      return;
    }
    const product = createProduct({
      name: "Quick calc item",
      sku: `CALC-${Date.now().toString().slice(-4)}`,
      description: "Created from the Calculator tool.",
      category: "Draft",
      imageColor: "emerald",
      materials: calc.materials > 0
        ? [{ id: "m1", name: "Materials", quantity: 1, unit: "unit", unitPrice: calc.materials }]
        : [],
      labourTasks: calc.labourMinutes > 0
        ? [{
            id: "l1",
            name: "Production",
            timeMinutes: calc.labourMinutes,
            hourlyRate: parseFloat(hourlyRate) || defaultRate,
          }]
        : [],
      packaging: calc.packaging > 0
        ? [{ id: "p1", name: "Packaging", quantity: 1, unit: "unit", unitPrice: calc.packaging }]
        : [],
      otherCosts: calc.other > 0
        ? [{ id: "o1", name: "Other", amount: calc.other }]
        : [],
      retailPrice: calc.retail > 0 ? calc.retail : Math.round(calc.suggested.recommended),
      unitsSoldLast30Days: 0,
      isActive: true,
    });
    toast.success(`Saved as "${product.name}". Open to rename + tune.`);
    router.push(`/products/${product.id}`);
  }

  function reset() {
    setMaterialCost("");
    setOtherCost("");
    setLabourMinutes("");
    setHourlyRate(defaultRate.toString());
    setPackagingCost("");
    setSellingPrice("");
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5 pt-2">
      <GlassCard variant="strong" className="p-6">
        <div className="flex items-center gap-2 text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
          <Sparkles className="h-3 w-3 text-primary" /> Quick calculator
        </div>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">
          What does it cost you to make, and what should you charge?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
          Put in what goes into a single unit. We&apos;ll tell you the true cost, suggest
          prices at healthy margins, and show the profit per unit.
        </p>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Inputs */}
        <GlassCard className="lg:col-span-3 space-y-4">
          <div>
            <Label htmlFor="mat">Materials (R)</Label>
            <div className="mt-1 flex items-center bg-white/60 border border-white/50 rounded-2xl transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
              <span className="pl-4 text-muted-foreground">R</span>
              <Input
                id="mat"
                type="number"
                step="0.01"
                value={materialCost}
                onChange={(e) => setMaterialCost(e.target.value)}
                placeholder="0.00"
                className="border-0 bg-transparent rounded-2xl h-11 focus-visible:ring-0 focus-visible:border-0 focus-visible:outline-none text-base tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="mins">Labour (minutes)</Label>
              <Input
                id="mins"
                type="number"
                value={labourMinutes}
                onChange={(e) => setLabourMinutes(e.target.value)}
                placeholder="0"
                className="mt-1 bg-white/60 border-white/50 rounded-2xl h-11 tabular-nums"
              />
            </div>
            <div>
              <Label htmlFor="rate">Your hourly rate (R)</Label>
              <div className="mt-1 flex items-center bg-white/60 border border-white/50 rounded-2xl transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                <span className="pl-4 text-muted-foreground">R</span>
                <Input
                  id="rate"
                  type="number"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  className="border-0 bg-transparent rounded-2xl h-11 focus-visible:ring-0 focus-visible:border-0 focus-visible:outline-none text-base tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="pack">Packaging (R)</Label>
              <div className="mt-1 flex items-center bg-white/60 border border-white/50 rounded-2xl transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                <span className="pl-4 text-muted-foreground">R</span>
                <Input
                  id="pack"
                  type="number"
                  step="0.01"
                  value={packagingCost}
                  onChange={(e) => setPackagingCost(e.target.value)}
                  placeholder="0.00"
                  className="border-0 bg-transparent rounded-2xl h-11 focus-visible:ring-0 focus-visible:border-0 focus-visible:outline-none text-base tabular-nums"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="other">Other variable (R)</Label>
              <div className="mt-1 flex items-center bg-white/60 border border-white/50 rounded-2xl transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                <span className="pl-4 text-muted-foreground">R</span>
                <Input
                  id="other"
                  type="number"
                  step="0.01"
                  value={otherCost}
                  onChange={(e) => setOtherCost(e.target.value)}
                  placeholder="0.00"
                  className="border-0 bg-transparent rounded-2xl h-11 focus-visible:ring-0 focus-visible:border-0 focus-visible:outline-none text-base tabular-nums"
                />
              </div>
              <p className="mt-1 text-[0.65rem] text-muted-foreground">
                Card fees, delivery, returns share — anything else per unit.
              </p>
            </div>
          </div>

          <hr className="border-white/40" />

          {/* Markup / Factor pricing toggle */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>Set price by</Label>
              <div className="inline-flex rounded-full bg-white/55 border border-white/50 p-0.5 text-xs font-semibold">
                {(["factor", "markup"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPriceMode(m)}
                    className={cn(
                      "px-3 py-1 rounded-full transition-colors",
                      priceMode === m
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {m === "factor" ? "Factor" : "Markup %"}
                  </button>
                ))}
              </div>
            </div>

            {priceMode === "factor" ? (
              <div className="flex flex-wrap gap-1.5">
                {FACTOR_PRESETS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    disabled={calc.total <= 0}
                    onClick={() => applyFactor(f)}
                    className="px-3 py-1.5 rounded-full bg-white/65 border border-white/50 text-sm font-semibold hover:bg-primary/10 hover:border-primary/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed tabular-nums"
                    title={`×${f.toFixed(2)} = ${factorToMarkup(f)}% markup`}
                  >
                    ×{f.toFixed(f === 1 ? 1 : 2).replace(/\.00$/, "")}
                  </button>
                ))}
                <p className="basis-full mt-1 text-[0.65rem] text-muted-foreground">
                  Use factors if you don&apos;t like percentages. ×2 doubles the cost.
                </p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {[25, 50, 100, 150, 200].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    disabled={calc.total <= 0}
                    onClick={() => applyMarkup(pct)}
                    className="px-3 py-1.5 rounded-full bg-white/65 border border-white/50 text-sm font-semibold hover:bg-primary/10 hover:border-primary/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed tabular-nums"
                    title={`${pct}% markup = factor ×${markupToFactor(pct).toFixed(2)}`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="price">Your selling price</Label>
            <div className="mt-1 flex items-center bg-white/60 border border-white/50 rounded-2xl transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
              <span className="pl-4 text-muted-foreground">R</span>
              <Input
                id="price"
                type="number"
                step="0.01"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="0.00"
                className="border-0 bg-transparent rounded-2xl h-11 focus-visible:ring-0 focus-visible:border-0 focus-visible:outline-none text-lg tabular-nums font-semibold"
              />
            </div>
            {calc.retail > 0 && calc.total > 0 && (
              <p className="mt-1 text-[0.65rem] text-muted-foreground tabular-nums">
                ×{calc.factor.toFixed(2)} factor · {calc.markup.toFixed(0)}% markup
              </p>
            )}
          </div>

          {/* Include fixed costs */}
          <div className="rounded-2xl bg-white/45 border border-white/50 p-3 space-y-2">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-sm font-semibold">Include fixed costs</div>
                <div className="text-[0.7rem] text-muted-foreground">
                  Spread your monthly fixed costs ({fmtZAR(totalFixed)}) across unit volume.
                </div>
              </div>
              <input
                type="checkbox"
                checked={includeFixedCosts}
                onChange={(e) => setIncludeFixedCosts(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
            </label>
            {includeFixedCosts && (
              <div className="flex items-center gap-2">
                <Label htmlFor="units" className="text-xs text-muted-foreground">
                  Units / month
                </Label>
                <Input
                  id="units"
                  type="number"
                  min={1}
                  value={expectedUnits}
                  onChange={(e) => setExpectedUnits(e.target.value)}
                  className="bg-white/65 border-white/50 rounded-xl h-9 w-24 text-sm tabular-nums"
                />
                <span className="text-[0.7rem] text-muted-foreground tabular-nums">
                  → {fmtZAR(calc.fixedPerUnit)} fixed-cost per unit
                </span>
              </div>
            )}
          </div>

          {/* Actions */}
          {calc.total > 0 && (
            <div className="flex items-center gap-2 pt-2">
              <Button className="flex-1" onClick={saveAsProduct}>
                <Save className="h-4 w-4" /> Save as product
              </Button>
              <Button variant="outline" onClick={reset}>
                Reset
              </Button>
            </div>
          )}

          <div className="rounded-2xl bg-accent/10 border border-accent/20 p-3 text-xs text-foreground/80 flex items-start gap-2">
            <Lightbulb className="h-3.5 w-3.5 text-accent shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="text-foreground">Quick tips:</strong> aim for 30%+ gross margin.
              Always include your own time — makers underprice because they forget this.
              Packaging counts (box, ribbon, label).
            </div>
          </div>
        </GlassCard>

        {/* Live output */}
        <div className="lg:col-span-2 space-y-4">
          <GlassCard variant="strong" className="p-6 relative overflow-hidden">
            <div
              className="pointer-events-none absolute -top-10 -right-10 h-60 w-60 rounded-full blur-[90px] opacity-50"
              style={{ background: "#8DE9C2" }}
            />
            <div className="relative">
              <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
                True cost
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-sm text-muted-foreground">R</span>
                <span className="text-5xl font-semibold tabular-nums">
                  {calc.total.toLocaleString("en-ZA", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <dl className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                <Row label="Materials" value={fmtZAR(calc.materials)} />
                <Row
                  label="Labour"
                  value={fmtZAR(calc.labour)}
                  sub={calc.labourMinutes > 0 ? formatProductionTime(calc.labourMinutes) : undefined}
                />
                <Row label="Packaging" value={fmtZAR(calc.packaging)} />
                <Row label="Other" value={fmtZAR(calc.other)} />
                {includeFixedCosts && calc.fixedPerUnit > 0 && (
                  <Row
                    label="Fixed costs (allocated)"
                    value={fmtZAR(calc.fixedPerUnit)}
                    sub="per unit"
                  />
                )}
              </dl>
              {calc.labourMinutes > 0 && (
                <div className="mt-3 inline-flex items-center gap-1 text-[0.7rem] text-muted-foreground">
                  <Clock className="h-3 w-3" /> Takes {formatProductionTime(calc.labourMinutes)} to make
                </div>
              )}
            </div>
          </GlassCard>

          {calc.total > 0 && (
            <GlassCard className="space-y-3">
              <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
                Suggested prices
                {includeFixedCosts && (
                  <span className="ml-2 normal-case tracking-normal text-[0.65rem] text-accent">
                    incl. fixed costs
                  </span>
                )}
              </div>
              <div className="space-y-1.5">
                <SuggRow label="Minimum" sub="15% margin" price={calc.suggested.minimum} tone="danger" />
                <SuggRow label="Standard" sub="30% margin" price={calc.suggested.recommended} tone="accent" />
                <SuggRow label="Premium" sub="50% margin" price={calc.suggested.premium} tone="primary" />
              </div>
              <button
                type="button"
                onClick={() => setSellingPrice(String(Math.round(calc.suggested.recommended)))}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Use standard price →
              </button>
            </GlassCard>
          )}

          {calc.retail > 0 && calc.total > 0 && (
            <GlassCard>
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
                    At R{calc.retail}
                  </div>
                  <div className="mt-1 text-xl font-semibold tabular-nums text-primary">
                    +{fmtZAR(calc.gp)} profit per unit
                  </div>
                </div>
                <MarginChip gpPercent={calc.gpPct} size="md" />
              </div>
              <div className="mt-3 flex gap-4 text-xs">
                <div>
                  <div className="text-muted-foreground">Markup</div>
                  <div className="font-semibold tabular-nums">{calc.markup.toFixed(1)}%</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Margin (GP%)</div>
                  <div className="font-semibold tabular-nums">{calc.gpPct.toFixed(1)}%</div>
                </div>
              </div>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex items-center justify-between">
      <span>
        {label}
        {sub && <span className="text-foreground/60"> · {sub}</span>}
      </span>
      <span className="text-foreground tabular-nums">{value}</span>
    </div>
  );
}

function SuggRow({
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
  const cls =
    tone === "danger" ? "text-destructive" : tone === "accent" ? "text-accent" : "text-primary";
  return (
    <div className="flex items-center justify-between rounded-2xl bg-white/55 border border-white/50 px-3 py-2.5">
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-[0.7rem] text-muted-foreground">{sub}</div>
      </div>
      <div className={`text-base font-semibold tabular-nums ${cls}`}>{fmtZAR(price)}</div>
    </div>
  );
}
