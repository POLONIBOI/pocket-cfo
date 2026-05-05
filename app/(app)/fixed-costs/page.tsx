"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import type { FixedCostLine } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<FixedCostLine["category"], string> = {
  rent: "Rent",
  utilities: "Utilities",
  salaries: "Salaries",
  subscriptions: "Subscriptions",
  insurance: "Insurance",
  other: "Other",
};

const CATEGORY_COLORS: Record<FixedCostLine["category"], string> = {
  rent: "bg-emerald-500/15 text-emerald-700",
  utilities: "bg-sky-500/15 text-sky-700",
  salaries: "bg-amber-500/15 text-amber-700",
  subscriptions: "bg-violet-500/15 text-violet-700",
  insurance: "bg-rose-500/15 text-rose-700",
  other: "bg-neutral-500/15 text-neutral-700",
};

export default function FixedCostsPage() {
  const fixedCosts = useAppStore((s) => s.seed.fixedCosts);
  const addFixedCost = useAppStore((s) => s.addFixedCost);
  const updateFixedCost = useAppStore((s) => s.updateFixedCost);
  const deleteFixedCost = useAppStore((s) => s.deleteFixedCost);

  const [name, setName] = useState("");
  const [amount, setAmount] = useState<string>("");
  const [category, setCategory] = useState<FixedCostLine["category"]>("subscriptions");

  const active = fixedCosts.filter((f) => f.isActive);
  const total = active.reduce((a, f) => a + f.monthlyAmount, 0);

  function handleAdd() {
    if (!name || parseFloat(amount) <= 0) {
      toast.error("Give it a name and an amount.");
      return;
    }
    addFixedCost({
      name,
      category,
      monthlyAmount: parseFloat(amount),
      isActive: true,
    });
    toast.success(`Added "${name}" to fixed costs.`);
    setName("");
    setAmount("");
  }

  return (
    <div className="space-y-5 pt-2">
      {/* Summary */}
      <GlassCard variant="strong" className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
              Monthly fixed costs — the bar you have to clear
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-sm text-muted-foreground">R</span>
              <span className="text-5xl font-semibold tabular-nums">
                {total.toLocaleString("en-ZA")}
              </span>
              <span className="text-sm text-muted-foreground">/ month</span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground max-w-md">
              This goes straight into break-even. Cut this by R1,000 and break-even drops
              by about R2,500 (at your current margin).
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted-foreground">Active lines</div>
            <div className="text-2xl font-semibold tabular-nums">{active.length}</div>
          </div>
        </div>
      </GlassCard>

      {/* Add new */}
      <GlassCard>
        <h3 className="text-sm font-semibold mb-3">Add a fixed cost</h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <Label htmlFor="fc-name">What is it?</Label>
            <Input
              id="fc-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Equipment lease"
              className="mt-1 bg-white/60 border-white/50 rounded-2xl"
            />
          </div>
          <div>
            <Label htmlFor="fc-amt">Monthly (R)</Label>
            <Input
              id="fc-amt"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
            />
          </div>
          <div>
            <Label>Category</Label>
            <Select value={category} onValueChange={(v) => v && setCategory(v as FixedCostLine["category"])}>
              <SelectTrigger className="mt-1 bg-white/60 border-white/50 rounded-2xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(CATEGORY_LABELS) as FixedCostLine["category"][]).map((c) => (
                  <SelectItem key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <Button onClick={handleAdd}>
            <Plus className="h-4 w-4" /> Add line
          </Button>
        </div>
      </GlassCard>

      {/* List */}
      <GlassCard padded={false} className="overflow-hidden">
        <div className="px-5 py-4 border-b border-white/40">
          <h3 className="text-sm font-semibold">Current lines</h3>
        </div>
        <div className="divide-y divide-white/40">
          {fixedCosts.length === 0 && (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No fixed costs yet. Even your phone bill belongs here.
            </div>
          )}
          {fixedCosts.map((f) => (
            <div
              key={f.id}
              className={cn(
                "px-5 py-3.5 flex items-center gap-3",
                !f.isActive && "opacity-50",
              )}
            >
              <span
                className={cn(
                  "inline-flex items-center px-2 py-0.5 rounded-full text-[0.7rem] font-medium capitalize",
                  CATEGORY_COLORS[f.category],
                )}
              >
                {CATEGORY_LABELS[f.category]}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{f.name}</div>
              </div>
              <div className="text-sm font-semibold tabular-nums shrink-0">
                {fmtZAR(f.monthlyAmount)}
              </div>
              <label className="inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={f.isActive}
                  onChange={(e) => updateFixedCost(f.id, { isActive: e.target.checked })}
                  className="sr-only peer"
                />
                <span className="relative w-9 h-5 rounded-full bg-muted peer-checked:bg-primary transition-colors">
                  <span className="absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-4" />
                </span>
              </label>
              <button
                type="button"
                onClick={() => deleteFixedCost(f.id)}
                className="h-8 w-8 rounded-xl hover:bg-white/70 flex items-center justify-center text-muted-foreground"
                aria-label="Remove"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </GlassCard>

      <Separator className="my-2" />

      <p className="text-xs text-muted-foreground text-center max-w-2xl mx-auto leading-relaxed">
        Fixed costs are things you pay whether you sell anything or not. Variable costs
        (materials, ingredients per unit) belong on the product, not here.
      </p>
    </div>
  );
}
