"use client";

import Link from "next/link";
import { Plus, ArrowRightCircle } from "lucide-react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Badge } from "@/components/ui/badge";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import { cn } from "@/lib/utils";

export default function QuotesListPage() {
  const quotes = useAppStore((s) => s.seed.quotes);

  return (
    <div className="space-y-5 pt-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {quotes.length} quotes · {fmtZAR(quotes.reduce((a, q) => a + q.total, 0))} potential value
        </p>
        <Button asChild size="lg">
          <Link href="/quotes/new">
            <Plus className="h-4 w-4" /> New quote
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {quotes.map((q) => (
          <Link key={q.id} href={`/quotes/${q.id}`}>
            <GlassCard interactive>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm tabular-nums">{q.quoteNumber}</span>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "font-normal capitalize",
                        q.status === "accepted" && "bg-primary/15 text-primary hover:bg-primary/20",
                        q.status === "sent" && "bg-chart-4/15 text-chart-4 hover:bg-chart-4/20",
                      )}
                    >
                      {q.status}
                    </Badge>
                  </div>
                  <h3 className="mt-1 text-base font-semibold truncate">
                    {q.title ?? "Quote"}
                  </h3>
                  <p className="text-xs text-muted-foreground truncate">{q.customerName}</p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-lg font-semibold tabular-nums">{fmtZAR(q.total)}</div>
                  <div className="text-[0.7rem] text-muted-foreground">
                    Valid until {format(new Date(q.validUntil), "d MMM")}
                  </div>
                </div>
              </div>
              {q.convertedToInvoiceId && (
                <div className="mt-4 pt-4 border-t border-white/40 flex items-center gap-2 text-xs text-primary">
                  <ArrowRightCircle className="h-3.5 w-3.5" />
                  Converted to invoice
                </div>
              )}
            </GlassCard>
          </Link>
        ))}
      </div>
    </div>
  );
}
