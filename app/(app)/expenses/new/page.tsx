"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Camera, Check } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppStore } from "@/lib/store/useAppStore";
import type { ExpenseCategory } from "@/lib/data/types";
import { VAT_RATE } from "@/lib/money";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  materials: "Materials",
  labor: "Labour",
  rent: "Rent",
  utilities: "Utilities",
  marketing: "Marketing",
  transport: "Transport",
  equipment: "Equipment",
  professional_fees: "Professional fees",
  stock: "Stock",
  other: "Other",
};

export default function NewExpensePage() {
  const router = useRouter();
  const addExpense = useAppStore((s) => s.addExpense);

  const [amount, setAmount] = useState<string>("");
  const [category, setCategory] = useState<ExpenseCategory>("materials");
  const [date, setDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  const [vendor, setVendor] = useState("");
  const [description, setDescription] = useState("");
  const [hasReceipt, setHasReceipt] = useState(false);
  const [isTaxInvoice, setIsTaxInvoice] = useState(true);

  const parsed = parseFloat(amount) || 0;
  const vatAmount = isTaxInvoice ? Math.round((parsed - parsed / (1 + VAT_RATE)) * 100) / 100 : 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (parsed <= 0) {
      toast.error("Enter an amount greater than zero.");
      return;
    }
    if (!vendor) {
      toast.error("Vendor name required.");
      return;
    }
    addExpense({
      amount: parsed,
      amountExclVat: isTaxInvoice ? Math.round((parsed - vatAmount) * 100) / 100 : parsed,
      vatAmount,
      category,
      description: description || undefined,
      date,
      vendorName: vendor,
      receiptUrl: hasReceipt ? "/mock-receipt.jpg" : undefined,
      hasValidTaxInvoice: isTaxInvoice,
      isTaxDeductible: true,
      deductionPercentage: 100,
      isRecurring: false,
    });
    toast.success("Expense logged.");
    router.push("/expenses");
  }

  return (
    <div className="max-w-xl mx-auto space-y-5 pt-2">
      <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
        <Link href="/expenses">
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to expenses
        </Link>
      </Button>

      <form onSubmit={handleSubmit} className="space-y-5">
        <GlassCard variant="strong" className="text-center p-8 relative overflow-hidden">
          <div
            className="pointer-events-none absolute -top-10 -right-10 h-60 w-60 rounded-full blur-[90px] opacity-60"
            style={{ background: "#FFB4B4" }}
          />
          <div className="relative">
            <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
              How much went out?
            </div>
            <div className="mt-3 inline-flex items-baseline gap-2">
              <span className="text-3xl font-medium text-muted-foreground">R</span>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                autoFocus
                className="bg-transparent outline-none text-6xl font-semibold tracking-tight tabular-nums w-[280px] text-center placeholder:text-foreground/20"
              />
            </div>
            {isTaxInvoice && parsed > 0 && (
              <div className="mt-3 text-xs text-muted-foreground">
                claimable VAT: R{vatAmount.toLocaleString("en-ZA", { minimumFractionDigits: 2 })}
              </div>
            )}
          </div>
        </GlassCard>

        <GlassCard className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="vendor">Vendor / Who did you pay?</Label>
              <Input
                id="vendor"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                placeholder="e.g. Unparallel Trading"
                required
                className="mt-1 bg-white/60 border-white/50 rounded-2xl"
              />
            </div>
            <div>
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 bg-white/60 border-white/50 rounded-2xl"
              />
            </div>
          </div>

          <div>
            <Label>Category</Label>
            <Select value={category} onValueChange={(v) => v && setCategory(v as ExpenseCategory)}>
              <SelectTrigger className="mt-1 bg-white/60 border-white/50 rounded-2xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(CATEGORY_LABELS) as ExpenseCategory[]).map((c) => (
                  <SelectItem key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="desc">Note (optional)</Label>
            <Textarea
              id="desc"
              placeholder="Green coffee beans — Ethiopia 30kg"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 bg-white/60 border-white/50 rounded-2xl"
            />
          </div>

          {/* Receipt capture */}
          <div>
            <Label>Receipt</Label>
            <button
              type="button"
              onClick={() => setHasReceipt(!hasReceipt)}
              className={cn(
                "mt-1 w-full rounded-2xl border-2 border-dashed p-4 flex items-center gap-3 transition-colors",
                hasReceipt
                  ? "border-primary bg-primary/5"
                  : "border-white/60 bg-white/40 hover:bg-white/60",
              )}
            >
              <div
                className={cn(
                  "h-10 w-10 rounded-2xl flex items-center justify-center shrink-0",
                  hasReceipt
                    ? "bg-primary text-primary-foreground"
                    : "bg-white/70 text-muted-foreground",
                )}
              >
                {hasReceipt ? <Check className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
              </div>
              <div className="text-left">
                <div className="text-sm font-medium">
                  {hasReceipt ? "Receipt attached" : "Attach receipt photo"}
                </div>
                <div className="text-xs text-muted-foreground">
                  {hasReceipt
                    ? "Demo: a mock image is attached. Tap to remove."
                    : "Snap a photo — SARS wants proof for expenses over R50."}
                </div>
              </div>
            </button>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={isTaxInvoice}
              onChange={(e) => setIsTaxInvoice(e.target.checked)}
              className="h-4 w-4 rounded"
            />
            I have a valid tax invoice for this (can claim VAT)
          </label>
        </GlassCard>

        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => router.push("/expenses")}>
            Cancel
          </Button>
          <Button type="submit">Save expense</Button>
        </div>
      </form>
    </div>
  );
}
