"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo } from "react";
import { ArrowLeft, Mail, MessageCircle, Phone, Plus } from "lucide-react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Separator } from "@/components/ui/separator";
import { InvoiceStatusChip } from "@/components/invoices/InvoiceStatusChip";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";

export default function CustomerDetailPage() {
  const params = useParams();
  const id = String(params.id);
  const customer = useAppStore((s) => s.seed.customers.find((c) => c.id === id));
  const allInvoices = useAppStore((s) => s.seed.invoices);
  const invoices = useMemo(
    () =>
      allInvoices
        .filter((i) => i.customerId === id)
        .sort((a, b) => b.issueDate.localeCompare(a.issueDate)),
    [allInvoices, id],
  );

  if (!customer) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-lg font-semibold">Customer not found</h2>
        <Button variant="link" asChild className="mt-2">
          <Link href="/customers">Back to customers</Link>
        </Button>
      </div>
    );
  }

  const outstanding = invoices
    .filter((i) => ["sent", "viewed", "overdue"].includes(i.status))
    .reduce((a, i) => a + i.amountDue, 0);

  return (
    <div className="space-y-5 pt-2">
      <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
        <Link href="/customers">
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to customers
        </Link>
      </Button>

      <GlassCard variant="strong" className="p-6">
        <div className="flex flex-wrap items-start gap-5">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-amber-100 to-rose-200 text-amber-900 flex items-center justify-center font-semibold text-lg shrink-0">
            {customer.name
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-semibold tracking-tight">{customer.name}</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {customer.companyName} · {customer.city}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {customer.email && (
                <a href={`mailto:${customer.email}`} className="inline-flex items-center gap-1.5 hover:text-foreground">
                  <Mail className="h-3 w-3" /> {customer.email}
                </a>
              )}
              {customer.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3 w-3" /> {customer.phone}
                </span>
              )}
              {customer.whatsapp && (
                <span className="inline-flex items-center gap-1.5">
                  <MessageCircle className="h-3 w-3" /> WhatsApp
                </span>
              )}
            </div>
          </div>
          <Button asChild>
            <Link href="/invoices/new">
              <Plus className="h-4 w-4" /> New invoice
            </Link>
          </Button>
        </div>

        <Separator className="my-5" />

        <div className="grid grid-cols-3 gap-4">
          <div>
            <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
              Lifetime invoiced
            </div>
            <div className="mt-1 text-xl font-semibold tabular-nums">
              {fmtZAR(customer.totalInvoiced)}
            </div>
          </div>
          <div>
            <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
              Paid
            </div>
            <div className="mt-1 text-xl font-semibold tabular-nums text-primary">
              {fmtZAR(customer.totalPaid)}
            </div>
          </div>
          <div>
            <div className="text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
              Outstanding
            </div>
            <div className={"mt-1 text-xl font-semibold tabular-nums " + (outstanding > 0 ? "text-destructive" : "")}>
              {fmtZAR(outstanding)}
            </div>
          </div>
        </div>
      </GlassCard>

      <GlassCard padded={false} className="overflow-hidden">
        <div className="px-5 py-4 border-b border-white/40">
          <h3 className="text-sm font-semibold">Invoices</h3>
        </div>
        <div className="divide-y divide-white/40">
          {invoices.length === 0 && (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No invoices for this customer yet.
            </div>
          )}
          {invoices.map((inv) => (
            <Link
              key={inv.id}
              href={`/invoices/${inv.id}`}
              className="block px-5 py-3.5 hover:bg-white/50 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm tabular-nums">
                      {inv.invoiceNumber}
                    </span>
                    <InvoiceStatusChip status={inv.status} />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {format(new Date(inv.issueDate), "d MMM yyyy")} · Due{" "}
                    {format(new Date(inv.dueDate), "d MMM yyyy")}
                  </div>
                </div>
                <div className="text-sm font-semibold tabular-nums">{fmtZAR(inv.total)}</div>
              </div>
            </Link>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
