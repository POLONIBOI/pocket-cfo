"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import { cn } from "@/lib/utils";
import type {
  Employee,
  FixedCostLine,
  VatStatus,
} from "@/lib/data/types";

const INDUSTRIES = [
  "Food & Beverage",
  "Fashion & Textiles",
  "Ceramics / Craft",
  "Design & Print",
  "Photography / Media",
  "Home & Body",
  "Services",
  "Other",
];

const STEPS = [
  { key: "welcome", label: "Welcome" },
  { key: "business", label: "Your business" },
  { key: "tax", label: "Tax" },
  { key: "fixed", label: "Fixed costs" },
  { key: "people", label: "People" },
  { key: "product", label: "First product" },
  { key: "goals", label: "Goals" },
  { key: "incubator", label: "Incubator" },
] as const;

type StepKey = (typeof STEPS)[number]["key"];

export default function SetupPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isFirstRun = searchParams.get("firstRun") === "1";

  const business = useAppStore((s) => s.seed.business);
  const taxSettings = useAppStore((s) => s.seed.taxSettings);
  const fixedCosts = useAppStore((s) => s.seed.fixedCosts);
  const productionSettings = useAppStore((s) => s.seed.productionSettings);
  const profile = useAppStore((s) => s.seed.profile);
  const incubator = useAppStore((s) => s.seed.incubator);

  const updateBusiness = useAppStore((s) => s.updateBusiness);
  const updateTaxSettings = useAppStore((s) => s.updateTaxSettings);
  const updateProductionSettings = useAppStore((s) => s.updateProductionSettings);
  const addFixedCost = useAppStore((s) => s.addFixedCost);
  const updateFixedCost = useAppStore((s) => s.updateFixedCost);
  const deleteFixedCost = useAppStore((s) => s.deleteFixedCost);
  const addEmployee = useAppStore((s) => s.addEmployee);
  const updateEmployee = useAppStore((s) => s.updateEmployee);
  const removeEmployee = useAppStore((s) => s.removeEmployee);
  const createProduct = useAppStore((s) => s.createProduct);
  const setOnboardingCompleted = useAppStore((s) => s.setOnboardingCompleted);

  const [step, setStep] = useState<StepKey>("welcome");
  const idx = STEPS.findIndex((s) => s.key === step);

  // Local form state for the new-product step (only saved on Add)
  const [productDraft, setProductDraft] = useState({
    name: "",
    materials: "",
    labourMinutes: "",
    packaging: "",
    retail: "",
  });

  function next() {
    const i = STEPS.findIndex((s) => s.key === step);
    if (i < STEPS.length - 1) setStep(STEPS[i + 1].key);
  }
  function back() {
    const i = STEPS.findIndex((s) => s.key === step);
    if (i > 0) setStep(STEPS[i - 1].key);
  }

  function finish() {
    setOnboardingCompleted(true);
    toast.success(isFirstRun ? "You're set up. Welcome." : "Setup updated.");
    router.replace("/dashboard");
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5 pt-2">
      {/* Header + progress */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            {isFirstRun ? "Welcome — let's get set up" : "Setup & business"}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isFirstRun
              ? "Two minutes to set up. Skip anything you'd like to do later."
              : "Update anything below — your dashboard, calculator and AI all use these."}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {STEPS.map((s, i) => (
            <button
              key={s.key}
              onClick={() => setStep(s.key)}
              className={cn(
                "h-1.5 rounded-full transition-all hover:opacity-80",
                i < idx && "bg-primary w-3",
                i === idx && "bg-primary w-8",
                i > idx && "bg-foreground/15 w-3",
              )}
              aria-label={s.label}
            />
          ))}
        </div>
      </div>

      {/* Step body */}
      <GlassCard variant="strong" className="p-6 space-y-5">
        {step === "welcome" && (
          <div className="text-center space-y-5 py-3">
            <div className="mx-auto h-14 w-14 rounded-3xl bg-primary/15 text-primary flex items-center justify-center">
              <Sparkles className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xl font-semibold tracking-tight">
                {isFirstRun ? "Welcome to Pocket CFO" : "Edit your setup"}
              </h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Tell us a bit about your business. Your AI Pocket CFO uses this to
                answer questions, suggest prices, and flag what needs your
                attention.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 max-w-md mx-auto pt-2 text-left">
              <FeatureBullet
                title="Costing & pricing"
                sub="Materials, labour, packaging — true cost per unit."
              />
              <FeatureBullet
                title="Break-even"
                sub="Fixed costs vs. sales. What do you need to sell?"
              />
              <FeatureBullet
                title="Pocket CFO chat"
                sub="Ask anything. Log expenses by typing. Scan receipts."
              />
            </div>
          </div>
        )}

        {step === "business" && (
          <div className="space-y-4">
            <StepHeader
              title="Tell us about your business"
              sub="We use this on invoices, reports and your AI's context."
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label htmlFor="biz-name">Business name</Label>
                <Input
                  id="biz-name"
                  value={business.name}
                  onChange={(e) => updateBusiness({ name: e.target.value })}
                  placeholder="Salt River Coffee Roastery"
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl h-11"
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="biz-trading">Trading name (optional)</Label>
                <Input
                  id="biz-trading"
                  value={business.tradingName ?? ""}
                  onChange={(e) => updateBusiness({ tradingName: e.target.value })}
                  placeholder="Salt River Coffee"
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl h-11"
                />
              </div>
              <div>
                <Label htmlFor="biz-city">City</Label>
                <Input
                  id="biz-city"
                  value={business.city ?? ""}
                  onChange={(e) => updateBusiness({ city: e.target.value })}
                  placeholder="Cape Town"
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl h-11"
                />
              </div>
              <div>
                <Label htmlFor="biz-province">Province</Label>
                <Input
                  id="biz-province"
                  value={business.province ?? ""}
                  onChange={(e) => updateBusiness({ province: e.target.value })}
                  placeholder="Western Cape"
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl h-11"
                />
              </div>
              <div className="col-span-2">
                <Label>What do you make or do?</Label>
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {INDUSTRIES.map((ind) => {
                    const active = business.industry === ind;
                    return (
                      <button
                        key={ind}
                        type="button"
                        onClick={() => updateBusiness({ industry: ind })}
                        className={cn(
                          "rounded-2xl border px-3 py-2 text-sm transition-colors",
                          active
                            ? "bg-primary/10 border-primary/40 text-primary font-medium"
                            : "bg-white/60 border-white/50 hover:bg-white/80",
                        )}
                      >
                        {ind}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="col-span-2">
                <Label htmlFor="biz-desc">A line about it (optional)</Label>
                <Textarea
                  id="biz-desc"
                  rows={2}
                  value={business.description ?? ""}
                  onChange={(e) =>
                    updateBusiness({ description: e.target.value })
                  }
                  placeholder="Small-batch specialty coffee roastery, supplying Cape Town cafés."
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl"
                />
              </div>
            </div>
          </div>
        )}

        {step === "tax" && (
          <div className="space-y-4">
            <StepHeader
              title="Tax & SARS"
              sub="Set this once. Pocket CFO tracks your VAT-threshold progress and reminds you on submission dates."
            />
            <div className="grid grid-cols-1 gap-2">
              {(
                [
                  {
                    key: "not_registered",
                    title: "Not VAT-registered",
                    sub: "Under the R1m threshold, or not registered yet.",
                  },
                  {
                    key: "voluntary",
                    title: "Voluntary VAT",
                    sub: "Registered before hitting R1m — claims input VAT.",
                  },
                  {
                    key: "mandatory",
                    title: "Mandatory VAT",
                    sub: "Past R1m turnover — registered and submitting.",
                  },
                ] as Array<{ key: VatStatus; title: string; sub: string }>
              ).map((opt) => {
                const active = taxSettings.vatStatus === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => updateTaxSettings({ vatStatus: opt.key })}
                    className={cn(
                      "flex items-start gap-3 rounded-2xl border px-3 py-3 text-left transition-colors",
                      active
                        ? "bg-primary/10 border-primary/40"
                        : "bg-white/60 border-white/50 hover:bg-white/80",
                    )}
                  >
                    <div
                      className={cn(
                        "h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5",
                        active ? "bg-primary border-primary" : "border-muted-foreground/40",
                      )}
                    >
                      {active && <Check className="h-3 w-3 text-primary-foreground" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">{opt.title}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {opt.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            {taxSettings.vatStatus !== "not_registered" && (
              <div>
                <Label htmlFor="vat-num">VAT number</Label>
                <Input
                  id="vat-num"
                  value={taxSettings.vatNumber ?? ""}
                  onChange={(e) =>
                    updateTaxSettings({ vatNumber: e.target.value })
                  }
                  placeholder="4XXXXXXXXX"
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl h-11 max-w-xs tabular-nums"
                />
              </div>
            )}
          </div>
        )}

        {step === "fixed" && (
          <div className="space-y-4">
            <StepHeader
              title="Monthly fixed costs"
              sub="Rent, utilities, software, anything you pay each month regardless of sales. We use these to compute your break-even."
            />
            <FixedCostEditor
              fixedCosts={fixedCosts}
              addFixedCost={addFixedCost}
              updateFixedCost={updateFixedCost}
              deleteFixedCost={deleteFixedCost}
            />
            <div className="text-xs text-muted-foreground">
              Total active:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {fmtZAR(
                  fixedCosts.filter((f) => f.isActive).reduce((a, f) => a + f.monthlyAmount, 0),
                )}
                /mo
              </span>
            </div>
          </div>
        )}

        {step === "people" && (
          <div className="space-y-5">
            <StepHeader
              title="You & your team"
              sub="Hours determine capacity. Monthly costs (yours and your team's) feed into break-even."
            />
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Working days / month</Label>
                <Input
                  type="number"
                  value={productionSettings.workingDaysPerMonth}
                  onChange={(e) =>
                    updateProductionSettings({
                      workingDaysPerMonth: parseInt(e.target.value) || 0,
                    })
                  }
                  className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
                />
              </div>
              <div>
                <Label>Your hours / day</Label>
                <Input
                  type="number"
                  value={productionSettings.ownerHoursPerDay}
                  onChange={(e) =>
                    updateProductionSettings({
                      ownerHoursPerDay: parseInt(e.target.value) || 0,
                    })
                  }
                  className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
                />
              </div>
              <div>
                <Label>Hourly rate (R)</Label>
                <Input
                  type="number"
                  value={productionSettings.defaultHourlyRate}
                  onChange={(e) =>
                    updateProductionSettings({
                      defaultHourlyRate: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
                />
              </div>
            </div>
            <div>
              <Label>Owner draw / salary (R / month, optional)</Label>
              <Input
                type="number"
                value={productionSettings.ownerSalary ?? 0}
                onChange={(e) =>
                  updateProductionSettings({
                    ownerSalary: parseFloat(e.target.value) || 0,
                  })
                }
                className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums max-w-[220px]"
              />
            </div>
            <Separator />
            <EmployeeEditor
              employees={productionSettings.employees}
              addEmployee={addEmployee}
              updateEmployee={updateEmployee}
              removeEmployee={removeEmployee}
            />
          </div>
        )}

        {step === "product" && (
          <div className="space-y-4">
            <StepHeader
              title="Your first product"
              sub="Optional — add one product so we can show real numbers on your dashboard. You can always add more later."
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label htmlFor="p-name">Product name</Label>
                <Input
                  id="p-name"
                  value={productDraft.name}
                  onChange={(e) =>
                    setProductDraft({ ...productDraft, name: e.target.value })
                  }
                  placeholder="Lavender soap — 100g"
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl h-11"
                />
              </div>
              <div>
                <Label htmlFor="p-mat">Materials cost (R)</Label>
                <Input
                  id="p-mat"
                  type="number"
                  step="0.01"
                  value={productDraft.materials}
                  onChange={(e) =>
                    setProductDraft({ ...productDraft, materials: e.target.value })
                  }
                  placeholder="45.00"
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl tabular-nums"
                />
              </div>
              <div>
                <Label htmlFor="p-lab">Labour (minutes)</Label>
                <Input
                  id="p-lab"
                  type="number"
                  value={productDraft.labourMinutes}
                  onChange={(e) =>
                    setProductDraft({
                      ...productDraft,
                      labourMinutes: e.target.value,
                    })
                  }
                  placeholder="12"
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl tabular-nums"
                />
              </div>
              <div>
                <Label htmlFor="p-pack">Packaging (R)</Label>
                <Input
                  id="p-pack"
                  type="number"
                  step="0.01"
                  value={productDraft.packaging}
                  onChange={(e) =>
                    setProductDraft({ ...productDraft, packaging: e.target.value })
                  }
                  placeholder="8.00"
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl tabular-nums"
                />
              </div>
              <div>
                <Label htmlFor="p-retail">Retail price (R)</Label>
                <Input
                  id="p-retail"
                  type="number"
                  step="0.01"
                  value={productDraft.retail}
                  onChange={(e) =>
                    setProductDraft({ ...productDraft, retail: e.target.value })
                  }
                  placeholder="120.00"
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl tabular-nums"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  if (!productDraft.name) {
                    toast.error("Give the product a name first.");
                    return;
                  }
                  const matsR = parseFloat(productDraft.materials) || 0;
                  const mins = parseInt(productDraft.labourMinutes) || 0;
                  const pack = parseFloat(productDraft.packaging) || 0;
                  const retail = parseFloat(productDraft.retail) || 0;
                  createProduct({
                    name: productDraft.name,
                    sku: productDraft.name
                      .toUpperCase()
                      .replace(/[^A-Z0-9]+/g, "-")
                      .slice(0, 12),
                    description: "Added during setup.",
                    category: "Uncategorised",
                    imageColor: "lavender",
                    materials:
                      matsR > 0
                        ? [
                            {
                              id: "m1",
                              name: "Materials",
                              quantity: 1,
                              unit: "unit",
                              unitPrice: matsR,
                            },
                          ]
                        : [],
                    labourTasks:
                      mins > 0
                        ? [
                            {
                              id: "l1",
                              name: "Production",
                              timeMinutes: mins,
                              hourlyRate: productionSettings.defaultHourlyRate,
                            },
                          ]
                        : [],
                    packaging:
                      pack > 0
                        ? [
                            {
                              id: "p1",
                              name: "Packaging",
                              quantity: 1,
                              unit: "unit",
                              unitPrice: pack,
                            },
                          ]
                        : [],
                    otherCosts: [],
                    retailPrice: retail,
                    unitsSoldLast30Days: 0,
                    isActive: true,
                  });
                  toast.success(`${productDraft.name} added.`);
                  setProductDraft({
                    name: "",
                    materials: "",
                    labourMinutes: "",
                    packaging: "",
                    retail: "",
                  });
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Add this product
              </Button>
            </div>
          </div>
        )}

        {step === "goals" && (
          <div className="space-y-4">
            <StepHeader
              title="Your goals"
              sub="Break-even keeps you alive — these tell Pocket CFO what 'thriving' looks like."
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Monthly profit target (R)</Label>
                <Input
                  type="number"
                  value={productionSettings.monthlyProfitTarget}
                  onChange={(e) =>
                    updateProductionSettings({
                      monthlyProfitTarget: parseFloat(e.target.value) || 0,
                    })
                  }
                  placeholder="8000"
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl h-11 tabular-nums"
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Tip: aim a little high. Pocket CFO will tell you exactly how many
              units you need to sell to clear it.
            </p>
          </div>
        )}

        {step === "incubator" && (
          <div className="space-y-4">
            <StepHeader
              title="Connected to an incubator?"
              sub="If yes, your programme manager sees high-level summaries — only what you choose to share."
            />
            <div className="rounded-2xl border border-white/50 bg-white/60 p-4">
              <div className="flex items-start gap-3">
                <Sparkles className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold">
                    {incubator.organizationName}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {incubator.programName} ·{" "}
                    {incubator.isActive ? "Connected" : "Not connected"}
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                    Currently sharing: revenue summary, expense summary, profit
                    summary, invoice count. Detailed transactions stay private.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push("/incubator")}
                >
                  Manage
                </Button>
              </div>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Nav */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" disabled={idx === 0} onClick={back}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <div className="text-xs text-muted-foreground tabular-nums">
          Step {idx + 1} of {STEPS.length}
        </div>
        {idx < STEPS.length - 1 ? (
          <Button onClick={next}>
            Next <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={finish}>
            {profile.onboardingCompleted ? "Save & close" : "Take me in"}{" "}
            <ArrowRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

function StepHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
      <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
    </div>
  );
}

function FeatureBullet({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-white/55 border border-white/50 p-3">
      <div className="text-[0.72rem] font-semibold">{title}</div>
      <div className="text-[0.65rem] text-muted-foreground mt-0.5 leading-snug">
        {sub}
      </div>
    </div>
  );
}

function FixedCostEditor({
  fixedCosts,
  addFixedCost,
  updateFixedCost,
  deleteFixedCost,
}: {
  fixedCosts: FixedCostLine[];
  addFixedCost: (f: Omit<FixedCostLine, "id">) => FixedCostLine;
  updateFixedCost: (id: string, patch: Partial<FixedCostLine>) => void;
  deleteFixedCost: (id: string) => void;
}) {
  return (
    <div className="space-y-2">
      {fixedCosts.length === 0 && (
        <p className="text-xs text-muted-foreground py-2">
          No fixed costs yet — add your first one.
        </p>
      )}
      {fixedCosts.map((fc) => (
        <div
          key={fc.id}
          className="flex items-center gap-2 rounded-2xl bg-white/55 border border-white/50 px-3 py-2"
        >
          <Input
            value={fc.name}
            onChange={(e) => updateFixedCost(fc.id, { name: e.target.value })}
            className="flex-1 bg-white/70 border-white/50 rounded-xl h-9 text-sm"
          />
          <span className="text-muted-foreground text-sm">R</span>
          <Input
            type="number"
            value={fc.monthlyAmount}
            onChange={(e) =>
              updateFixedCost(fc.id, {
                monthlyAmount: parseFloat(e.target.value) || 0,
              })
            }
            className="w-28 bg-white/70 border-white/50 rounded-xl h-9 text-sm tabular-nums"
          />
          <button
            type="button"
            onClick={() => deleteFixedCost(fc.id)}
            className="h-9 w-9 rounded-xl hover:bg-white/70 flex items-center justify-center text-muted-foreground"
            aria-label="Remove"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() =>
          addFixedCost({
            name: "",
            category: "other",
            monthlyAmount: 0,
            isActive: true,
          })
        }
      >
        <Plus className="h-3.5 w-3.5" /> Add a fixed cost
      </Button>
    </div>
  );
}

function EmployeeEditor({
  employees,
  addEmployee,
  updateEmployee,
  removeEmployee,
}: {
  employees: Employee[];
  addEmployee: (e: Omit<Employee, "id">) => Employee;
  updateEmployee: (id: string, patch: Partial<Employee>) => void;
  removeEmployee: (id: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold">Employees</h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            Wages add to break-even; their hours add to capacity.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            addEmployee({
              name: "",
              role: "",
              monthlyCost: 0,
              daysPerMonth: 22,
              hoursPerDay: 8,
              isActive: true,
            })
          }
        >
          <Plus className="h-3.5 w-3.5" /> Add
        </Button>
      </div>
      {employees.length === 0 && (
        <p className="text-xs text-muted-foreground text-center py-2">
          No employees yet — it&apos;s just you.
        </p>
      )}
      {employees.map((e) => (
        <div
          key={e.id}
          className="rounded-2xl bg-white/55 border border-white/50 p-3 space-y-2"
        >
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-2xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <UserRound className="h-4 w-4" />
            </div>
            <Input
              value={e.name}
              onChange={(ev) => updateEmployee(e.id, { name: ev.target.value })}
              placeholder="Name"
              className="bg-white/70 border-white/50 rounded-xl h-9 text-sm"
            />
            <Input
              value={e.role}
              onChange={(ev) => updateEmployee(e.id, { role: ev.target.value })}
              placeholder="Role"
              className="bg-white/70 border-white/50 rounded-xl h-9 text-sm"
            />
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
            <Input
              type="number"
              value={e.monthlyCost}
              onChange={(ev) =>
                updateEmployee(e.id, {
                  monthlyCost: parseFloat(ev.target.value) || 0,
                })
              }
              placeholder="R / month"
              className="bg-white/70 border-white/50 rounded-xl h-9 text-sm tabular-nums"
            />
            <Input
              type="number"
              value={e.daysPerMonth}
              onChange={(ev) =>
                updateEmployee(e.id, {
                  daysPerMonth: parseInt(ev.target.value) || 0,
                })
              }
              placeholder="Days / mo"
              className="bg-white/70 border-white/50 rounded-xl h-9 text-sm tabular-nums"
            />
            <Input
              type="number"
              value={e.hoursPerDay}
              onChange={(ev) =>
                updateEmployee(e.id, {
                  hoursPerDay: parseInt(ev.target.value) || 0,
                })
              }
              placeholder="Hrs / day"
              className="bg-white/70 border-white/50 rounded-xl h-9 text-sm tabular-nums"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
