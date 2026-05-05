"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Printer,
  Send,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Separator } from "@/components/ui/separator";
import { InvoicePreview } from "@/components/invoices/InvoicePreview";
import { InvoiceStatusChip } from "@/components/invoices/InvoiceStatusChip";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import { cn } from "@/lib/utils";

export default function InvoiceDetailPage() {
  const params = useParams();
  const invoiceId = String(params.id);
  const invoice = useAppStore((s) => s.seed.invoices.find((i) => i.id === invoiceId));
  const business = useAppStore((s) => s.seed.business);
  const updateStatus = useAppStore((s) => s.updateInvoiceStatus);

  const [sendMethod, setSendMethod] = useState<"email" | "whatsapp" | "download">("email");

  if (!invoice) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-lg font-semibold">Invoice not found</h2>
        <Button variant="link" asChild className="mt-2">
          <Link href="/invoices">Back to invoices</Link>
        </Button>
      </div>
    );
  }

  const canSend = invoice.status === "draft" || invoice.status === "sent" || invoice.status === "viewed";

  function handleSend() {
    updateStatus(invoice!.id, "sent", { sendMethod, sentAt: new Date().toISOString() });
    toast.success(
      sendMethod === "email"
        ? `Invoice emailed to ${invoice!.customerEmail ?? invoice!.customerName}.`
        : sendMethod === "whatsapp"
          ? `WhatsApp link copied — paste into ${invoice!.customerName}'s chat.`
          : `Invoice PDF ready to download.`,
    );
  }

  function markPaid() {
    updateStatus(invoice!.id, "paid");
    toast.success("Invoice marked as paid. Nicely done.");
  }

  return (
    <div className="space-y-5 pt-2">
      {/* Back + actions */}
      <div className="flex items-center justify-between gap-3 no-print">
        <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
          <Link href="/invoices">
            <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to invoices
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5 mr-1.5" /> Print / Save PDF
          </Button>
          {invoice.status !== "paid" && (
            <Button variant="outline" size="sm" onClick={markPaid}>
              <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" /> Mark paid
            </Button>
          )}
          <Button variant="ghost" size="icon-sm" aria-label="More">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Status row + send panel */}
      <GlassCard className="flex flex-wrap items-start justify-between gap-5 no-print">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-semibold tracking-tight tabular-nums">
              {invoice.invoiceNumber}
            </h2>
            <InvoiceStatusChip status={invoice.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {invoice.customerName} · {fmtZAR(invoice.total)} total
            {invoice.amountDue > 0 && invoice.status !== "draft"
              ? ` · ${fmtZAR(invoice.amountDue)} outstanding`
              : ""}
          </p>
          <div className="mt-2 text-xs text-muted-foreground">
            Issued {format(new Date(invoice.issueDate), "d MMM yyyy")}
            {" · "}Due {format(new Date(invoice.dueDate), "d MMM yyyy")}
            {invoice.sentAt
              ? ` · Sent ${format(new Date(invoice.sentAt), "d MMM yyyy")}`
              : ""}
            {invoice.viewedAt
              ? ` · Viewed ${format(new Date(invoice.viewedAt), "d MMM yyyy")}`
              : ""}
          </div>
        </div>

        {canSend && (
          <div className="flex flex-col items-stretch gap-2 min-w-[260px]">
            {/* Segmented send-method picker */}
            <div className="inline-flex rounded-2xl bg-white/60 border border-white/60 p-1 relative">
              {(["email", "whatsapp", "download"] as const).map((m) => {
                const active = sendMethod === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSendMethod(m)}
                    className={cn(
                      "flex-1 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors capitalize inline-flex items-center justify-center gap-1.5",
                      active
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {m === "email" && <Mail className="h-3 w-3" />}
                    {m === "whatsapp" && <MessageCircle className="h-3 w-3" />}
                    {m === "download" && <Download className="h-3 w-3" />}
                    {m}
                  </button>
                );
              })}
            </div>
            <Button onClick={handleSend} className="gap-1.5">
              <Send className="h-4 w-4" />
              {sendMethod === "email"
                ? "Send via email"
                : sendMethod === "whatsapp"
                  ? "Send via WhatsApp"
                  : "Download PDF"}
            </Button>
          </div>
        )}

        {invoice.status === "paid" && (
          <div className="rounded-2xl bg-primary/10 border border-primary/20 px-4 py-3 text-sm text-primary max-w-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <span className="font-medium">
                Paid {invoice.paidAt ? format(new Date(invoice.paidAt), "d MMM yyyy") : ""}
              </span>
            </div>
            {invoice.paymentMethod && (
              <div className="mt-0.5 text-xs text-primary/80">
                via {invoice.paymentMethod} · ref {invoice.paymentReference}
              </div>
            )}
          </div>
        )}
      </GlassCard>

      <Separator className="no-print" />

      {/* A4 preview */}
      <GlassCard variant="strong" padded={false} className="p-4">
        <InvoicePreview invoice={invoice} business={business} />
      </GlassCard>
    </div>
  );
}
