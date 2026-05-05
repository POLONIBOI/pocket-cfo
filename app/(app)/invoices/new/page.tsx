"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

import { GlassCard } from "@/components/glass/GlassCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { InvoicePreview } from "@/components/invoices/InvoicePreview";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR, VAT_RATE } from "@/lib/money";
import type { Invoice, InvoiceItem } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const STEPS = [
  { key: "customer", label: "Customer" },
  { key: "items", label: "Items" },
  { key: "review", label: "Review & send" },
] as const;

type StepKey = (typeof STEPS)[number]["key"];

type DraftLineItem = {
  description: string;
  quantity: number;
  unitPrice: number;
  unit?: string;
};

export default function NewInvoicePage() {
  const router = useRouter();
  const customers = useAppStore((s) => s.seed.customers);
  const business = useAppStore((s) => s.seed.business);
  const invoicesCount = useAppStore((s) => s.seed.invoices.length);
  const createInvoice = useAppStore((s) => s.createInvoice);

  const [step, setStep] = useState<StepKey>("customer");
  const [customerId, setCustomerId] = useState<string>("");
  const [dueInDays, setDueInDays] = useState<number>(business.defaultPaymentTerms);
  const [items, setItems] = useState<DraftLineItem[]>([
    { description: "", quantity: 1, unitPrice: 0 },
  ]);
  const [vatEnabled, setVatEnabled] = useState(true);
  const [notes, setNotes] = useState("Thank you for keeping local coffee brewing.");

  const customer = customers.find((c) => c.id === customerId);

  const subtotal = useMemo(
    () => items.reduce((a, it) => a + it.quantity * it.unitPrice, 0),
    [items],
  );
  const vatAmount = vatEnabled ? Math.round(subtotal * VAT_RATE * 100) / 100 : 0;
  const total = subtotal + vatAmount;

  const stepIndex = STEPS.findIndex((s) => s.key === step);
  const canNext =
    (step === "customer" && !!customerId) ||
    (step === "items" && items.length > 0 && subtotal > 0) ||
    step === "review";

  function updateItem(i: number, patch: Partial<DraftLineItem>) {
    setItems((arr) => arr.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  }

  function addItem() {
    setItems((arr) => [...arr, { description: "", quantity: 1, unitPrice: 0 }]);
  }

  function removeItem(i: number) {
    setItems((arr) => (arr.length === 1 ? arr : arr.filter((_, idx) => idx !== i)));
  }

  function handleCreate(send: boolean) {
    if (!customer) return;
    const now = new Date();
    const dueDate = new Date(now.getTime() + dueInDays * 86400000);
    const invoiceNumber = `${business.invoicePrefix}-2026-${String(290 + invoicesCount).padStart(4, "0")}`;

    const builtItems: InvoiceItem[] = items.map((it, i) => ({
      id: `tmp-${i}`,
      invoiceId: "",
      description: it.description,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      unit: it.unit,
      lineTotal: Math.round(it.quantity * it.unitPrice * 100) / 100,
      sortOrder: i,
    }));

    const draft: Omit<Invoice, "id" | "businessId" | "createdAt" | "amountDue"> = {
      customerId: customer.id,
      invoiceNumber,
      issueDate: now.toISOString().slice(0, 10),
      dueDate: dueDate.toISOString().slice(0, 10),
      status: send ? "sent" : "draft",
      subtotal,
      vatRate: vatEnabled ? VAT_RATE * 100 : 0,
      vatAmount,
      discountAmount: 0,
      total,
      amountPaid: 0,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      customerAddress: [customer.address, customer.city].filter(Boolean).join(", "),
      customerVatNumber: customer.vatNumber,
      notes,
      footerNote: "Thank you for keeping local coffee brewing.",
      items: builtItems,
      sentAt: send ? now.toISOString() : undefined,
      sendMethod: send ? "email" : undefined,
    };

    const created = createInvoice(draft);
    toast.success(send ? "Invoice sent via email." : "Invoice saved as draft.");
    router.push(`/invoices/${created.id}`);
  }

  return (
    <div className="space-y-5 pt-2">
      {/* Back + stepper */}
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
          <Link href="/invoices">
            <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to invoices
          </Link>
        </Button>

        {/* Animated stepper */}
        <div className="flex items-center gap-1 rounded-2xl bg-white/60 border border-white/60 p-1">
          {STEPS.map((s, i) => {
            const active = step === s.key;
            const done = i < stepIndex;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => (i <= stepIndex || canNext ? setStep(s.key) : undefined)}
                className={cn(
                  "relative inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors",
                  active && "text-primary-foreground",
                  !active && !done && "text-muted-foreground hover:text-foreground",
                  done && "text-primary",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="stepper-pill"
                    className="absolute inset-0 rounded-xl bg-primary"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <span
                    className={cn(
                      "h-5 w-5 rounded-full text-[0.68rem] font-semibold inline-flex items-center justify-center",
                      active ? "bg-white/20 text-primary-foreground" : done ? "bg-primary/15" : "bg-white/70",
                    )}
                  >
                    {done ? <Check className="h-3 w-3" /> : i + 1}
                  </span>
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 space-y-4">
          {step === "customer" && (
            <GlassCard className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold">Who is this invoice for?</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pick a customer — their details populate automatically.
                </p>
              </div>
              <div className="space-y-3">
                {customers.map((c) => {
                  const selected = c.id === customerId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCustomerId(c.id)}
                      className={cn(
                        "w-full text-left rounded-2xl border p-3 transition-all",
                        selected
                          ? "bg-primary/10 border-primary/40 shadow-[0_0_0_1px_rgba(14,159,110,0.25)_inset]"
                          : "bg-white/55 border-white/50 hover:bg-white/75",
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{c.name}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            {c.companyName ?? "—"} · {c.city ?? ""}
                          </div>
                        </div>
                        <div className="text-right text-[0.7rem] text-muted-foreground">
                          {c.invoiceCount} invoice{c.invoiceCount === 1 ? "" : "s"}
                          <div>{fmtZAR(c.totalInvoiced)} lifetime</div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/40">
                <div>
                  <Label htmlFor="due">Payment terms (days)</Label>
                  <Input
                    id="due"
                    type="number"
                    min={0}
                    max={90}
                    value={dueInDays}
                    onChange={(e) => setDueInDays(parseInt(e.target.value || "0", 10))}
                    className="mt-1 bg-white/60 border-white/50 rounded-2xl"
                  />
                </div>
              </div>
            </GlassCard>
          )}

          {step === "items" && (
            <GlassCard className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold">What are you billing for?</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Add line items. Amounts are VAT-exclusive.
                </p>
              </div>
              <ul className="space-y-2">
                {items.map((it, i) => (
                  <li
                    key={i}
                    className="rounded-2xl bg-white/55 border border-white/50 p-3 space-y-2"
                  >
                    <div className="flex items-start gap-2">
                      <div className="flex-1">
                        <Input
                          placeholder="Description (e.g. House Blend 1kg)"
                          value={it.description}
                          onChange={(e) => updateItem(i, { description: e.target.value })}
                          className="bg-white/70 border-white/50 rounded-xl"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => removeItem(i)}
                        className="mt-1 shrink-0"
                        aria-label="Remove line"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <Label className="text-[0.7rem] text-muted-foreground">Qty</Label>
                        <Input
                          type="number"
                          min={0}
                          step={0.5}
                          value={it.quantity}
                          onChange={(e) => updateItem(i, { quantity: parseFloat(e.target.value) || 0 })}
                          className="bg-white/70 border-white/50 rounded-xl tabular-nums"
                        />
                      </div>
                      <div>
                        <Label className="text-[0.7rem] text-muted-foreground">Unit price (R)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={it.unitPrice}
                          onChange={(e) => updateItem(i, { unitPrice: parseFloat(e.target.value) || 0 })}
                          className="bg-white/70 border-white/50 rounded-xl tabular-nums"
                        />
                      </div>
                      <div>
                        <Label className="text-[0.7rem] text-muted-foreground">Line total</Label>
                        <div className="h-10 rounded-xl bg-white/40 border border-white/40 px-3 flex items-center text-sm font-medium tabular-nums">
                          {fmtZAR(it.quantity * it.unitPrice)}
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="h-3.5 w-3.5" /> Add line item
              </Button>

              <div className="pt-3 border-t border-white/40 flex items-center justify-between">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <Checkbox
                    checked={vatEnabled}
                    onCheckedChange={(v) => setVatEnabled(v === true)}
                  />
                  <span className="text-sm font-medium">
                    Add 15% VAT{vatEnabled && <span className="text-primary"> · {fmtZAR(vatAmount)}</span>}
                  </span>
                </label>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">Total due</div>
                  <div className="text-2xl font-semibold tabular-nums">{fmtZAR(total)}</div>
                </div>
              </div>
            </GlassCard>
          )}

          {step === "review" && (
            <GlassCard className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold">Ready to send?</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Preview is on the right. Add a note or leave as-is.
                </p>
              </div>
              <div>
                <Label htmlFor="notes">Notes to customer (optional)</Label>
                <Textarea
                  id="notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 bg-white/60 border-white/50 rounded-2xl"
                />
              </div>
              <Select value="email" disabled>
                <SelectTrigger className="w-full bg-white/60 border-white/50 rounded-2xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Send via Email</SelectItem>
                </SelectContent>
              </Select>
              <div className="pt-3 border-t border-white/40 flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => handleCreate(false)}>
                  Save as draft
                </Button>
                <Button className="flex-1" onClick={() => handleCreate(true)}>
                  Send invoice
                </Button>
              </div>
            </GlassCard>
          )}

          {/* Step navigation */}
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              disabled={stepIndex === 0}
              onClick={() => setStep(STEPS[Math.max(0, stepIndex - 1)].key)}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </Button>
            {step !== "review" && (
              <Button
                size="sm"
                disabled={!canNext}
                onClick={() => setStep(STEPS[stepIndex + 1].key)}
              >
                Next <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Live preview */}
        <div className="lg:col-span-2">
          <GlassCard variant="strong" padded={false} className="p-3 sticky top-24">
            <div className="text-[0.7rem] text-muted-foreground uppercase tracking-widest font-medium mb-2 px-2">
              Live preview
            </div>
            <div className="scale-[0.8] origin-top-left -mt-2 -mb-24" style={{ width: "125%" }}>
              <InvoicePreview
                business={business}
                invoice={{
                  id: "draft",
                  businessId: business.id,
                  invoiceNumber: `${business.invoicePrefix}-2026-${String(290 + invoicesCount).padStart(4, "0")}`,
                  issueDate: new Date().toISOString().slice(0, 10),
                  dueDate: new Date(Date.now() + dueInDays * 86400000).toISOString().slice(0, 10),
                  status: "draft",
                  subtotal,
                  vatRate: vatEnabled ? VAT_RATE * 100 : 0,
                  vatAmount,
                  discountAmount: 0,
                  total,
                  amountPaid: 0,
                  amountDue: total,
                  customerName: customer?.name ?? "Customer name",
                  customerEmail: customer?.email,
                  customerPhone: customer?.phone,
                  customerAddress: customer ? [customer.address, customer.city].filter(Boolean).join(", ") : "",
                  customerVatNumber: customer?.vatNumber,
                  notes,
                  footerNote: "Thank you for keeping local coffee brewing.",
                  items: items.map((it, i) => ({
                    id: `d-${i}`,
                    invoiceId: "draft",
                    description: it.description || "Line item",
                    quantity: it.quantity,
                    unitPrice: it.unitPrice,
                    unit: it.unit,
                    lineTotal: Math.round(it.quantity * it.unitPrice * 100) / 100,
                    sortOrder: i,
                  })),
                  createdAt: new Date().toISOString(),
                }}
              />
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
