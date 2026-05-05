"use client";

import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";

import { GlassCard } from "@/components/glass/GlassCard";
import { AnimatedNumber } from "@/components/glass/AnimatedNumber";
import { fmtZAR } from "@/lib/money";
import { vatThresholdTone } from "@/lib/money";
import { cn } from "@/lib/utils";

type VatAlertCardProps = {
  turnover: number;
  threshold: number;
};

export function VatAlertCard({ turnover, threshold }: VatAlertCardProps) {
  const tone = vatThresholdTone(turnover, threshold);
  const pct = Math.min(100, Math.round((turnover / threshold) * 100));
  const remaining = Math.max(0, threshold - turnover);

  const palette = {
    safe: {
      ringFrom: "#8DE9C2",
      ringTo: "#0E9F6E",
      accent: "text-primary",
      badge: "bg-primary/15 text-primary",
      label: "Safe",
    },
    approaching: {
      ringFrom: "#FFD7A1",
      ringTo: "#F59E0B",
      accent: "text-accent",
      badge: "bg-accent/20 text-accent",
      label: "Approaching",
    },
    over: {
      ringFrom: "#FFA79A",
      ringTo: "#EF4444",
      accent: "text-destructive",
      badge: "bg-destructive/15 text-destructive",
      label: "Over threshold",
    },
  }[tone];

  const circumference = 2 * Math.PI * 46;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <GlassCard variant="default" padded={false} className="p-5 relative overflow-hidden">
      <div className="flex items-start justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
            <ShieldCheck className="h-3 w-3" /> VAT turnover · rolling 12 months
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">
            {fmtZAR(turnover)}
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">
            of {fmtZAR(threshold)} threshold
          </div>
        </div>

        <div className={cn("inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.7rem] font-medium", palette.badge)}>
          {palette.label}
        </div>
      </div>

      <div className="mt-5 flex items-center gap-5">
        <svg width="108" height="108" viewBox="0 0 108 108" className="shrink-0">
          <defs>
            <linearGradient id={`vat-ring-${tone}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={palette.ringFrom} />
              <stop offset="100%" stopColor={palette.ringTo} />
            </linearGradient>
          </defs>
          {/* Track */}
          <circle
            cx="54"
            cy="54"
            r="46"
            fill="none"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="9"
          />
          {/* Progress */}
          <circle
            cx="54"
            cy="54"
            r="46"
            fill="none"
            stroke={`url(#vat-ring-${tone})`}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 54 54)"
            style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)" }}
          />
          <text
            x="54"
            y="54"
            dominantBaseline="central"
            textAnchor="middle"
            className={cn("font-semibold", palette.accent)}
            style={{ fontSize: 22 }}
            fill="currentColor"
          >
            <tspan>
              <AnimatedNumber value={pct} duration={1} format="number" />
              %
            </tspan>
          </text>
        </svg>

        <div className="flex-1 min-w-0">
          {tone === "safe" && (
            <p className="text-sm leading-relaxed">
              You're comfortably below the R1M VAT threshold. No registration action
              needed yet.
            </p>
          )}
          {tone === "approaching" && (
            <p className="text-sm leading-relaxed">
              You're <span className="font-semibold text-accent">{fmtZAR(remaining)}</span> away from
              mandatory VAT registration. Plan ahead — SARS wants you registered within
              21 days of crossing the line.
            </p>
          )}
          {tone === "over" && (
            <p className="text-sm leading-relaxed">
              You've crossed the R1M threshold — VAT registration is now mandatory.
              Submit your VAT101 form to SARS within 21 days.
            </p>
          )}
          <Link
            href="/tax"
            className={cn(
              "mt-3 inline-flex items-center gap-1 text-xs font-semibold hover:underline",
              palette.accent,
            )}
          >
            See full VAT breakdown <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </GlassCard>
  );
}
