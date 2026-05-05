"use client";

import { Calendar } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  makePeriod,
  PERIOD_PRESETS,
  type Period,
  type PeriodPreset,
} from "@/lib/reports/period";

export function PeriodSelector({
  period,
  onChange,
}: {
  period: Period;
  onChange: (p: Period) => void;
}) {
  return (
    <div className="inline-flex items-center gap-2 rounded-2xl bg-white/65 border border-white/50 pl-3 pr-1.5 py-1">
      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
      <Select
        value={period.preset === "custom" ? "this_month" : period.preset}
        onValueChange={(v) => v && onChange(makePeriod(v as PeriodPreset))}
      >
        <SelectTrigger className="h-8 border-0 bg-transparent shadow-none gap-2 px-1 text-sm font-semibold focus:ring-0 focus-visible:ring-0">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PERIOD_PRESETS.map((p) => (
            <SelectItem key={p.preset} value={p.preset}>
              {p.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span className="text-[0.7rem] text-muted-foreground tabular-nums hidden sm:inline">
        {period.label}
      </span>
    </div>
  );
}
