"use client";

import { Check, Sparkles, X } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Separator } from "@/components/ui/separator";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";

export default function IncubatorPage() {
  const incubator = useAppStore((s) => s.seed.incubator);
  const financials = useAppStore((s) => s.seed.financials);
  const invoices = useAppStore((s) => s.seed.invoices);
  const updatePerms = useAppStore((s) => s.updateIncubatorPermissions);
  const disconnect = useAppStore((s) => s.disconnectIncubator);

  const latest = financials[financials.length - 1];
  const invoicesSent = invoices.length;
  const invoicesPaid = invoices.filter((i) => i.status === "paid").length;
  const invoicesOverdue = invoices.filter((i) => i.status === "overdue").length;

  const shareRows = [
    { key: "shareRevenueSummary", label: "Monthly revenue total", value: fmtZAR(latest?.totalRevenue ?? 0) },
    { key: "shareExpenseSummary", label: "Monthly expenses total", value: fmtZAR(latest?.totalExpenses ?? 0) },
    { key: "shareProfitSummary", label: "Monthly profit", value: fmtZAR(latest?.netProfit ?? 0) },
    { key: "shareInvoiceCount", label: "Invoice counts", value: `${invoicesSent} sent · ${invoicesPaid} paid · ${invoicesOverdue} overdue` },
  ] as const;

  return (
    <div className="space-y-5 pt-2">
      {/* Hero */}
      <GlassCard variant="strong" className="p-6 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-10 -right-10 h-60 w-60 rounded-full blur-[80px] opacity-60"
          style={{ background: "#8DE9C2" }}
        />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 rounded-2xl bg-primary/20 text-primary flex items-center justify-center">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
                {incubator.isActive ? "Connected" : "Not connected"}
              </div>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight">
                {incubator.organizationName}
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {incubator.programName} programme
                {incubator.isActive
                  ? ` · connected since ${format(new Date(incubator.connectedAt), "d MMM yyyy")}`
                  : ""}
              </p>
            </div>
          </div>
          {incubator.isActive && (
            <div className="text-right">
              <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
                Last synced
              </div>
              <div className="mt-1 text-sm font-medium">
                {format(new Date(incubator.lastSyncedAt), "d MMM · HH:mm")}
              </div>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => {
                  disconnect();
                  toast.success("Disconnected from incubator.");
                }}
              >
                Disconnect
              </Button>
            </div>
          )}
        </div>
      </GlassCard>

      {/* What the incubator sees */}
      <GlassCard>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold">What {incubator.organizationName} sees</h3>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-xl">
              Aggregated monthly summaries only — never transaction-level detail. You can
              toggle any line off at any time.
            </p>
          </div>
        </div>
        <Separator />
        <ul className="divide-y divide-white/40">
          {shareRows.map((row) => {
            const on = incubator.permissions[row.key];
            return (
              <li key={row.key} className="flex items-center gap-3 py-3.5">
                <div
                  className={
                    "h-8 w-8 rounded-2xl flex items-center justify-center shrink-0 " +
                    (on ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground")
                  }
                >
                  {on ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{row.label}</div>
                  {on && (
                    <div className="text-xs text-muted-foreground tabular-nums">
                      Current: {row.value}
                    </div>
                  )}
                </div>
                <label className="inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={(e) =>
                      updatePerms({ [row.key]: e.target.checked } as Record<string, boolean>)
                    }
                    className="sr-only peer"
                  />
                  <span className="relative w-11 h-6 rounded-full bg-muted peer-checked:bg-primary transition-colors">
                    <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5 translate-x-0" />
                  </span>
                </label>
              </li>
            );
          })}
          <li className="flex items-center gap-3 py-3.5">
            <div className="h-8 w-8 rounded-2xl flex items-center justify-center shrink-0 bg-destructive/15 text-destructive">
              <X className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">Individual transactions, invoices, or customer names</div>
              <div className="text-xs text-muted-foreground">
                Never shared. Not toggle-able. Your ledger is yours.
              </div>
            </div>
            <span className="text-[0.7rem] font-semibold text-destructive uppercase tracking-widest">
              Always off
            </span>
          </li>
        </ul>
      </GlassCard>

      {/* Program card */}
      <GlassCard className="p-5 bg-primary/5 border-primary/20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[0.7rem] uppercase tracking-widest text-primary font-semibold">
              Your programme
            </div>
            <div className="mt-1 text-lg font-semibold">{incubator.programName}</div>
            <p className="mt-1 text-sm text-muted-foreground max-w-md">
              Get support from CDI mentors, surveys, and milestone-tracked goals.
              Progress syncs here when you log sessions or complete milestones.
            </p>
          </div>
          <Button variant="outline">Open CDI dashboard →</Button>
        </div>
      </GlassCard>
    </div>
  );
}
