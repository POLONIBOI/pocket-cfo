"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRightCircle, Send } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import { cn } from "@/lib/utils";

export default function QuoteDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);
  const quote = useAppStore((s) => s.seed.quotes.find((q) => q.id === id));
  const convert = useAppStore((s) => s.convertQuoteToInvoice);

  if (!quote) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-lg font-semibold">Quote not found</h2>
        <Button variant="link" asChild className="mt-2">
          <Link href="/quotes">Back to quotes</Link>
        </Button>
      </div>
    );
  }

  function handleConvert() {
    const inv = convert(quote!.id);
    if (inv) {
      toast.success(`Quote ${quote!.quoteNumber} converted to invoice ${inv.invoiceNumber}.`);
      router.push(`/invoices/${inv.id}`);
    }
  }

  return (
    <div className="space-y-5 pt-2">
      <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
        <Link href="/quotes">
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to quotes
        </Link>
      </Button>

      <GlassCard variant="strong" className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-lg tabular-nums">{quote.quoteNumber}</span>
              <Badge
                variant="secondary"
                className={cn(
                  "font-normal capitalize",
                  quote.status === "accepted" && "bg-primary/15 text-primary hover:bg-primary/20",
                  quote.status === "sent" && "bg-chart-4/15 text-chart-4 hover:bg-chart-4/20",
                )}
              >
                {quote.status}
              </Badge>
            </div>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              {quote.title ?? "Quote"}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              For {quote.customerName} · Valid until{" "}
              {format(new Date(quote.validUntil), "d MMM yyyy")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {quote.status !== "accepted" && (
              <Button variant="outline">
                <Send className="h-3.5 w-3.5" /> Re-send
              </Button>
            )}
            {!quote.convertedToInvoiceId && (
              <Button onClick={handleConvert}>
                <ArrowRightCircle className="h-4 w-4" /> Convert to invoice
              </Button>
            )}
            {quote.convertedToInvoiceId && (
              <Button variant="outline" asChild>
                <Link href={`/invoices/${quote.convertedToInvoiceId}`}>
                  View invoice <ArrowRightCircle className="h-3.5 w-3.5 ml-1" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </GlassCard>

      <GlassCard padded={false} className="overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="text-left text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium border-b border-white/40">
              <th className="px-5 py-3">Description</th>
              <th className="px-3 py-3 text-right">Qty</th>
              <th className="px-3 py-3 text-right">Unit price</th>
              <th className="px-5 py-3 text-right">Line total</th>
            </tr>
          </thead>
          <tbody>
            {quote.items.map((it) => (
              <tr key={it.id} className="border-b border-white/40">
                <td className="px-5 py-3 text-sm">{it.description}</td>
                <td className="px-3 py-3 text-sm text-right tabular-nums">{it.quantity}</td>
                <td className="px-3 py-3 text-sm text-right tabular-nums">{fmtZAR(it.unitPrice)}</td>
                <td className="px-5 py-3 text-sm text-right tabular-nums font-medium">
                  {fmtZAR(it.lineTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="px-5 py-4 space-y-1.5 text-sm bg-white/30">
          <div className="flex justify-end gap-8">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="tabular-nums w-32 text-right">{fmtZAR(quote.subtotal)}</span>
          </div>
          {quote.vatAmount > 0 && (
            <div className="flex justify-end gap-8">
              <span className="text-muted-foreground">VAT @ {quote.vatRate}%</span>
              <span className="tabular-nums w-32 text-right">{fmtZAR(quote.vatAmount)}</span>
            </div>
          )}
          <Separator className="my-1" />
          <div className="flex justify-end gap-8 text-base font-semibold">
            <span>Quoted total</span>
            <span className="tabular-nums w-32 text-right">{fmtZAR(quote.total)}</span>
          </div>
        </div>
      </GlassCard>

      {quote.notes && (
        <GlassCard>
          <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium mb-2">
            Notes
          </div>
          <p className="text-sm">{quote.notes}</p>
        </GlassCard>
      )}
    </div>
  );
}
