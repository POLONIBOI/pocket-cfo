"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MarginChip } from "@/components/pricing/MarginChip";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import {
  calculateTotalCost,
  calculateGrossProfit,
  calculateGrossProfitPercent,
  calculateProductionTime,
  calculateRetailFromFactor,
  calculateRetailFromMarkup,
  factorToMarkup,
  FACTOR_PRESETS,
  formatProductionTime,
  markupToFactor,
  suggestPrice,
} from "@/lib/calculations";
import type { Product } from "@/lib/data/types";
import { cn } from "@/lib/utils";

type DraftMaterial = { name: string; quantity: number; unit: string; unitPrice: number };
type DraftLabour = { name: string; timeMinutes: number; hourlyRate: number };
type DraftPackaging = { name: string; quantity: number; unit: string; unitPrice: number };
type DraftOther = { name: string; amount: number };
type PriceMode = "markup" | "factor";

export default function NewProductPage() {
  const router = useRouter();
  const createProduct = useAppStore((s) => s.createProduct);
  const defaultRate = useAppStore((s) => s.seed.productionSettings.defaultHourlyRate);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [retailPrice, setRetailPrice] = useState<string>("");

  const [materials, setMaterials] = useState<DraftMaterial[]>([
    { name: "", quantity: 1, unit: "unit", unitPrice: 0 },
  ]);
  const [labour, setLabour] = useState<DraftLabour[]>([
    { name: "", timeMinutes: 10, hourlyRate: defaultRate },
  ]);
  const [packaging, setPackaging] = useState<DraftPackaging[]>([]);
  const [otherCosts, setOtherCosts] = useState<DraftOther[]>([]);

  const [overrideEnabled, setOverrideEnabled] = useState(false);
  const [overrideValue, setOverrideValue] = useState<string>("");

  const [priceMode, setPriceMode] = useState<PriceMode>("factor");

  const computedTotalCost = useMemo(
    () =>
      calculateTotalCost(
        materials.map((m) => ({ quantity: m.quantity, unitPrice: m.unitPrice })),
        labour.map((l) => ({ timeMinutes: l.timeMinutes, hourlyRate: l.hourlyRate })),
        packaging.map((p) => ({ quantity: p.quantity, unitPrice: p.unitPrice })),
        otherCosts.map((o) => ({ amount: o.amount })),
      ),
    [materials, labour, packaging, otherCosts],
  );

  const overrideNum = parseFloat(overrideValue);
  const totalCost =
    overrideEnabled && !Number.isNaN(overrideNum) && overrideNum >= 0
      ? overrideNum
      : computedTotalCost;

  const parsedRetail = parseFloat(retailPrice) || 0;
  const gp = calculateGrossProfit(parsedRetail, totalCost);
  const gpPct = calculateGrossProfitPercent(parsedRetail, totalCost);
  const factor = parsedRetail > 0 && totalCost > 0 ? parsedRetail / totalCost : 0;
  const markupPct = factor > 0 ? (factor - 1) * 100 : 0;
  const time = calculateProductionTime(
    labour.map((l) => ({ timeMinutes: l.timeMinutes, hourlyRate: l.hourlyRate })),
  );
  const suggested = suggestPrice(totalCost);

  function applyMarkup(pct: number) {
    if (totalCost <= 0) return;
    setRetailPrice(String(calculateRetailFromMarkup(totalCost, pct).toFixed(2)));
  }

  function applyFactor(f: number) {
    if (totalCost <= 0) return;
    setRetailPrice(String(calculateRetailFromFactor(totalCost, f).toFixed(2)));
  }

  function handleSubmit() {
    if (!name) {
      toast.error("Give the product a name.");
      return;
    }
    if (totalCost <= 0) {
      toast.error("Add at least one material, labour task, or packaging item.");
      return;
    }
    const draft: Omit<Product, "id" | "businessId" | "createdAt" | "updatedAt"> = {
      name,
      sku: name.toUpperCase().replace(/[^A-Z0-9]+/g, "-").slice(0, 12),
      description,
      category: category || "Uncategorised",
      imageColor: "emerald",
      materials: materials
        .filter((m) => m.name && m.unitPrice > 0)
        .map((m, i) => ({
          id: `m-${i}`,
          name: m.name,
          quantity: m.quantity,
          unit: m.unit,
          unitPrice: m.unitPrice,
        })),
      labourTasks: labour
        .filter((l) => l.name && l.timeMinutes > 0)
        .map((l, i) => ({
          id: `l-${i}`,
          name: l.name,
          timeMinutes: l.timeMinutes,
          hourlyRate: l.hourlyRate,
        })),
      packaging: packaging
        .filter((p) => p.name && p.unitPrice > 0)
        .map((p, i) => ({
          id: `p-${i}`,
          name: p.name,
          quantity: p.quantity,
          unit: p.unit,
          unitPrice: p.unitPrice,
        })),
      otherCosts: otherCosts
        .filter((o) => o.name && o.amount > 0)
        .map((o, i) => ({ id: `o-${i}`, name: o.name, amount: o.amount })),
      manualTotalCostOverride:
        overrideEnabled && !Number.isNaN(overrideNum) && overrideNum >= 0
          ? overrideNum
          : undefined,
      retailPrice: parsedRetail > 0 ? parsedRetail : Math.round(suggested.recommended),
      unitsSoldLast30Days: 0,
      isActive: true,
    };
    const created = createProduct(draft);
    toast.success(`${created.name} saved.`);
    router.push(`/products/${created.id}`);
  }

  return (
    <div className="space-y-5 pt-2">
      <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
        <Link href="/products">
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to products
        </Link>
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Form column */}
        <div className="lg:col-span-3 space-y-4">
          <GlassCard className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">The basics</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                What is it, and what do you want to charge?
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label htmlFor="name">Product name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Signature Candle — 220g"
                  className="mt-1 bg-white/60 border-white/50 rounded-2xl"
                />
              </div>
              <div>
                <Label htmlFor="cat">Category</Label>
                <Input
                  id="cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Candles"
                  className="mt-1 bg-white/60 border-white/50 rounded-2xl"
                />
              </div>
              <div>
                <Label htmlFor="retail">Retail price (R)</Label>
                <Input
                  id="retail"
                  type="number"
                  step="0.01"
                  value={retailPrice}
                  onChange={(e) => setRetailPrice(e.target.value)}
                  placeholder={suggested.recommended > 0 ? `${Math.round(suggested.recommended)}` : "0"}
                  className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
                />
                {parsedRetail > 0 && totalCost > 0 && (
                  <p className="mt-1 text-[0.65rem] text-muted-foreground tabular-nums">
                    ×{factor.toFixed(2)} factor · {markupPct.toFixed(0)}% markup
                  </p>
                )}
              </div>
              <div className="col-span-2">
                <Label htmlFor="desc">Description (optional)</Label>
                <Textarea
                  id="desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="One line that describes it"
                  className="mt-1 bg-white/60 border-white/50 rounded-2xl"
                />
              </div>
            </div>

            {/* Markup / Factor presets */}
            <div className="rounded-2xl bg-white/45 border border-white/50 p-3">
              <div className="flex items-center justify-between mb-2">
                <Label className="mb-0">Quick price by</Label>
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
                      disabled={totalCost <= 0}
                      onClick={() => applyFactor(f)}
                      className="px-3 py-1.5 rounded-full bg-white/65 border border-white/50 text-sm font-semibold hover:bg-primary/10 hover:border-primary/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed tabular-nums"
                      title={`×${f.toFixed(2)} = ${factorToMarkup(f)}% markup`}
                    >
                      ×{f.toFixed(f === 1 ? 1 : 2).replace(/\.00$/, "")}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {[25, 50, 100, 150, 200].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      disabled={totalCost <= 0}
                      onClick={() => applyMarkup(pct)}
                      className="px-3 py-1.5 rounded-full bg-white/65 border border-white/50 text-sm font-semibold hover:bg-primary/10 hover:border-primary/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed tabular-nums"
                      title={`${pct}% = ×${markupToFactor(pct).toFixed(2)} factor`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              )}
            </div>
          </GlassCard>

          {/* Materials */}
          <SectionList
            title="Materials"
            subtitle="What physical stuff goes into each unit?"
            items={materials}
            setItems={setMaterials}
            empty={{ name: "", quantity: 1, unit: "unit", unitPrice: 0 }}
            fields={[
              { key: "name", label: "Name", placeholder: "Green beans" },
              { key: "quantity", label: "Qty", type: "number", width: "narrow" },
              { key: "unit", label: "Unit", placeholder: "kg", width: "narrow" },
              { key: "unitPrice", label: "Price (R)", type: "number", width: "narrow" },
            ]}
          />

          {/* Labour */}
          <SectionList
            title="Labour tasks"
            subtitle="The time you spend — don't forget your own hours."
            items={labour}
            setItems={setLabour}
            empty={{ name: "", timeMinutes: 10, hourlyRate: defaultRate }}
            fields={[
              { key: "name", label: "Task", placeholder: "Roasting" },
              { key: "timeMinutes", label: "Minutes", type: "number", width: "narrow" },
              { key: "hourlyRate", label: "Rate/hr", type: "number", width: "narrow" },
            ]}
          />

          {/* Packaging */}
          <SectionList
            title="Packaging"
            subtitle="Bag, label, gift box — anything that ships with it."
            items={packaging}
            setItems={setPackaging}
            empty={{ name: "", quantity: 1, unit: "unit", unitPrice: 0 }}
            fields={[
              { key: "name", label: "Item", placeholder: "Gift box" },
              { key: "quantity", label: "Qty", type: "number", width: "narrow" },
              { key: "unit", label: "Unit", width: "narrow" },
              { key: "unitPrice", label: "Price (R)", type: "number", width: "narrow" },
            ]}
          />

          {/* Other variable costs */}
          <SectionList
            title="Other variable costs"
            subtitle="Card fees, returns share, delivery — anything per-unit that isn't material/labour/packaging."
            items={otherCosts}
            setItems={setOtherCosts}
            empty={{ name: "", amount: 0 }}
            fields={[
              { key: "name", label: "What", placeholder: "Card fee" },
              { key: "amount", label: "R / unit", type: "number", width: "narrow" },
            ]}
          />

          {/* Manual total cost override */}
          <GlassCard className="space-y-3">
            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <h3 className="text-sm font-semibold">Override unit cost</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Already know your true unit cost? Skip the breakdown and enter it directly.
                </p>
              </div>
              <input
                type="checkbox"
                checked={overrideEnabled}
                onChange={(e) => setOverrideEnabled(e.target.checked)}
                className="h-4 w-4 mt-1 accent-primary"
              />
            </label>
            {overrideEnabled && (
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground text-sm">R</span>
                <Input
                  type="number"
                  step="0.01"
                  value={overrideValue}
                  onChange={(e) => setOverrideValue(e.target.value)}
                  placeholder={computedTotalCost.toFixed(2)}
                  className="bg-white/65 border-white/50 rounded-xl h-10 max-w-[180px] tabular-nums"
                />
                <span className="text-[0.7rem] text-muted-foreground">
                  Computed breakdown: {fmtZAR(computedTotalCost)}
                </span>
              </div>
            )}
          </GlassCard>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => router.push("/products")}>Cancel</Button>
            <Button onClick={handleSubmit}>Save product</Button>
          </div>
        </div>

        {/* Live summary */}
        <div className="lg:col-span-2">
          <GlassCard variant="strong" className="sticky top-24 space-y-4">
            <div>
              <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
                True cost per unit
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-sm text-muted-foreground">R</span>
                <span className="text-4xl font-semibold tabular-nums">
                  {totalCost.toLocaleString("en-ZA", { maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="text-xs text-muted-foreground mt-1 inline-flex items-center gap-1">
                Takes {formatProductionTime(time)} to make
              </div>
            </div>

            {parsedRetail > 0 && totalCost > 0 && (
              <div className="rounded-2xl bg-white/55 border border-white/50 p-3">
                <div className="flex items-center justify-between">
                  <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
                    At R{parsedRetail}
                  </div>
                  <MarginChip gpPercent={gpPct} size="md" />
                </div>
                <div className="mt-2 flex justify-between text-sm">
                  <span className="text-muted-foreground">Profit per unit</span>
                  <span className="font-semibold tabular-nums text-primary">
                    {fmtZAR(gp)}
                  </span>
                </div>
              </div>
            )}

            <div>
              <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium mb-2">
                Suggested prices
              </div>
              <div className="space-y-1.5">
                <Suggested label="Minimum · 15%" price={suggested.minimum} tone="danger" />
                <Suggested label="Standard · 30%" price={suggested.recommended} tone="accent" />
                <Suggested label="Premium · 50%" price={suggested.premium} tone="primary" />
              </div>
              <button
                type="button"
                onClick={() => setRetailPrice(String(Math.round(suggested.recommended)))}
                className="mt-3 text-xs font-semibold text-primary hover:underline"
              >
                Use standard (30%)
              </button>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}

function SectionList<T extends Record<string, string | number>>({
  title,
  subtitle,
  items,
  setItems,
  empty,
  fields,
}: {
  title: string;
  subtitle: string;
  items: T[];
  setItems: (v: T[]) => void;
  empty: T;
  fields: Array<{
    key: keyof T;
    label: string;
    placeholder?: string;
    type?: "text" | "number";
    width?: "narrow" | "wide";
  }>;
}) {
  function update(i: number, patch: Partial<T>) {
    setItems(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  }
  return (
    <GlassCard className="space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setItems([...items, { ...empty }])}
        >
          <Plus className="h-3.5 w-3.5" /> Add
        </Button>
      </div>
      {items.length === 0 && (
        <p className="text-xs text-muted-foreground text-center py-2">
          No {title.toLowerCase()} yet.
        </p>
      )}
      {items.map((it, i) => (
        <div
          key={i}
          className="rounded-2xl bg-white/55 border border-white/50 p-3 grid gap-2"
          style={{
            gridTemplateColumns: fields
              .map((f) => (f.width === "narrow" ? "80px" : "1fr"))
              .join(" ") + " auto",
          }}
        >
          {fields.map((f) => (
            <div key={String(f.key)}>
              <Label className="text-[0.65rem] text-muted-foreground uppercase tracking-wide">
                {f.label}
              </Label>
              <Input
                type={f.type ?? "text"}
                value={String(it[f.key] ?? "")}
                onChange={(e) =>
                  update(i, {
                    [f.key]:
                      f.type === "number" ? parseFloat(e.target.value) || 0 : e.target.value,
                  } as Partial<T>)
                }
                placeholder={f.placeholder}
                className="mt-0.5 bg-white/70 border-white/50 rounded-xl h-9 text-sm tabular-nums"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => setItems(items.filter((_, idx) => idx !== i))}
            className="self-end h-9 w-9 rounded-xl hover:bg-white/70 flex items-center justify-center text-muted-foreground"
            aria-label="Remove"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </GlassCard>
  );
}

function Suggested({
  label,
  price,
  tone,
}: {
  label: string;
  price: number;
  tone: "danger" | "accent" | "primary";
}) {
  const cls =
    tone === "danger" ? "text-destructive" : tone === "accent" ? "text-accent" : "text-primary";
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-semibold tabular-nums ${cls}`}>{fmtZAR(price)}</span>
    </div>
  );
}
