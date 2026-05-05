"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { differenceInDays, eachDayOfInterval, format } from "date-fns";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Wallet,
} from "lucide-react";

import { GlassCard } from "@/components/glass/GlassCard";
import { PeriodSelector } from "@/components/reports/PeriodSelector";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR, fmtZARCompact } from "@/lib/money";
import { isInPeriod, makePeriod, type Period } from "@/lib/reports/period";
import { cn } from "@/lib/utils";

interface FlowRow {
  id: string;
  date: string;
  description: string;
  amount: number;
  direction: "in" | "out";
}

export default function CashFlowPage() {
  const seed = useAppStore((s) => s.seed);
  const [period, setPeriod] = useState<Period>(() => makePeriod("this_month"));

  const data = useMemo(() => {
    const incomeInPeriod = seed.income.filter((i) => isInPeriod(i.date, period));
    const expensesInPeriod = seed.expenses.filter((e) =>
      isInPeriod(e.date, period),
    );

    const inflows: FlowRow[] = incomeInPeriod.map((i) => ({
      id: i.id,
      date: i.date,
      description: i.description ?? i.customerName ?? i.category,
      amount: i.amount,
      direction: "in",
    }));
    const outflows: FlowRow[] = expensesInPeriod.map((e) => ({
      id: e.id,
      date: e.date,
      description: `${e.vendorName} · ${e.description ?? e.category}`,
      amount: e.amount,
      direction: "out",
    }));

    const moneyIn = inflows.reduce((s, r) => s + r.amount, 0);
    const moneyOut = outflows.reduce((s, r) => s + r.amount, 0);
    const net = moneyIn - moneyOut;

    // Build a daily cumulative cash series across the period
    const start = new Date(period.start);
    const end = new Date(period.end);
    const days = eachDayOfInterval({ start, end });
    const dayTotals = new Map<string, number>();
    for (const r of inflows) {
      const k = r.date.slice(0, 10);
      dayTotals.set(k, (dayTotals.get(k) ?? 0) + r.amount);
    }
    for (const r of outflows) {
      const k = r.date.slice(0, 10);
      dayTotals.set(k, (dayTotals.get(k) ?? 0) - r.amount);
    }
    let running = 0;
    const series = days.map((d) => {
      const k = format(d, "yyyy-MM-dd");
      running += dayTotals.get(k) ?? 0;
      return { date: k, value: running };
    });

    return {
      inflows,
      outflows,
      moneyIn,
      moneyOut,
      net,
      series,
      topInflows: [...inflows].sort((a, b) => b.amount - a.amount).slice(0, 5),
      topOutflows: [...outflows].sort((a, b) => b.amount - a.amount).slice(0, 5),
    };
  }, [seed, period]);

  const grew = data.net >= 0;
  const dailyAverageOut =
    data.moneyOut /
    Math.max(
      1,
      differenceInDays(new Date(period.end), new Date(period.start)) + 1,
    );
  const runwayDays =
    data.net < 0 && dailyAverageOut > 0
      ? Math.floor(Math.max(0, data.moneyIn) / dailyAverageOut)
      : null;

  return (
    <div className="space-y-5 pt-2">
      {/* Top bar */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">
            Did cash {grew ? "grow" : "shrink"} in {period.label}?
          </h2>
          <p className="text-sm text-muted-foreground max-w-xl">
            Money in less money out, day by day. Cash is what keeps you alive —
            this is the number to feel.
          </p>
        </div>
        <PeriodSelector period={period} onChange={setPeriod} />
      </div>

      {/* Hero */}
      <GlassCard variant="strong" className="p-7 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-10 -right-10 h-72 w-72 rounded-full blur-[100px] opacity-50"
          style={{ background: grew ? "#8DE9C2" : "#FFB4B4" }}
        />
        <div className="relative">
          <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
            Net change in cash · {period.label}
          </div>
          <div
            className={cn(
              "mt-1 text-5xl font-semibold tracking-tight tabular-nums",
              grew ? "text-primary" : "text-destructive",
            )}
          >
            {grew ? "+" : "−"}
            {fmtZAR(Math.abs(data.net))}
          </div>
          <p className="mt-3 text-sm text-muted-foreground max-w-xl">
            {grew
              ? `Cash grew steadily — ${fmtZAR(data.moneyIn)} came in against ${fmtZAR(data.moneyOut)} going out.`
              : `You spent ${fmtZAR(Math.abs(data.net))} more than you brought in. Watch this trend.`}
          </p>

          {/* Inline sparkline */}
          {data.series.length > 1 && (
            <div className="mt-5 h-16 max-w-xl">
              <Sparkline series={data.series} positive={grew} />
            </div>
          )}
        </div>
      </GlassCard>

      {/* Three tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <FlowTile
          label="Money in"
          value={data.moneyIn}
          count={data.inflows.length}
          countLabel="entries"
          tone="primary"
          icon={<ArrowUpRight className="h-3.5 w-3.5" />}
        />
        <FlowTile
          label="Money out"
          value={data.moneyOut}
          count={data.outflows.length}
          countLabel="entries"
          tone="danger"
          icon={<ArrowDownRight className="h-3.5 w-3.5" />}
          negate
        />
        <FlowTile
          label="Net change"
          value={Math.abs(data.net)}
          subLabel={grew ? "Cash grew" : "Cash shrank"}
          tone={grew ? "success" : "danger"}
          icon={<Wallet className="h-3.5 w-3.5" />}
          sign={grew ? "+" : "−"}
        />
      </div>

      {/* Top inflows / outflows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <FlowList
          title="Top money in"
          subtitle="Largest single inflows in the period."
          rows={data.topInflows}
          tone="primary"
        />
        <FlowList
          title="Top money out"
          subtitle="Largest single outflows in the period."
          rows={data.topOutflows}
          tone="danger"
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
              Average daily spend:{" "}
              <strong>{fmtZAR(dailyAverageOut)}</strong>
            </span>
          </li>
          {data.topOutflows[0] && (
            <li className="flex items-start gap-2 text-foreground/85">
              <span className="mt-2 h-1 w-1 rounded-full bg-primary shrink-0" />
              <span>
                Biggest single outflow:{" "}
                <strong>{data.topOutflows[0].description}</strong> at{" "}
                {fmtZAR(data.topOutflows[0].amount)}
              </span>
            </li>
          )}
          {runwayDays !== null && (
            <li className="flex items-start gap-2 text-foreground/85">
              <span className="mt-2 h-1 w-1 rounded-full bg-destructive shrink-0" />
              <span>
                At this burn rate, money in covers about{" "}
                <strong>{runwayDays} days</strong> of expenses — keep an eye on
                cash.
              </span>
            </li>
          )}
          <li className="flex items-start gap-2 text-foreground/85">
            <span className="mt-2 h-1 w-1 rounded-full bg-primary shrink-0" />
            <span>
              {data.inflows.length} inflow
              {data.inflows.length === 1 ? "" : "s"} averaging{" "}
              {fmtZAR(data.moneyIn / Math.max(1, data.inflows.length))}.
            </span>
          </li>
        </ul>
      </GlassCard>

      <Link
        href="/reports/profit-loss"
        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
      >
        Compare against the P&L for the same period{" "}
        <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

function FlowTile({
  label,
  value,
  count,
  countLabel,
  subLabel,
  tone,
  icon,
  negate,
  sign,
}: {
  label: string;
  value: number;
  count?: number;
  countLabel?: string;
  subLabel?: string;
  tone: "primary" | "danger" | "success";
  icon: React.ReactNode;
  negate?: boolean;
  sign?: string;
}) {
  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between">
        <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
          {label}
        </div>
        <div
          className={cn(
            "h-6 w-6 rounded-xl flex items-center justify-center",
            tone === "primary" && "bg-primary/15 text-primary",
            tone === "danger" && "bg-destructive/15 text-destructive",
            tone === "success" && "bg-emerald-500/15 text-emerald-700",
          )}
        >
          {icon}
        </div>
      </div>
      <div
        className={cn(
          "mt-1 text-2xl font-semibold tabular-nums",
          tone === "primary" && "text-primary",
          tone === "danger" && "text-destructive",
          tone === "success" && "text-emerald-700",
        )}
      >
        {sign ?? (negate ? "−" : "")}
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

function FlowList({
  title,
  subtitle,
  rows,
  tone,
}: {
  title: string;
  subtitle: string;
  rows: FlowRow[];
  tone: "primary" | "danger";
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
        <ul className="divide-y divide-white/30">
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
                  {format(new Date(row.date), "d MMM yyyy")}
                </div>
              </div>
              <div
                className={cn(
                  "text-sm font-semibold tabular-nums shrink-0",
                  tone === "primary" ? "text-primary" : "text-destructive",
                )}
              >
                {tone === "primary" ? "+" : "−"}
                {fmtZAR(row.amount)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}

function Sparkline({
  series,
  positive,
}: {
  series: Array<{ date: string; value: number }>;
  positive: boolean;
}) {
  const W = 600;
  const H = 64;
  const PAD = 4;
  const min = Math.min(0, ...series.map((s) => s.value));
  const max = Math.max(0, ...series.map((s) => s.value));
  const range = Math.max(1, max - min);

  const xStep = (W - PAD * 2) / Math.max(1, series.length - 1);
  const yFor = (v: number) => H - PAD - ((v - min) / range) * (H - PAD * 2);
  const path = series
    .map(
      (s, i) =>
        `${i === 0 ? "M" : "L"} ${(PAD + i * xStep).toFixed(1)} ${yFor(s.value).toFixed(1)}`,
    )
    .join(" ");
  const fill = `${path} L ${(PAD + (series.length - 1) * xStep).toFixed(1)} ${H - PAD} L ${PAD} ${H - PAD} Z`;
  const last = series[series.length - 1];
  const stroke = positive ? "#0E9F6E" : "#EF4444";
  const fillTop = positive ? "rgba(14,159,110,0.20)" : "rgba(239,68,68,0.18)";

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-full"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="cf-spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillTop} />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
      </defs>
      <path d={fill} fill="url(#cf-spark-fill)" />
      <path d={path} fill="none" stroke={stroke} strokeWidth="2" />
      {/* Zero reference line if we cross zero */}
      {min < 0 && max > 0 && (
        <line
          x1={PAD}
          x2={W - PAD}
          y1={yFor(0)}
          y2={yFor(0)}
          stroke="rgba(0,0,0,0.15)"
          strokeDasharray="2 3"
        />
      )}
      {/* Final dot */}
      <circle
        cx={PAD + (series.length - 1) * xStep}
        cy={yFor(last.value)}
        r="3"
        fill={stroke}
      />
      {/* Final value label (compact) */}
      <text
        x={W - PAD}
        y={yFor(last.value) - 6}
        textAnchor="end"
        fontSize="10"
        fontWeight="600"
        fill={stroke}
      >
        {fmtZARCompact(last.value)}
      </text>
    </svg>
  );
}
