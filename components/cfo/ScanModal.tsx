"use client";

import { useRef, useState } from "react";
import { Camera, Check, Loader2, ScanLine, Upload } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR, VAT_RATE } from "@/lib/money";
import type { ExpenseCategory } from "@/lib/data/types";
import { cn } from "@/lib/utils";

type ScanState = "idle" | "scanning" | "review" | "saving";
type Confidence = "low" | "medium" | "high";

interface Extraction {
  vendor: string;
  amount: number;
  vatAmount: number;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
  description: string;
  confidence: Confidence;
}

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

// Hard-coded demo extraction. In production this would come from Claude vision.
function demoExtraction(): Extraction {
  return {
    vendor: "Sasol Petroport — N1",
    amount: 824.3,
    vatAmount: Math.round((824.3 - 824.3 / (1 + VAT_RATE)) * 100) / 100,
    date: format(new Date(), "yyyy-MM-dd"),
    category: "transport",
    description: "Fuel — 36 litres @ R22.90/L",
    confidence: "high",
  };
}

export function ScanModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [state, setState] = useState<ScanState>("idle");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [extraction, setExtraction] = useState<Extraction | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const addExpense = useAppStore((s) => s.addExpense);

  function reset() {
    setState("idle");
    setImagePreview(null);
    setExtraction(null);
  }

  function handleFile(file: File) {
    const url = URL.createObjectURL(file);
    setImagePreview(url);
    runScan();
  }

  function runScan() {
    setState("scanning");
    // Stubbed delay to mimic an OCR call.
    setTimeout(() => {
      setExtraction(demoExtraction());
      setState("review");
    }, 1400);
  }

  function save() {
    if (!extraction) return;
    setState("saving");
    addExpense({
      amount: extraction.amount,
      amountExclVat:
        Math.round((extraction.amount - extraction.vatAmount) * 100) / 100,
      vatAmount: extraction.vatAmount,
      category: extraction.category,
      description: extraction.description,
      date: extraction.date,
      vendorName: extraction.vendor,
      receiptUrl: imagePreview ?? undefined,
      hasValidTaxInvoice: extraction.vatAmount > 0,
      isTaxDeductible: true,
      deductionPercentage: 100,
      isRecurring: false,
    });
    toast.success("Expense logged from receipt.");
    onOpenChange(false);
    setTimeout(reset, 200);
  }

  function patch<K extends keyof Extraction>(key: K, value: Extraction[K]) {
    setExtraction((e) => (e ? { ...e, [key]: value } : e));
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) setTimeout(reset, 200);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogTitle className="flex items-center gap-2">
          <ScanLine className="h-4 w-4 text-primary" />
          Scan receipt
        </DialogTitle>

        {state === "idle" && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Take a photo or upload a receipt — we&apos;ll pull out vendor, amount,
              VAT and date. Review before saving.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-2xl bg-white/55 border border-white/50 p-4 text-left hover:bg-white/75 transition-colors"
              >
                <Camera className="h-5 w-5 text-primary mb-2" />
                <div className="text-sm font-semibold">Take a photo</div>
                <div className="text-[0.7rem] text-muted-foreground mt-0.5">
                  Opens your camera on mobile.
                </div>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-2xl bg-white/55 border border-white/50 p-4 text-left hover:bg-white/75 transition-colors"
              >
                <Upload className="h-5 w-5 text-primary mb-2" />
                <div className="text-sm font-semibold">Upload an image</div>
                <div className="text-[0.7rem] text-muted-foreground mt-0.5">
                  PNG, JPG or HEIC.
                </div>
              </button>
            </div>
            <div className="rounded-xl bg-accent/10 border border-accent/20 p-3 text-[0.7rem] text-foreground/80">
              <strong>Demo mode:</strong> the OCR is stubbed. Click either tile (or
              skip below) to see the extracted-data flow.
            </div>
            <Button variant="outline" className="w-full" onClick={runScan}>
              Skip — use demo receipt
            </Button>
          </div>
        )}

        {state === "scanning" && (
          <div className="py-8 flex flex-col items-center gap-3 text-center">
            <Loader2 className="h-8 w-8 text-primary animate-spin" />
            <div>
              <div className="text-sm font-semibold">Scanning…</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Reading vendor, total, VAT and line items.
              </div>
            </div>
          </div>
        )}

        {state === "review" && extraction && (
          <div className="space-y-3">
            <div
              className={cn(
                "rounded-xl px-3 py-2 text-[0.7rem] flex items-center gap-2",
                extraction.confidence === "high" &&
                  "bg-primary/10 text-primary border border-primary/20",
                extraction.confidence === "medium" &&
                  "bg-accent/15 text-accent border border-accent/25",
                extraction.confidence === "low" &&
                  "bg-destructive/10 text-destructive border border-destructive/20",
              )}
            >
              <Check className="h-3 w-3" />
              <span>
                Extracted with <strong>{extraction.confidence}</strong> confidence
                — review and save below.
              </span>
            </div>

            {imagePreview && (
              <div className="rounded-xl overflow-hidden border border-white/50 max-h-32">
                {/* eslint-disable-next-line @next/next/no-img-element -- object URL from user upload, next/image can't optimise */}
                <img
                  src={imagePreview}
                  alt="Receipt"
                  className="w-full h-32 object-cover"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label htmlFor="x-vendor">Vendor</Label>
                <Input
                  id="x-vendor"
                  value={extraction.vendor}
                  onChange={(e) => patch("vendor", e.target.value)}
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl h-10"
                />
              </div>
              <div>
                <Label htmlFor="x-amount">Total (R)</Label>
                <Input
                  id="x-amount"
                  type="number"
                  step="0.01"
                  value={extraction.amount}
                  onChange={(e) => patch("amount", parseFloat(e.target.value) || 0)}
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl h-10 tabular-nums"
                />
              </div>
              <div>
                <Label htmlFor="x-vat">incl. VAT (R)</Label>
                <Input
                  id="x-vat"
                  type="number"
                  step="0.01"
                  value={extraction.vatAmount}
                  onChange={(e) =>
                    patch("vatAmount", parseFloat(e.target.value) || 0)
                  }
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl h-10 tabular-nums"
                />
              </div>
              <div>
                <Label htmlFor="x-date">Date</Label>
                <Input
                  id="x-date"
                  type="date"
                  value={extraction.date}
                  onChange={(e) => patch("date", e.target.value)}
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl h-10"
                />
              </div>
              <div>
                <Label>Category</Label>
                <Select
                  value={extraction.category}
                  onValueChange={(v) => v && patch("category", v as ExpenseCategory)}
                >
                  <SelectTrigger className="mt-1 bg-white/70 border-white/50 rounded-2xl h-10">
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
              <div className="col-span-2">
                <Label htmlFor="x-desc">Description</Label>
                <Input
                  id="x-desc"
                  value={extraction.description}
                  onChange={(e) => patch("description", e.target.value)}
                  className="mt-1 bg-white/70 border-white/50 rounded-2xl h-10"
                />
              </div>
            </div>

            <div className="rounded-xl bg-white/55 border border-white/50 px-3 py-2 flex items-center justify-between">
              <span className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-semibold">
                Will save as
              </span>
              <span className="text-sm font-semibold tabular-nums">
                −{fmtZAR(extraction.amount)}
              </span>
            </div>

            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" onClick={reset}>
                Try again
              </Button>
              <Button className="flex-1" onClick={save}>
                <Check className="h-3.5 w-3.5" /> Save expense
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
