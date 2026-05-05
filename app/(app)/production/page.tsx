"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import {
  aggregateLabourMonthlyCost,
  calculateAvailableHours,
  calculateCapacityUtilization,
  calculateProductionTime,
  calculateRequiredHours,
} from "@/lib/calculations";
import type { Employee } from "@/lib/data/types";

export default function ProductionPage() {
  const settings = useAppStore((s) => s.seed.productionSettings);
  const products = useAppStore((s) => s.seed.products);
  const update = useAppStore((s) => s.updateProductionSettings);
  const addEmployee = useAppStore((s) => s.addEmployee);
  const updateEmployee = useAppStore((s) => s.updateEmployee);
  const removeEmployee = useAppStore((s) => s.removeEmployee);

  const stats = useMemo(() => {
    const available = calculateAvailableHours(settings);
    const required = calculateRequiredHours(
      products.map((p) => ({
        productionTimeMinutes: calculateProductionTime(p.labourTasks),
        unitsNeeded: p.unitsSoldLast30Days,
      })),
    );
    const util = calculateCapacityUtilization(required, available);
    const labourCost = aggregateLabourMonthlyCost(settings.employees, settings.ownerSalary);
    return { available, required, util, labourCost };
  }, [settings, products]);

  const [draft, setDraft] = useState<Omit<Employee, "id"> | null>(null);

  function handleAdd() {
    if (!draft) return;
    if (!draft.name.trim() || !draft.role.trim()) {
      toast.error("Give the employee a name and role.");
      return;
    }
    addEmployee(draft);
    toast.success(`${draft.name} added.`);
    setDraft(null);
  }

  return (
    <div className="max-w-3xl space-y-5 pt-2">
      {/* Hero stat */}
      <GlassCard variant="strong" className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
              Your hours vs what your sales demand
            </div>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="text-4xl font-semibold tabular-nums">
                {stats.required.toFixed(0)}
              </span>
              <span className="text-sm text-muted-foreground">of</span>
              <span className="text-4xl font-semibold tabular-nums">
                {stats.available.toFixed(0)}
              </span>
              <span className="text-sm text-muted-foreground">hours / month</span>
            </div>
            <div className="mt-2 text-sm text-muted-foreground">
              Capacity utilisation:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {stats.util.toFixed(0)}%
              </span>
              <span className="mx-2">·</span>
              Labour cost folded into break-even:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {fmtZAR(stats.labourCost)}/mo
              </span>
            </div>
          </div>
          <div className="w-40 h-2 rounded-full bg-white/50 border border-white/60 overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: `${Math.min(100, stats.util)}%` }}
            />
          </div>
        </div>
      </GlassCard>

      <GlassCard className="space-y-5">
        <h3 className="text-sm font-semibold">You</h3>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <Label>Working days / month</Label>
            <Input
              type="number"
              value={settings.workingDaysPerMonth}
              onChange={(e) => update({ workingDaysPerMonth: parseInt(e.target.value) || 0 })}
              className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
            />
          </div>
          <div>
            <Label>Your hours / day</Label>
            <Input
              type="number"
              value={settings.ownerHoursPerDay}
              onChange={(e) => update({ ownerHoursPerDay: parseInt(e.target.value) || 0 })}
              className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
            />
          </div>
          <div>
            <Label>Your hourly rate (R)</Label>
            <Input
              type="number"
              value={settings.defaultHourlyRate}
              onChange={(e) => update({ defaultHourlyRate: parseFloat(e.target.value) || 0 })}
              className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Owner draw / salary (R / month)</Label>
            <Input
              type="number"
              value={settings.ownerSalary ?? 0}
              onChange={(e) => update({ ownerSalary: parseFloat(e.target.value) || 0 })}
              className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums max-w-[200px]"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Optional. When set, your draw is folded into break-even.
            </p>
          </div>
          <div>
            <Label>Monthly profit target (R)</Label>
            <Input
              type="number"
              value={settings.monthlyProfitTarget}
              onChange={(e) =>
                update({ monthlyProfitTarget: parseFloat(e.target.value) || 0 })
              }
              className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums max-w-[200px]"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Break-even is just surviving — set a target and we&apos;ll show the real number to aim at.
            </p>
          </div>
        </div>
        <Separator />
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Employees</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Each person&apos;s monthly cost adds to break-even. Their hours add to capacity.
            </p>
          </div>
          {!draft && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setDraft({
                  name: "",
                  role: "",
                  monthlyCost: 0,
                  daysPerMonth: 22,
                  hoursPerDay: 8,
                  isActive: true,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add employee
            </Button>
          )}
        </div>

        {settings.employees.length === 0 && !draft && (
          <p className="text-xs text-muted-foreground text-center py-3">
            No employees yet — it&apos;s just you.
          </p>
        )}

        {settings.employees.map((e) => (
          <div
            key={e.id}
            className="rounded-2xl bg-white/55 border border-white/50 p-3 space-y-3"
          >
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-2xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <UserRound className="h-4 w-4" />
              </div>
              <div className="flex-1 grid grid-cols-2 gap-2">
                <Input
                  value={e.name}
                  onChange={(ev) => updateEmployee(e.id, { name: ev.target.value })}
                  placeholder="Name"
                  className="bg-white/70 border-white/50 rounded-xl h-9 text-sm"
                />
                <Input
                  value={e.role}
                  onChange={(ev) => updateEmployee(e.id, { role: ev.target.value })}
                  placeholder="Role (e.g. Barista)"
                  className="bg-white/70 border-white/50 rounded-xl h-9 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => removeEmployee(e.id)}
                className="h-9 w-9 rounded-xl hover:bg-white/70 flex items-center justify-center text-muted-foreground"
                aria-label="Remove"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label className="text-[0.65rem] text-muted-foreground uppercase tracking-wide">
                  R / month
                </Label>
                <Input
                  type="number"
                  value={e.monthlyCost}
                  onChange={(ev) =>
                    updateEmployee(e.id, { monthlyCost: parseFloat(ev.target.value) || 0 })
                  }
                  className="mt-0.5 bg-white/70 border-white/50 rounded-xl h-9 text-sm tabular-nums"
                />
              </div>
              <div>
                <Label className="text-[0.65rem] text-muted-foreground uppercase tracking-wide">
                  Days / month
                </Label>
                <Input
                  type="number"
                  value={e.daysPerMonth}
                  onChange={(ev) =>
                    updateEmployee(e.id, { daysPerMonth: parseInt(ev.target.value) || 0 })
                  }
                  className="mt-0.5 bg-white/70 border-white/50 rounded-xl h-9 text-sm tabular-nums"
                />
              </div>
              <div>
                <Label className="text-[0.65rem] text-muted-foreground uppercase tracking-wide">
                  Hours / day
                </Label>
                <Input
                  type="number"
                  value={e.hoursPerDay}
                  onChange={(ev) =>
                    updateEmployee(e.id, { hoursPerDay: parseInt(ev.target.value) || 0 })
                  }
                  className="mt-0.5 bg-white/70 border-white/50 rounded-xl h-9 text-sm tabular-nums"
                />
              </div>
            </div>
          </div>
        ))}

        {draft && (
          <div className="rounded-2xl bg-primary/5 border border-primary/30 p-3 space-y-3">
            <div className="text-[0.65rem] uppercase tracking-widest text-primary font-semibold">
              New employee
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Name"
                className="bg-white/70 border-white/50 rounded-xl h-9 text-sm"
              />
              <Input
                value={draft.role}
                onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                placeholder="Role (e.g. Production assistant)"
                className="bg-white/70 border-white/50 rounded-xl h-9 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label className="text-[0.65rem] text-muted-foreground uppercase tracking-wide">
                  R / month
                </Label>
                <Input
                  type="number"
                  value={draft.monthlyCost}
                  onChange={(e) =>
                    setDraft({ ...draft, monthlyCost: parseFloat(e.target.value) || 0 })
                  }
                  className="mt-0.5 bg-white/70 border-white/50 rounded-xl h-9 text-sm tabular-nums"
                />
              </div>
              <div>
                <Label className="text-[0.65rem] text-muted-foreground uppercase tracking-wide">
                  Days / month
                </Label>
                <Input
                  type="number"
                  value={draft.daysPerMonth}
                  onChange={(e) =>
                    setDraft({ ...draft, daysPerMonth: parseInt(e.target.value) || 0 })
                  }
                  className="mt-0.5 bg-white/70 border-white/50 rounded-xl h-9 text-sm tabular-nums"
                />
              </div>
              <div>
                <Label className="text-[0.65rem] text-muted-foreground uppercase tracking-wide">
                  Hours / day
                </Label>
                <Input
                  type="number"
                  value={draft.hoursPerDay}
                  onChange={(e) =>
                    setDraft({ ...draft, hoursPerDay: parseInt(e.target.value) || 0 })
                  }
                  className="mt-0.5 bg-white/70 border-white/50 rounded-xl h-9 text-sm tabular-nums"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleAdd}>
                Save
              </Button>
            </div>
          </div>
        )}

        <Button onClick={() => toast.success("Production settings saved.")}>
          Save settings
        </Button>
      </GlassCard>
    </div>
  );
}
