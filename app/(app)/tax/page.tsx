"use client";

import Link from "next/link";
import { useMemo } from "react";
import { AlertTriangle, ArrowRight, Calendar, FileText, ShieldCheck } from "lucide-react";
import { format } from "date-fns";

import { GlassCard } from "@/components/glass/GlassCard";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR, vatThresholdTone } from "@/lib/money";
import { cn } from "@/lib/utils";

export default function TaxPage() {
  const tax = useAppStore((s) => s.seed.taxSettings);
  const financials = useAppStore((s) => s.seed.financials);
  const income = useAppStore((s) => s.seed.income);
  const expenses = useAppStore((s) => s.seed.expenses);

  const turnover = financials.reduce((a, f) => a + f.totalRevenue, 0);
  const pct = Math.min(100, Math.round((turnover / tax.vatThreshold) * 100));
  const remaining = Math.max(0, tax.vatThreshold - turnover);
  const tone = vatThresholdTone(turnover, tax.vatThreshold);

  const circumference = 2 * Math.PI * 62;
  const dashOffset = circumference - (pct / 100) * circumference;

  // VAT breakdown: output VAT (collected) vs input VAT (paid)
  const outputVat = useMemo(
    () => income.reduce((a, e) => a + (e.vatAmount || 0), 0),
    [income],
  );
  const inputVat = useMemo(
    () => expenses.reduce((a, e) => a + (e.vatAmount || 0), 0),
    [expenses],
  );
  const vatDue = Math.max(0, outputVat - inputVat);

  const palette = {
    safe: { ringFrom: "#8DE9C2", ringTo: "#0E9F6E", badge: "bg-primary/15 text-primary", label: "On track" },
    approaching: {
      ringFrom: "#FFD7A1",
      ringTo: "#F59E0B",
      badge: "bg-accent/20 text-accent",
      label: "Approaching threshold",
    },
    over: {
      ringFrom: "#FFA79A",
      ringTo: "#EF4444",
      badge: "bg-destructive/15 text-destructive",
      label: "Over threshold",
    },
  }[tone];

  return (
    <div className="space-y-5 pt-2">
      {/* Hero — threshold ring */}
      <GlassCard variant="strong" className="p-8">
        <div className="flex flex-wrap items-center gap-8">
          <svg width="180" height="180" viewBox="0 0 144 144" className="shrink-0">
            <defs>
              <linearGradient id={`tax-ring-${tone}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={palette.ringFrom} />
                <stop offset="100%" stopColor={palette.ringTo} />
              </linearGradient>
            </defs>
            <circle
              cx="72"
              cy="72"
              r="62"
              fill="none"
              stroke="rgba(255,255,255,0.7)"
              strokeWidth="12"
            />
            <circle
              cx="72"
              cy="72"
              r="62"
              fill="none"
              stroke={`url(#tax-ring-${tone})`}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 72 72)"
              style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)" }}
            />
            <text
              x="72"
              y="66"
              textAnchor="middle"
              className="font-semibold"
              style={{ fontSize: 34 }}
              fill="var(--foreground)"
            >
              {pct}%
            </text>
            <text
              x="72"
              y="88"
              textAnchor="middle"
              style={{ fontSize: 11 }}
              fill="var(--muted-foreground)"
            >
              of R1M threshold
            </text>
          </svg>

          <div className="flex-1 min-w-[240px]">
            <div
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.7rem] font-semibold",
                palette.badge,
              )}
            >
              {tone === "approaching" && <AlertTriangle className="h-3 w-3" />}
              {tone === "safe" && <ShieldCheck className="h-3 w-3" />}
              {palette.label}
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">
              {fmtZAR(turnover)}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Rolling 12-month turnover
            </p>
            <p className="mt-4 text-sm max-w-xl leading-relaxed">
              {tone === "safe" &&
                "You're comfortably below the R1M VAT threshold. No compulsory registration action yet."}
              {tone === "approaching" && (
                <>
                  You're <span className="font-semibold text-accent">{fmtZAR(remaining)}</span> from mandatory
                  VAT registration. Plan ahead — SARS requires registration within 21 days
                  of crossing the line. You're already voluntarily registered, so no action needed today.
                </>
              )}
              {tone === "over" &&
                "You've crossed the R1M threshold. Submit your VAT101 application within 21 days."}
            </p>
            <div className="mt-4 flex gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href="/tax/settings">
                  Tax settings <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Current VAT registration + upcoming deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <GlassCard>
          <h3 className="text-sm font-semibold">Current VAT status</h3>
          <Separator className="my-3" />
          <dl className="space-y-2.5 text-sm">
            <Row label="Registration">
              <span className="capitalize font-medium">{tax.vatStatus.replace("_", " ")}</span>
            </Row>
            <Row label="VAT number">
              <span className="font-medium tabular-nums">{tax.vatNumber ?? "—"}</span>
            </Row>
            <Row label="Registered since">
              <span className="font-medium">
                {tax.vatRegisteredDate
                  ? format(new Date(tax.vatRegisteredDate), "d MMM yyyy")
                  : "—"}
              </span>
            </Row>
            <Row label="Submission frequency">
              <span className="capitalize font-medium">{tax.vatSubmissionFrequency}</span>
            </Row>
            <Row label="Financial year end">
              <span className="font-medium">
                {format(new Date(2026, tax.financialYearEndMonth - 1, 28), "MMMM")}
              </span>
            </Row>
          </dl>
        </GlassCard>

        <GlassCard>
          <h3 className="text-sm font-semibold">VAT this period (bi-monthly)</h3>
          <Separator className="my-3" />
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Output VAT (collected)</span>
              <span className="font-semibold tabular-nums">{fmtZAR(outputVat)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Input VAT (claimed)</span>
              <span className="font-semibold tabular-nums">−{fmtZAR(inputVat)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-base font-semibold">
              <span>Net VAT due to SARS</span>
              <span className="tabular-nums text-primary">{fmtZAR(vatDue)}</span>
            </div>
            <div className="rounded-2xl bg-accent/10 border border-accent/20 p-3 text-xs mt-2">
              <div className="flex items-start gap-2">
                <Calendar className="h-3.5 w-3.5 text-accent shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Next VAT201 due:</span> 25 May 2026.
                  <div className="text-muted-foreground mt-0.5">
                    Bi-monthly filing. Payment and return due together.
                  </div>
                </div>
              </div>
            </div>
            <Link
              href="/reports/trial-balance"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline mt-1"
            >
              Open trial balance <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </GlassCard>
      </div>

      {/* Provisional tax reminder */}
      <GlassCard>
        <div className="flex items-start gap-4">
          <div className="h-11 w-11 rounded-2xl bg-chart-4/15 text-chart-4 flex items-center justify-center shrink-0">
            <FileText className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-semibold">Provisional tax — August 2026</h3>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-xl">
              Your first provisional tax submission (IRP6) for the 2026 tax year is due
              31 August 2026. Based on current income trends, estimated payment is{" "}
              <span className="font-semibold text-foreground tabular-nums">R4,240</span>.
            </p>
          </div>
          <Button variant="outline" size="sm">
            See estimate
          </Button>
        </div>
      </GlassCard>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}
