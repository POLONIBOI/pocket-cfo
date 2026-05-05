"use client";

import { useMemo } from "react";

import { fmtZAR } from "@/lib/money";
import {
  type Account,
  type AccountCode,
  type AccountSection,
  SECTION_LABELS,
  SECTION_ORDER,
} from "@/lib/reports/chart-of-accounts";
import type { AccountLine } from "@/lib/reports/trial-balance";
import { cn } from "@/lib/utils";
import { EditableBalance } from "./EditableBalance";

interface Props {
  accounts: AccountLine[];
  overrides: Record<string, number>;
  onChange: (code: AccountCode, value: number | undefined) => void;
  onDrilldown: (code: AccountCode) => void;
  showEmptyRows: boolean;
}

export function TrialBalanceTable({
  accounts,
  overrides,
  onChange,
  onDrilldown,
  showEmptyRows,
}: Props) {
  const grouped = useMemo(() => {
    const map: Record<AccountSection, AccountLine[]> = {
      assets: [],
      liabilities: [],
      equity: [],
      income: [],
      expenses: [],
    };
    for (const a of accounts) map[a.account.section].push(a);
    return map;
  }, [accounts]);

  const valueFor = (line: AccountLine) =>
    overrides[line.account.code] ?? line.auto;

  const grand = accounts.reduce(
    (acc, line) => {
      const v = valueFor(line);
      if (line.account.normalBalance === "dr") acc.debit += v;
      else acc.credit += v;
      return acc;
    },
    { debit: 0, credit: 0 },
  );

  return (
    <div className="rounded-3xl bg-white/55 border border-white/50 backdrop-blur-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-[0.62rem] uppercase tracking-widest text-muted-foreground font-semibold">
            <th className="text-left pl-5 pr-2 pt-3.5 pb-2 w-16">Code</th>
            <th className="text-left px-2 pt-3.5 pb-2">Account</th>
            <th className="text-right px-2 pt-3.5 pb-2 w-32">Debit</th>
            <th className="text-right pl-2 pr-5 pt-3.5 pb-2 w-32">Credit</th>
          </tr>
        </thead>

        <tbody>
          {SECTION_ORDER.map((section) => {
            const lines = grouped[section];
            const visible = showEmptyRows
              ? lines
              : lines.filter((l) => valueFor(l) > 0);
            if (visible.length === 0) return null;

            const sectionTotals = lines.reduce(
              (acc, l) => {
                const v = valueFor(l);
                if (l.account.normalBalance === "dr") acc.debit += v;
                else acc.credit += v;
                return acc;
              },
              { debit: 0, credit: 0 },
            );

            return (
              <SectionBlock
                key={section}
                section={section}
                lines={visible}
                debitTotal={sectionTotals.debit}
                creditTotal={sectionTotals.credit}
                overrides={overrides}
                onChange={onChange}
                onDrilldown={onDrilldown}
              />
            );
          })}
        </tbody>

        <tfoot>
          <tr>
            <td colSpan={2} className="pl-5 pr-2 py-3.5">
              <span className="text-[0.62rem] uppercase tracking-widest text-foreground font-semibold">
                Total
              </span>
            </td>
            <td className="px-2 py-3.5 text-right border-t-2 border-foreground/20">
              <span className="text-base font-semibold tabular-nums">
                {fmtZAR(grand.debit)}
              </span>
            </td>
            <td className="pl-2 pr-5 py-3.5 text-right border-t-2 border-foreground/20">
              <span className="text-base font-semibold tabular-nums">
                {fmtZAR(grand.credit)}
              </span>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function SectionBlock({
  section,
  lines,
  debitTotal,
  creditTotal,
  overrides,
  onChange,
  onDrilldown,
}: {
  section: AccountSection;
  lines: AccountLine[];
  debitTotal: number;
  creditTotal: number;
  overrides: Record<string, number>;
  onChange: (code: AccountCode, value: number | undefined) => void;
  onDrilldown: (code: AccountCode) => void;
}) {
  return (
    <>
      <tr>
        <td colSpan={4} className="pt-4 pb-1.5 pl-5">
          <span className="text-[0.62rem] uppercase tracking-widest text-primary font-semibold">
            {SECTION_LABELS[section]}
          </span>
        </td>
      </tr>
      {lines.map((line) => {
        const ov = overrides[line.account.code];
        const isDr = line.account.normalBalance === "dr";
        return (
          <tr
            key={line.account.code}
            className="hover:bg-white/40 transition-colors"
          >
            <td className="pl-5 pr-2 py-1.5 text-[0.7rem] text-muted-foreground tabular-nums align-middle">
              {line.account.code}
            </td>
            <td className="px-2 py-1.5 align-middle">
              <button
                type="button"
                onClick={() => onDrilldown(line.account.code)}
                className="text-left text-sm hover:underline decoration-foreground/30 underline-offset-2 max-w-full truncate"
                title="Open transactions"
              >
                {line.account.name}
              </button>
            </td>
            <td className="px-2 py-1.5 text-right align-middle">
              {isDr ? (
                <EditableBalance
                  auto={line.auto}
                  override={ov}
                  onChange={(v) => onChange(line.account.code, v)}
                />
              ) : (
                <span className="text-muted-foreground/40 text-sm">—</span>
              )}
            </td>
            <td className="pl-2 pr-5 py-1.5 text-right align-middle">
              {!isDr ? (
                <EditableBalance
                  auto={line.auto}
                  override={ov}
                  onChange={(v) => onChange(line.account.code, v)}
                />
              ) : (
                <span className="text-muted-foreground/40 text-sm">—</span>
              )}
            </td>
          </tr>
        );
      })}
      <tr className="text-[0.7rem]">
        <td className="pl-5"></td>
        <td className="px-2 pb-2 text-muted-foreground italic">
          Subtotal — {SECTION_LABELS[section].toLowerCase()}
        </td>
        <td
          className={cn(
            "px-2 pb-2 text-right tabular-nums",
            debitTotal > 0 ? "text-foreground font-medium" : "text-muted-foreground/50",
          )}
        >
          {debitTotal > 0 ? fmtZAR(debitTotal) : "—"}
        </td>
        <td
          className={cn(
            "pl-2 pr-5 pb-2 text-right tabular-nums",
            creditTotal > 0 ? "text-foreground font-medium" : "text-muted-foreground/50",
          )}
        >
          {creditTotal > 0 ? fmtZAR(creditTotal) : "—"}
        </td>
      </tr>
    </>
  );
}

// Re-export for the page
export type { AccountLine, Account };
