"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  ListChecks,
  Receipt,
  RotateCcw,
  Sparkles,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import {
  type AccountCode,
  getAccount,
} from "@/lib/reports/chart-of-accounts";
import { makePeriod, type Period } from "@/lib/reports/period";
import {
  buildTrialBalance,
  computeTotals,
} from "@/lib/reports/trial-balance";
import { cn } from "@/lib/utils";

import { AccountDrilldown } from "@/components/reports/AccountDrilldown";
import { EditableBalance } from "@/components/reports/EditableBalance";
import { PeriodSelector } from "@/components/reports/PeriodSelector";
import { TrialBalanceTable } from "@/components/reports/TrialBalanceTable";

type Overrides = Partial<Record<AccountCode, number>>;

export default function TrialBalancePage() {
  const seed = useAppStore((s) => s.seed);

  const [period, setPeriod] = useState<Period>(() => makePeriod("this_month"));
  const [overrides, setOverrides] = useState<Overrides>({});
  const [bookkeeperView, setBookkeeperView] = useState(false);
  const [showEmptyRows, setShowEmptyRows] = useState(false);
  const [drilldownCode, setDrilldownCode] = useState<AccountCode | null>(null);
  const [whyOpen, setWhyOpen] = useState(false);

  const tb = useMemo(() => buildTrialBalance(seed, period), [seed, period]);

  // Recompute live totals using the override map.
  const linesWithOverride = useMemo(
    () =>
      tb.accounts.map((a) => ({
        ...a,
        override: overrides[a.account.code],
      })),
    [tb.accounts, overrides],
  );
  const totals = useMemo(() => computeTotals(linesWithOverride), [linesWithOverride]);
  const variance = totals.debit - totals.credit;
  const isBalanced = Math.abs(variance) < 0.01;
  const overrideCount = Object.keys(overrides).length;

  function handleChange(code: AccountCode, value: number | undefined) {
    setOverrides((prev) => {
      const next = { ...prev };
      if (value === undefined) delete next[code];
      else next[code] = value;
      return next;
    });
  }

  function valueFor(code: AccountCode): number {
    const ov = overrides[code];
    if (ov !== undefined) return ov;
    return tb.accounts.find((a) => a.account.code === code)?.auto ?? 0;
  }

  // Derived sums for the summary cards.
  const assetsTotal = valueFor("1000") + valueFor("1100");
  const vatNet = valueFor("2200") - valueFor("2210");
  const incomeTotal =
    valueFor("4000") + valueFor("4100") + valueFor("4200") + valueFor("4900");
  const expensesTotal = (
    ["5000", "5100", "5200", "5210", "5300", "5400", "5500", "5600", "5700", "5900"] as AccountCode[]
  ).reduce((s, c) => s + valueFor(c), 0);
  const netForPeriod = incomeTotal - expensesTotal;

  return (
    <div className="space-y-5 pt-2">
      {/* Top bar */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">
            Where your books stand · {period.label}
          </h2>
          <p className="text-sm text-muted-foreground max-w-xl">
            Pulled live from your data — every total is editable. Tweak a number
            to see how the books would balance with that adjustment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PeriodSelector period={period} onChange={setPeriod} />
          <button
            type="button"
            onClick={() => setBookkeeperView((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-2xl px-3 h-10 text-xs font-semibold transition-colors",
              bookkeeperView
                ? "bg-primary text-primary-foreground"
                : "bg-white/65 border border-white/50 hover:bg-white/85",
            )}
            aria-pressed={bookkeeperView}
          >
            <ListChecks className="h-3.5 w-3.5" />
            Bookkeeper view
          </button>
          {overrideCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOverrides({})}
              className="h-10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset overrides ({overrideCount})
            </Button>
          )}
        </div>
      </div>

      {/* Balance pill */}
      <div>
        <button
          type="button"
          onClick={() => setWhyOpen((v) => !v)}
          disabled={isBalanced}
          className={cn(
            "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
            isBalanced
              ? "bg-primary/10 text-primary border border-primary/25"
              : "bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200",
          )}
        >
          {isBalanced ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Balanced — Total dr {fmtZAR(totals.debit)} = cr {fmtZAR(totals.credit)}
            </>
          ) : (
            <>
              <AlertTriangle className="h-3.5 w-3.5" />
              Off by {fmtZAR(Math.abs(variance))} — debits and credits don&apos;t match
            </>
          )}
        </button>
        {!isBalanced && whyOpen && (
          <GlassCard variant="subtle" className="mt-2 max-w-2xl">
            <div className="flex items-start gap-2.5 text-xs leading-relaxed">
              <Sparkles className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
              <div>
                <strong className="text-foreground">Why it&apos;s off.</strong> In
                real bookkeeping every change touches two accounts — if you raise
                Materials by R500, something else (usually Cash or Accounts payable)
                drops by R500 to keep the books square. Your override only changed
                one side, so the totals diverge by{" "}
                <span className="font-semibold tabular-nums">
                  {fmtZAR(Math.abs(variance))}
                </span>
                . Click the amber dot on any edited cell to revert, or hit{" "}
                <em>Reset overrides</em> above.
              </div>
            </div>
          </GlassCard>
        )}
      </div>

      {/* Body: bookkeeper view OR summary view */}
      {bookkeeperView ? (
        <>
          <div className="flex items-center justify-end">
            <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={showEmptyRows}
                onChange={(e) => setShowEmptyRows(e.target.checked)}
                className="h-3.5 w-3.5 accent-primary"
              />
              Show empty rows
            </label>
          </div>
          <TrialBalanceTable
            accounts={tb.accounts}
            overrides={overrides as Record<string, number>}
            onChange={handleChange}
            onDrilldown={(code) => setDrilldownCode(code)}
            showEmptyRows={showEmptyRows}
          />
        </>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SummaryCard
              icon={<Wallet className="h-4 w-4" />}
              label="What you have"
              total={assetsTotal}
              tone="primary"
            >
              <SummaryRow
                code="1000"
                label="Cash on hand"
                tb={tb}
                overrides={overrides}
                onChange={handleChange}
                onClick={() => setDrilldownCode("1000")}
              />
              <SummaryRow
                code="1100"
                label="Owed to you"
                tb={tb}
                overrides={overrides}
                onChange={handleChange}
                onClick={() => setDrilldownCode("1100")}
                hint="From open invoices"
              />
            </SummaryCard>

            <SummaryCard
              icon={<Receipt className="h-4 w-4" />}
              label="What you owe"
              total={Math.max(0, vatNet)}
              tone="accent"
              hint="VAT collected − VAT paid"
            >
              <SummaryRow
                code="2200"
                label="VAT collected (output)"
                tb={tb}
                overrides={overrides}
                onChange={handleChange}
                onClick={() => setDrilldownCode("2200")}
              />
              <SummaryRow
                code="2210"
                label="VAT paid (input, claimable)"
                tb={tb}
                overrides={overrides}
                onChange={handleChange}
                onClick={() => setDrilldownCode("2210")}
              />
              <div className="px-1.5 mt-1 text-[0.7rem] text-muted-foreground inline-flex items-center gap-1">
                Net to SARS:{" "}
                <span
                  className={cn(
                    "font-semibold tabular-nums ml-1",
                    vatNet >= 0 ? "text-foreground" : "text-primary",
                  )}
                >
                  {vatNet >= 0 ? fmtZAR(vatNet) : `${fmtZAR(Math.abs(vatNet))} refund`}
                </span>
              </div>
            </SummaryCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SummaryCard
              icon={<ArrowUpRight className="h-4 w-4" />}
              label="Money in"
              total={incomeTotal}
              tone="success"
            >
              {(["4000", "4100", "4200", "4900"] as AccountCode[]).map((c) => {
                const acc = getAccount(c);
                const auto = tb.accounts.find((a) => a.account.code === c)?.auto ?? 0;
                if (auto === 0 && overrides[c] === undefined) return null;
                return (
                  <SummaryRow
                    key={c}
                    code={c}
                    label={shortName(acc.name)}
                    tb={tb}
                    overrides={overrides}
                    onChange={handleChange}
                    onClick={() => setDrilldownCode(c)}
                  />
                );
              })}
            </SummaryCard>

            <SummaryCard
              icon={<ArrowDownRight className="h-4 w-4" />}
              label="Money out"
              total={expensesTotal}
              tone="danger"
            >
              <ExpensesList
                tb={tb}
                overrides={overrides}
                onChange={handleChange}
                onDrilldown={setDrilldownCode}
              />
            </SummaryCard>
          </div>

          {/* Net for the period */}
          <GlassCard variant="strong" className="p-6 relative overflow-hidden">
            <div
              className="pointer-events-none absolute -top-10 -right-10 h-72 w-72 rounded-full blur-[100px] opacity-50"
              style={{ background: netForPeriod >= 0 ? "#8DE9C2" : "#FFB4B4" }}
            />
            <div className="relative">
              <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
                Net for the period
              </div>
              <div
                className={cn(
                  "mt-1 text-4xl font-semibold tracking-tight tabular-nums",
                  netForPeriod >= 0 ? "text-primary" : "text-destructive",
                )}
              >
                {netForPeriod >= 0 ? "+" : "−"}
                {fmtZAR(Math.abs(netForPeriod))}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                You {netForPeriod >= 0 ? "made" : "lost"} money in {period.label}.
                {netForPeriod >= 0 && incomeTotal > 0
                  ? ` Margin: ${((netForPeriod / incomeTotal) * 100).toFixed(1)}%.`
                  : ""}
              </p>
            </div>
          </GlassCard>
        </div>
      )}

      {/* Insights */}
      <GlassCard className="space-y-2.5">
        <div className="flex items-center gap-2 text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
          <Sparkles className="h-3 w-3 text-primary" /> Snapshot
        </div>
        <ul className="space-y-1.5 text-sm">
          {tb.insights.map((ins, i) => (
            <li
              key={`${ins.kind}-${i}`}
              className="flex items-start gap-2 text-foreground/85"
            >
              <span className="mt-2 h-1 w-1 rounded-full bg-primary shrink-0" />
              <span>{ins.text}</span>
            </li>
          ))}
        </ul>
      </GlassCard>

      <AccountDrilldown
        open={!!drilldownCode}
        onOpenChange={(v) => {
          if (!v) setDrilldownCode(null);
        }}
        account={drilldownCode ? getAccount(drilldownCode) : null}
        source={drilldownCode ? tb.sources[drilldownCode] : null}
      />
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  total,
  tone,
  hint,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  total: number;
  tone: "primary" | "accent" | "success" | "danger";
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <GlassCard className="p-5 flex flex-col gap-3">
      <header className="flex items-start gap-2.5">
        <div
          className={cn(
            "h-8 w-8 rounded-2xl flex items-center justify-center shrink-0",
            tone === "primary" && "bg-primary/15 text-primary",
            tone === "accent" && "bg-accent/15 text-accent",
            tone === "success" && "bg-emerald-500/15 text-emerald-700",
            tone === "danger" && "bg-destructive/15 text-destructive",
          )}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
            {label}
          </div>
          <div className="text-2xl font-semibold tabular-nums">{fmtZAR(total)}</div>
          {hint && (
            <div className="text-[0.65rem] text-muted-foreground">{hint}</div>
          )}
        </div>
      </header>
      <div className="space-y-0.5">{children}</div>
    </GlassCard>
  );
}

function SummaryRow({
  code,
  label,
  tb,
  overrides,
  onChange,
  onClick,
  hint,
}: {
  code: AccountCode;
  label: string;
  tb: ReturnType<typeof buildTrialBalance>;
  overrides: Overrides;
  onChange: (c: AccountCode, v: number | undefined) => void;
  onClick: () => void;
  hint?: string;
}) {
  const line = tb.accounts.find((a) => a.account.code === code);
  if (!line) return null;
  const ov = overrides[code];
  return (
    <div className="flex items-center justify-between gap-2 px-1.5 py-1 rounded-xl hover:bg-white/40 transition-colors">
      <button
        type="button"
        onClick={onClick}
        className="text-left flex-1 min-w-0 group"
      >
        <span className="text-sm group-hover:underline decoration-foreground/30 underline-offset-2">
          {label}
        </span>
        {hint && (
          <span className="block text-[0.62rem] text-muted-foreground">{hint}</span>
        )}
      </button>
      <EditableBalance
        auto={line.auto}
        override={ov}
        onChange={(v) => onChange(code, v)}
      />
    </div>
  );
}

function ExpensesList({
  tb,
  overrides,
  onChange,
  onDrilldown,
}: {
  tb: ReturnType<typeof buildTrialBalance>;
  overrides: Overrides;
  onChange: (c: AccountCode, v: number | undefined) => void;
  onDrilldown: (c: AccountCode) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const expenseCodes: AccountCode[] = [
    "5000",
    "5100",
    "5200",
    "5210",
    "5300",
    "5400",
    "5500",
    "5600",
    "5700",
    "5900",
  ];
  const lines = expenseCodes
    .map((c) => ({ code: c, line: tb.accounts.find((a) => a.account.code === c)! }))
    .filter(({ line, code }) => line.auto > 0 || overrides[code] !== undefined)
    .sort(
      (a, b) =>
        (overrides[b.code] ?? b.line.auto) - (overrides[a.code] ?? a.line.auto),
    );

  const visible = expanded ? lines : lines.slice(0, 3);

  return (
    <>
      {visible.map(({ code, line }) => (
        <SummaryRow
          key={code}
          code={code}
          label={shortName(line.account.name)}
          tb={tb}
          overrides={overrides}
          onChange={onChange}
          onClick={() => onDrilldown(code)}
        />
      ))}
      {lines.length > 3 && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-xs text-primary hover:underline px-1.5 mt-1"
        >
          {expanded ? "Show less" : `Show all ${lines.length} categories`}
        </button>
      )}
      {lines.length === 0 && (
        <p className="text-xs text-muted-foreground px-1.5 py-1">
          No expenses recorded for this period.
        </p>
      )}
    </>
  );
}

function shortName(name: string): string {
  // "Sales revenue" → "Sales", "Service revenue" → "Services", etc.
  return name
    .replace(/\s*revenue$/i, "")
    .replace(/^Other expenses$/, "Other")
    .replace(/\s*\(.+?\)$/, "");
}
