"use client";

import Link from "next/link";
import { ArrowLeft, Construction } from "lucide-react";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";

export default function NewQuotePage() {
  return (
    <div className="max-w-xl mx-auto space-y-5 pt-2">
      <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
        <Link href="/quotes">
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to quotes
        </Link>
      </Button>

      <GlassCard variant="strong" className="p-10 text-center">
        <div className="h-14 w-14 mx-auto rounded-3xl bg-accent/15 text-accent flex items-center justify-center">
          <Construction className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-semibold">Quote builder — same shape as invoices</h2>
        <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
          The quote builder mirrors the invoice builder: pick a customer, add line items,
          add a VAT toggle, preview, and send. For this demo, we&apos;ve pre-seeded two
          quotes — one sent, one already converted to an invoice.
        </p>
        <div className="mt-5 flex items-center justify-center gap-2">
          <Button asChild variant="outline">
            <Link href="/quotes">See seeded quotes</Link>
          </Button>
          <Button asChild>
            <Link href="/invoices/new">Use invoice builder instead</Link>
          </Button>
        </div>
      </GlassCard>
    </div>
  );
}
