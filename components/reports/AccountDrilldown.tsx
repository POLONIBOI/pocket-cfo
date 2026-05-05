"use client";

import { format } from "date-fns";
import { X } from "lucide-react";

import { Sheet, SheetContent } from "@/components/ui/sheet";
import { fmtZAR } from "@/lib/money";
import type { Account } from "@/lib/reports/chart-of-accounts";
import type { AccountSource } from "@/lib/reports/trial-balance";
import { cn } from "@/lib/utils";

export function AccountDrilldown({
  open,
  onOpenChange,
  account,
  source,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  account: Account | null;
  source: AccountSource | null;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full sm:max-w-[420px] p-0 bg-background/90 backdrop-blur-xl border-l border-white/40"
      >
        {account && source && (
          <div className="flex h-full flex-col">
            <header className="px-5 py-4 border-b border-white/30 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[0.62rem] uppercase tracking-widest text-muted-foreground font-semibold">
                  {account.code} · {account.section}
                </div>
                <div className="text-base font-semibold tracking-tight mt-0.5">
                  {account.name}
                </div>
                <p className="text-xs text-muted-foreground mt-1 max-w-[36ch] leading-relaxed">
                  {account.hint}
                </p>
              </div>
              <button
                onClick={() => onOpenChange(false)}
                className="h-8 w-8 rounded-2xl hover:bg-white/55 flex items-center justify-center text-muted-foreground shrink-0"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="px-5 py-3 border-b border-white/30 text-[0.7rem] text-muted-foreground">
              {source.summary}
            </div>

            <div className="flex-1 overflow-y-auto">
              {source.rows.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-foreground">
                  No transactions feed this account in the selected period.
                </div>
              ) : (
                <ul className="divide-y divide-white/30">
                  {source.rows.map((row) => (
                    <li
                      key={row.id}
                      className="px-5 py-3 flex items-start gap-3 hover:bg-white/35"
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
                          row.amount < 0 && "text-destructive",
                        )}
                      >
                        {row.amount < 0 ? "−" : ""}
                        {fmtZAR(Math.abs(row.amount))}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
