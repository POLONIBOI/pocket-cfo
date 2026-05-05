"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppStore } from "@/lib/store/useAppStore";
import type { IncomeCategory } from "@/lib/data/types";
import { VAT_RATE } from "@/lib/money";

const CATEGORY_LABELS: Record<IncomeCategory, string> = {
  sales: "Sales",
  services: "Services",
  grants: "Grants",
  investments: "Investments",
  other: "Other",
};

export default function NewIncomePage() {
  const router = useRouter();
  const customers = useAppStore((s) => s.seed.customers);
  const addIncome = useAppStore((s) => s.addIncome);

  const [amount, setAmount] = useState<string>("");
  const [category, setCategory] = useState<IncomeCategory>("sales");
  const [date, setDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  const [customerId, setCustomerId] = useState<string>("");
  const [description, setDescription] = useState("");
  const [includeVat, setIncludeVat] = useState(true);

  const parsed = parseFloat(amount) || 0;
  const vatAmount = includeVat ? Math.round((parsed - parsed / (1 + VAT_RATE)) * 100) / 100 : 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (parsed <= 0) {
      toast.error("Enter an amount greater than zero.");
      return;
    }
    const customer = customers.find((c) => c.id === customerId);
    addIncome({
      amount: parsed,
      amountExclVat: includeVat ? Math.round((parsed - vatAmount) * 100) / 100 : parsed,
      vatAmount,
      category,
      description: description || undefined,
      date,
      customerId: customerId || undefined,
      customerName: customer?.name,
      isRecurring: false,
    });
    toast.success("Income logged.");
    router.push("/income");
  }

  return (
    <div className="max-w-xl mx-auto space-y-5 pt-2">
      <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
        <Link href="/income">
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to income
        </Link>
      </Button>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Big amount input — iOS-wallet feel */}
        <GlassCard variant="strong" className="text-center p-8 relative overflow-hidden">
          <div
            className="pointer-events-none absolute -top-10 -right-10 h-60 w-60 rounded-full blur-[90px] opacity-60"
            style={{ background: "#8DE9C2" }}
          />
          <div className="relative">
            <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
              How much came in?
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
            {includeVat && parsed > 0 && (
              <div className="mt-3 text-xs text-muted-foreground">
                includes {parsed === 0 ? "R0" : `R${vatAmount.toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} VAT
              </div>
            )}
          </div>
        </GlassCard>

        <GlassCard className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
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
            <div>
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => v && setCategory(v as IncomeCategory)}>
                <SelectTrigger className="mt-1 bg-white/60 border-white/50 rounded-2xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(CATEGORY_LABELS) as IncomeCategory[]).map((c) => (
                    <SelectItem key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>Customer (optional)</Label>
            <Select value={customerId || "none"} onValueChange={(v) => v && setCustomerId(v === "none" ? "" : v)}>
              <SelectTrigger className="mt-1 bg-white/60 border-white/50 rounded-2xl">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None — walk-in or cash</SelectItem>
                {customers.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="desc">Note (optional)</Label>
            <Textarea
              id="desc"
              placeholder="Saturday market stall, online subscription…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 bg-white/60 border-white/50 rounded-2xl"
            />
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={includeVat}
              onChange={(e) => setIncludeVat(e.target.checked)}
              className="h-4 w-4 rounded"
            />
            This amount includes 15% VAT
          </label>
        </GlassCard>

        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => router.push("/income")}>
            Cancel
          </Button>
          <Button type="submit">Save income</Button>
        </div>
      </form>
    </div>
  );
}
