import { format } from "date-fns";

import { cn } from "@/lib/utils";
import { fmtZAR } from "@/lib/money";
import type { Business, Invoice } from "@/lib/data/types";

/**
 * Print-ready A4-sized invoice preview.
 * Designed to sit inside a GlassCard on screen, then print clean (no chrome) via @media print.
 */
export function InvoicePreview({
  invoice,
  business,
}: {
  invoice: Invoice;
  business: Business;
}) {
  return (
    <div className="bg-white rounded-[20px] print:rounded-none p-10 print:p-0 text-foreground">
      {/* Top */}
      <div className="flex items-start justify-between gap-6 pb-6 border-b border-neutral-200">
        <div>
          <div
            className="inline-flex items-center justify-center h-12 w-12 rounded-2xl text-white font-semibold text-lg mb-3"
            style={{ background: business.brandColor ?? "#0E9F6E" }}
          >
            {(business.tradingName ?? business.name)
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </div>
          <div className="text-lg font-semibold leading-tight">
            {business.tradingName ?? business.name}
          </div>
          <div className="mt-0.5 text-xs text-neutral-500 max-w-xs">
            {business.addressLine1}
            {business.city ? `, ${business.city}` : ""}
            {business.postalCode ? ` ${business.postalCode}` : ""}
          </div>
          <div className="mt-0.5 text-xs text-neutral-500">
            {business.email}
            {business.phone ? ` · ${business.phone}` : ""}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[0.7rem] uppercase tracking-widest text-neutral-500 font-medium">
            Tax invoice
          </div>
          <div className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
            {invoice.invoiceNumber}
          </div>
          <div className="mt-1 text-xs text-neutral-500">
            Issued {format(new Date(invoice.issueDate), "d MMM yyyy")}
            <br />
            Due {format(new Date(invoice.dueDate), "d MMM yyyy")}
          </div>
        </div>
      </div>

      {/* Bill to + from meta */}
      <div className="grid grid-cols-2 gap-6 pt-6">
        <div>
          <div className="text-[0.68rem] uppercase tracking-widest text-neutral-500 font-medium">
            Bill to
          </div>
          <div className="mt-1 text-sm font-semibold">{invoice.customerName}</div>
          {invoice.customerEmail && (
            <div className="text-xs text-neutral-500">{invoice.customerEmail}</div>
          )}
          {invoice.customerPhone && (
            <div className="text-xs text-neutral-500">{invoice.customerPhone}</div>
          )}
          {invoice.customerAddress && (
            <div className="mt-1 text-xs text-neutral-500 max-w-xs">
              {invoice.customerAddress}
            </div>
          )}
          {invoice.customerVatNumber && (
            <div className="mt-1 text-xs text-neutral-500">
              VAT reg: {invoice.customerVatNumber}
            </div>
          )}
        </div>
        <div className="text-right">
          <div className="text-[0.68rem] uppercase tracking-widest text-neutral-500 font-medium">
            From VAT reg
          </div>
          <div className="mt-1 text-sm font-semibold tabular-nums">4100284512</div>
          <div className="text-[0.68rem] uppercase tracking-widest text-neutral-500 font-medium mt-3">
            Payment terms
          </div>
          <div className="mt-1 text-sm">
            {business.defaultPaymentTerms} days from issue
          </div>
        </div>
      </div>

      {/* Line items */}
      <div className="mt-8">
        <table className="w-full">
          <thead>
            <tr className="text-left text-[0.72rem] uppercase tracking-widest text-neutral-500 font-medium border-b border-neutral-200">
              <th className="pb-2 w-[55%]">Description</th>
              <th className="pb-2 text-right">Qty</th>
              <th className="pb-2 text-right">Unit price</th>
              <th className="pb-2 text-right">Line total</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items
              .slice()
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((it) => (
                <tr key={it.id} className="border-b border-neutral-100">
                  <td className="py-3 text-sm align-top">{it.description}</td>
                  <td className="py-3 text-sm text-right tabular-nums align-top">
                    {it.quantity}
                    {it.unit ? ` ${it.unit}` : ""}
                  </td>
                  <td className="py-3 text-sm text-right tabular-nums align-top">
                    {fmtZAR(it.unitPrice)}
                  </td>
                  <td className="py-3 text-sm text-right tabular-nums align-top font-medium">
                    {fmtZAR(it.lineTotal)}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* Totals */}
      <div className="mt-6 flex justify-end">
        <div className="w-72 space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-neutral-500">Subtotal</span>
            <span className="tabular-nums">{fmtZAR(invoice.subtotal)}</span>
          </div>
          {invoice.discountAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-neutral-500">Discount</span>
              <span className="tabular-nums">−{fmtZAR(invoice.discountAmount)}</span>
            </div>
          )}
          {invoice.vatAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-neutral-500">
                VAT @ {invoice.vatRate}%
              </span>
              <span className="tabular-nums">{fmtZAR(invoice.vatAmount)}</span>
            </div>
          )}
          <div className="flex justify-between pt-2 mt-2 border-t border-neutral-200 text-base font-semibold">
            <span>Total due</span>
            <span className="tabular-nums">{fmtZAR(invoice.total)}</span>
          </div>
          {invoice.amountPaid > 0 && (
            <>
              <div className="flex justify-between text-primary">
                <span>Paid</span>
                <span className="tabular-nums">−{fmtZAR(invoice.amountPaid)}</span>
              </div>
              <div className="flex justify-between pt-2 mt-2 border-t border-neutral-200 font-semibold">
                <span>Balance</span>
                <span className="tabular-nums">{fmtZAR(invoice.amountDue)}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bank details + footer */}
      <div className="mt-10 grid grid-cols-2 gap-6 text-xs text-neutral-600">
        <div>
          <div className="text-[0.68rem] uppercase tracking-widest text-neutral-500 font-medium mb-1">
            Banking details
          </div>
          <div>
            {business.bankName} — {business.bankAccountNumber}
          </div>
          <div>Branch code {business.bankBranchCode}</div>
          <div className="mt-1">
            Reference: <span className="font-medium">{invoice.invoiceNumber}</span>
          </div>
        </div>
        <div>
          <div className="text-[0.68rem] uppercase tracking-widest text-neutral-500 font-medium mb-1">
            Notes
          </div>
          <div>{invoice.notes ?? invoice.footerNote}</div>
        </div>
      </div>

      <div
        className={cn(
          "mt-10 pt-4 border-t border-neutral-100 text-[0.7rem] text-neutral-400 text-center",
        )}
      >
        This is a tax invoice as defined by the South African VAT Act. Generated by Pocket CFO.
      </div>
    </div>
  );
}
