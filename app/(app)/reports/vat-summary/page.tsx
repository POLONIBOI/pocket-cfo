"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import {
  ArrowRight,
  Calendar,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { GlassCard } from "@/components/glass/GlassCard";
import { PeriodSelector } from "@/components/reports/PeriodSelector";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import { isInPeriod, makePeriod, type Period } from "@/lib/reports/period";
import { cn } from "@/lib/utils";

export default function VatSummaryPage() {
  const seed = useAppStore((s) => s.seed);
  const taxSettings = useAppStore((s) => s.seed.taxSettings);
  const [period, setPeriod] = useState<Period>(() => makePeriod("this_month"));

  const data = useMemo(() => {
    const incomeInPeriod = seed.income.filter((i) => isInPeriod(i.date, period));
    const expensesInPeriod = seed.expenses.filter((e) =>
      isInPeriod(e.date, period),
    );

    const outputRows = incomeInPeriod
      .filter((i) => (i.vatAmount ?? 0) > 0)
      .map((i) => ({
        id: i.id,
        date: i.date,
        description: i.description ?? i.customerName ?? i.category,
        net: i.amountExclVat ?? 0,
        vat: i.vatAmount ?? 0,
        gross: i.amount,
      }))
      .sort((a, b) => b.date.localeCompare(a.date));

    const inputRows = expensesInPeriod
      .filter((e) => e.hasValidTaxInvoice && (e.vatAmount ?? 0) > 0)
      .map((e) => ({
        id: e.id,
        date: e.date,
        description: `${e.vendorName} · ${e.description ?? e.category}`,
        net: e.amountExclVat ?? 0,
        vat: e.vatAmount ?? 0,
        gross: e.amount,
      }))
      .sort((a, b) => b.date.localeCompare(a.date));

    const ineligibleRows = expensesInPeriod
      .filter(
        (e) => !e.hasValidTaxInvoice && (e.vatAmount ?? 0) > 0,
      )
      .length;

    const outputVat = outputRows.reduce((s, r) => s + r.vat, 0);
    const inputVat = inputRows.reduce((s, r) => s + r.vat, 0);
    const netToSars = outputVat - inputVat;

    return {
      outputRows,
      inputRows,
      outputVat,
      inputVat,
      netToSars,
      ineligibleRows,
    };
  }, [seed, period]);

  const isRefund = data.netToSars < 0;
  const submissionDate = format(new Date(2026, 4, 25), "d MMMM yyyy");
  const isVatRegistered = taxSettings.vatStatus !== "not_registered";

  return (
    <div className="space-y-5 pt-2">
      {/* Top bar */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">
            VAT201 prep · {period.label}
          </h2>
          <p className="text-sm text-muted-foreground max-w-xl">
            Output VAT (collected from customers) less input VAT (paid to
            suppliers). Submit on the 25th, bi-monthly.
          </p>
        </div>
        <PeriodSelector period={period} onChange={setPeriod} />
      </div>

      {!isVatRegistered && (
        <GlassCard variant="subtle" className="p-4 flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-accent mt-0.5 shrink-0" />
          <div className="text-xs leading-relaxed">
            You&apos;re currently <strong>not VAT registered</strong>. The numbers
            below show the VAT amounts captured against income/expenses, but you
            wouldn&apos;t submit a VAT201 yet.{" "}
            <Link
              href="/setup"
              className="text-primary hover:underline font-medium"
            >
              Update your tax status →
            </Link>
          </div>
        </GlassCard>
      )}

      {/* Hero */}
      <GlassCard variant="strong" className="p-7 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-10 -right-10 h-72 w-72 rounded-full blur-[100px] opacity-50"
          style={{ background: isRefund ? "#8DE9C2" : "#FFD7A1" }}
        />
        <div className="relative">
          <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
            {isRefund ? "VAT refund expected" : "VAT due to SARS"}
          </div>
          <div
            className={cn(
              "mt-1 text-5xl font-semibold tracking-tight tabular-nums",
              isRefund ? "text-primary" : "text-foreground",
            )}
          >
            {fmtZAR(Math.abs(data.netToSars))}
          </div>
          <div className="mt-3 inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-widest font-semibold text-muted-foreground">
            <Calendar className="h-3 w-3" />
            Next submission · {submissionDate}
          </div>
          <p className="mt-3 text-sm text-muted-foreground max-w-xl">
            {isRefund ? (
              <>
                Your input VAT exceeds output for the period — SARS owes you
                R{Math.abs(data.netToSars).toLocaleString("en-ZA")}. File on time to
                trigger the refund.
              </>
            ) : (
              <>
                You collected R{data.outputVat.toLocaleString("en-ZA")} from
                customers and paid R{data.inputVat.toLocaleString("en-ZA")} to
                suppliers. The difference is what you owe.
              </>
            )}
          </p>
        </div>
      </GlassCard>

      {/* Three KPI tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <KpiTile
          label="Output VAT (collected)"
          value={data.outputVat}
          count={data.outputRows.length}
          countLabel="invoices"
          tone="primary"
        />
        <KpiTile
          label="Input VAT (claimable)"
          value={data.inputVat}
          count={data.inputRows.length}
          countLabel="expenses"
          tone="accent"
          negate
        />
        <KpiTile
          label="Net to SARS"
          value={Math.abs(data.netToSars)}
          subLabel={isRefund ? "Refund expected" : "You owe"}
          tone={isRefund ? "success" : "neutral"}
        />
      </div>

      {/* Two side-by-side breakdown lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <BreakdownCard
          title="Output VAT — collected"
          subtitle="VAT you charged customers on paid invoices."
          rows={data.outputRows}
          tone="primary"
        />
        <BreakdownCard
          title="Input VAT — claimable"
          subtitle="VAT you paid on expenses with a valid tax invoice."
          rows={data.inputRows}
          tone="accent"
          footer={
            data.ineligibleRows > 0 ? (
              <span className="text-[0.7rem] text-muted-foreground">
                {data.ineligibleRows} expense
                {data.ineligibleRows === 1 ? "" : "s"} excluded — missing valid tax
                invoice.
              </span>
            ) : undefined
          }
        />
      </div>

      {/* Insights */}
      <GlassCard className="space-y-2.5">
        <div className="flex items-center gap-2 text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
          <Sparkles className="h-3 w-3 text-primary" /> Snapshot
        </div>
        <ul className="space-y-1.5 text-sm">
          <li className="flex items-start gap-2 text-foreground/85">
            <span className="mt-2 h-1 w-1 rounded-full bg-primary shrink-0" />
            <span>
              {isRefund
                ? `You're in refund territory. Input VAT (${fmtZAR(data.inputVat)}) exceeds output (${fmtZAR(data.outputVat)}) by ${fmtZAR(Math.abs(data.netToSars))}.`
                : `You collected ${(data.outputVat > 0 ? (data.outputVat / Math.max(1, data.outputVat + data.inputVat)) * 100 : 0).toFixed(0)}% more output than input — typical for a healthy retail or services business.`}
            </span>
          </li>
          <li className="flex items-start gap-2 text-foreground/85">
            <span className="mt-2 h-1 w-1 rounded-full bg-primary shrink-0" />
            <span>
              Submission is{" "}
              <strong>{taxSettings.vatSubmissionFrequency.replace("-", " ")}</strong>
              . SARS expects payment with the return on the 25th.
            </span>
          </li>
          {data.ineligibleRows > 0 && (
            <li className="flex items-start gap-2 text-foreground/85">
              <span className="mt-2 h-1 w-1 rounded-full bg-primary shrink-0" />
              <span>
                {data.ineligibleRows} VAT-bearing expense
                {data.ineligibleRows === 1 ? "" : "s"} are{" "}
                <strong>missing a valid tax invoice</strong> — chase those receipts
                to claim the input VAT.
              </span>
            </li>
          )}
        </ul>
      </GlassCard>

      <Link
        href="/tax"
        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
      >
        Open the tax centre <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

function KpiTile({
  label,
  value,
  count,
  countLabel,
  subLabel,
  tone,
  negate,
}: {
  label: string;
  value: number;
  count?: number;
  countLabel?: string;
  subLabel?: string;
  tone: "primary" | "accent" | "success" | "neutral";
  negate?: boolean;
}) {
  return (
    <GlassCard className="p-4">
      <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
        {label}
      </div>
      <div
        className={cn(
          "mt-1 text-2xl font-semibold tabular-nums",
          tone === "primary" && "text-primary",
          tone === "accent" && "text-accent",
          tone === "success" && "text-emerald-700",
        )}
      >
        {negate ? "−" : ""}
        {fmtZAR(value)}
      </div>
      {count !== undefined && countLabel && (
        <div className="mt-1 text-[0.7rem] text-muted-foreground tabular-nums">
          {count} {countLabel}
        </div>
      )}
      {subLabel && (
        <div className="mt-1 text-[0.7rem] text-muted-foreground">
          {subLabel}
        </div>
      )}
    </GlassCard>
  );
}

function BreakdownCard({
  title,
  subtitle,
  rows,
  tone,
  footer,
}: {
  title: string;
  subtitle: string;
  rows: Array<{
    id: string;
    date: string;
    description: string;
    net: number;
    vat: number;
    gross: number;
  }>;
  tone: "primary" | "accent";
  footer?: React.ReactNode;
}) {
  return (
    <GlassCard padded={false} className="p-0 overflow-hidden">
      <div className="px-5 py-3 border-b border-white/40">
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="text-[0.7rem] text-muted-foreground mt-0.5">{subtitle}</p>
      </div>
      {rows.length === 0 ? (
        <div className="p-6 text-center text-sm text-muted-foreground">
          Nothing in this period.
        </div>
      ) : (
        <ul className="divide-y divide-white/30 max-h-[420px] overflow-y-auto">
          {rows.map((row) => (
            <li
              key={row.id}
              className="px-5 py-2.5 flex items-center gap-3 hover:bg-white/35 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">
                  {row.description}
                </div>
                <div className="text-[0.7rem] text-muted-foreground tabular-nums mt-0.5">
                  {format(new Date(row.date), "d MMM yyyy")} · net{" "}
                  {fmtZAR(row.net)}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div
                  className={cn(
                    "text-sm font-semibold tabular-nums",
                    tone === "primary" ? "text-primary" : "text-accent",
                  )}
                >
                  {fmtZAR(row.vat)}
                </div>
                <div className="text-[0.65rem] text-muted-foreground tabular-nums">
                  VAT
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {footer && (
        <div className="px-5 py-2.5 border-t border-white/40 bg-white/30">
          {footer}
        </div>
      )}
    </GlassCard>
  );
}
