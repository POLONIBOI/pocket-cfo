// Period helpers for the reports module — labelled date ranges users can pick from.

import {
  endOfMonth,
  endOfQuarter,
  endOfYear,
  format,
  startOfMonth,
  startOfQuarter,
  startOfYear,
  subMonths,
} from "date-fns";

export type PeriodPreset =
  | "this_month"
  | "last_month"
  | "this_quarter"
  | "ytd"
  | "custom";

export interface Period {
  preset: PeriodPreset;
  /** ISO date YYYY-MM-DD — inclusive */
  start: string;
  /** ISO date YYYY-MM-DD — inclusive */
  end: string;
  label: string;
}

function iso(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

export function makePeriod(preset: PeriodPreset, anchor: Date = new Date()): Period {
  switch (preset) {
    case "this_month": {
      const s = startOfMonth(anchor);
      const e = endOfMonth(anchor);
      return {
        preset,
        start: iso(s),
        end: iso(e),
        label: format(anchor, "MMMM yyyy"),
      };
    }
    case "last_month": {
      const a = subMonths(anchor, 1);
      const s = startOfMonth(a);
      const e = endOfMonth(a);
      return {
        preset,
        start: iso(s),
        end: iso(e),
        label: format(a, "MMMM yyyy"),
      };
    }
    case "this_quarter": {
      const s = startOfQuarter(anchor);
      const e = endOfQuarter(anchor);
      return {
        preset,
        start: iso(s),
        end: iso(e),
        label: `Q${Math.floor(anchor.getMonth() / 3) + 1} ${anchor.getFullYear()}`,
      };
    }
    case "ytd": {
      const s = startOfYear(anchor);
      const e = endOfYear(anchor);
      return {
        preset,
        start: iso(s),
        end: iso(e),
        label: `${anchor.getFullYear()} year-to-date`,
      };
    }
    case "custom":
    default: {
      // Caller is expected to supply start/end via withCustomRange.
      const s = startOfMonth(anchor);
      const e = endOfMonth(anchor);
      return {
        preset: "custom",
        start: iso(s),
        end: iso(e),
        label: "Custom range",
      };
    }
  }
}

export function withCustomRange(start: string, end: string): Period {
  return {
    preset: "custom",
    start,
    end,
    label: `${start} → ${end}`,
  };
}

export function isInPeriod(date: string, period: Period): boolean {
  const d = date.slice(0, 10);
  return d >= period.start && d <= period.end;
}

export const PERIOD_PRESETS: Array<{ preset: PeriodPreset; label: string }> = [
  { preset: "this_month", label: "This month" },
  { preset: "last_month", label: "Last month" },
  { preset: "this_quarter", label: "This quarter" },
  { preset: "ytd", label: "Year to date" },
];
