"use client";

import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { fmtZAR, fmtZARCompact } from "@/lib/money";
import type { FinancialSummary } from "@/lib/data/types";

const MONTH_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function ProfitTrendChart({
  data,
  mode = "combo",
}: {
  data: FinancialSummary[];
  mode?: "combo" | "profit-area";
}) {
  const rows = data.map((f) => ({
    ...f,
    label: `${MONTH_SHORT[f.month - 1]} ${String(f.year).slice(-2)}`,
  }));

  if (mode === "profit-area") {
    return (
      <div className="h-[220px] w-full">
        <ResponsiveContainer>
          <AreaChart data={rows} margin={{ top: 4, right: 6, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="profit-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.42} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" vertical={false} />
            <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
            <YAxis
              stroke="var(--muted-foreground)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => fmtZARCompact(Number(v))}
            />
            <Tooltip
              cursor={{ stroke: "var(--border)" }}
              contentStyle={{
                background: "rgba(255,255,255,0.95)",
                border: "1px solid var(--border)",
                borderRadius: 14,
                fontSize: 12,
                padding: "8px 10px",
                boxShadow: "0 10px 30px -18px rgba(15,23,42,0.3)",
              }}
              formatter={(v) => [fmtZAR(Number(v)), "Profit"]}
            />
            <Area
              type="monotone"
              dataKey="netProfit"
              stroke="var(--chart-1)"
              strokeWidth={2.2}
              fill="url(#profit-grad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer>
        <ComposedChart data={rows} margin={{ top: 4, right: 6, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" vertical={false} />
          <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
          <YAxis
            stroke="var(--muted-foreground)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => fmtZARCompact(Number(v))}
          />
          <Tooltip
            cursor={{ fill: "rgba(0,0,0,0.04)" }}
            contentStyle={{
              background: "rgba(255,255,255,0.95)",
              border: "1px solid var(--border)",
              borderRadius: 14,
              fontSize: 12,
              padding: "8px 10px",
            }}
            formatter={(v, name) => [fmtZAR(Number(v)), prettyName(String(name))]}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
          <Bar
            dataKey="totalRevenue"
            name="Revenue"
            fill="var(--chart-1)"
            radius={[6, 6, 0, 0]}
            maxBarSize={26}
          />
          <Bar
            dataKey="totalExpenses"
            name="Expenses"
            fill="var(--chart-3)"
            radius={[6, 6, 0, 0]}
            maxBarSize={26}
          />
          <Line
            dataKey="netProfit"
            name="Profit"
            stroke="var(--chart-5)"
            strokeWidth={2}
            dot={{ r: 3, strokeWidth: 1, stroke: "var(--chart-5)", fill: "#fff" }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function prettyName(key: string) {
  if (key === "totalRevenue") return "Revenue";
  if (key === "totalExpenses") return "Expenses";
  if (key === "netProfit") return "Profit";
  return key;
}
