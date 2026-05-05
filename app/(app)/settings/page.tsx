"use client";

import { Building2, RefreshCw, Wallet } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { GlassCard } from "@/components/glass/GlassCard";
import { useAppStore } from "@/lib/store/useAppStore";

export default function SettingsPage() {
  const business = useAppStore((s) => s.seed.business);
  const resetDemo = useAppStore((s) => s.resetDemo);

  return (
    <div className="max-w-3xl space-y-5 pt-2">
      {/* Business profile */}
      <GlassCard className="space-y-4">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">Business profile</h3>
        </div>
        <Separator />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Business name" defaultValue={business.name} />
          <Field label="Trading name" defaultValue={business.tradingName ?? ""} />
          <Field label="Industry" defaultValue={business.industry} />
          <Field label="Currency" defaultValue={business.currency} />
          <Field label="Email" defaultValue={business.email ?? ""} />
          <Field label="Phone" defaultValue={business.phone ?? ""} />
          <Field label="Address" defaultValue={business.addressLine1 ?? ""} />
          <Field label="City" defaultValue={business.city ?? ""} />
        </div>
        <Button onClick={() => toast.success("Profile saved.")}>Save profile</Button>
      </GlassCard>

      {/* Invoice defaults */}
      <GlassCard className="space-y-4">
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">Invoicing defaults</h3>
        </div>
        <Separator />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Invoice prefix" defaultValue={business.invoicePrefix} />
          <Field label="Quote prefix" defaultValue={business.quotePrefix} />
          <Field label="Default payment terms (days)" defaultValue={String(business.defaultPaymentTerms)} />
          <Field label="Brand accent colour" defaultValue={business.brandColor ?? "#0E9F6E"} />
          <Field label="Bank" defaultValue={business.bankName ?? ""} />
          <Field label="Account number" defaultValue={business.bankAccountNumber ?? ""} />
          <Field label="Branch code" defaultValue={business.bankBranchCode ?? ""} />
        </div>
        <Button onClick={() => toast.success("Invoicing defaults saved.")}>Save defaults</Button>
      </GlassCard>

      {/* Demo reset */}
      <GlassCard className="space-y-3 border-dashed">
        <div>
          <h3 className="text-sm font-semibold">Reset demo data</h3>
          <p className="mt-1 text-xs text-muted-foreground max-w-md">
            Wipe local state and reload the Busi Abrahams demo persona. Useful right
            before a live demo if you&apos;ve been clicking around.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            resetDemo();
            toast.success("Demo data reset.");
          }}
        >
          <RefreshCw className="h-3.5 w-3.5" /> Reset
        </Button>
      </GlassCard>
    </div>
  );
}

function Field({ label, defaultValue }: { label: string; defaultValue: string }) {
  return (
    <div>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Input
        defaultValue={defaultValue}
        className="mt-1 bg-white/60 border-white/50 rounded-2xl"
      />
    </div>
  );
}
