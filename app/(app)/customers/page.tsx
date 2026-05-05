"use client";

import Link from "next/link";
import { Building2, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";

export default function CustomersPage() {
  const customers = useAppStore((s) => s.seed.customers);

  return (
    <div className="space-y-5 pt-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {customers.length} customers · {fmtZAR(customers.reduce((a, c) => a + c.totalInvoiced, 0))} invoiced lifetime
        </p>
        <Button size="lg">
          <Plus className="h-4 w-4" /> Add customer
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {customers.map((c) => (
          <Link key={c.id} href={`/customers/${c.id}`}>
            <GlassCard interactive>
              <div className="flex items-start gap-3">
                <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-amber-100 to-rose-200 text-amber-900 flex items-center justify-center font-semibold shrink-0">
                  {c.name
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold truncate">{c.name}</h3>
                  <p className="text-xs text-muted-foreground truncate">
                    {c.companyName ?? "Individual"}
                  </p>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-white/40 grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[0.65rem] uppercase tracking-widest text-muted-foreground font-medium">
                    Lifetime invoiced
                  </div>
                  <div className="mt-0.5 text-sm font-semibold tabular-nums">
                    {fmtZAR(c.totalInvoiced)}
                  </div>
                </div>
                <div>
                  <div className="text-[0.65rem] uppercase tracking-widest text-muted-foreground font-medium">
                    Invoices
                  </div>
                  <div className="mt-0.5 text-sm font-semibold tabular-nums">
                    {c.invoiceCount}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-[0.7rem] text-muted-foreground">
                <Building2 className="h-3 w-3" />
                {c.city ?? "—"}
              </div>
            </GlassCard>
          </Link>
        ))}
      </div>
    </div>
  );
}
