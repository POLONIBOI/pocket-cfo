"use client";

import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GlassCard } from "@/components/glass/GlassCard";
import { useAppStore } from "@/lib/store/useAppStore";

export default function TaxSettingsPage() {
  const tax = useAppStore((s) => s.seed.taxSettings);

  return (
    <div className="max-w-2xl space-y-5 pt-2">
      <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
        <Link href="/tax">
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to Tax
        </Link>
      </Button>

      <GlassCard className="space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">SARS registration</h3>
        </div>
        <Separator />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs text-muted-foreground">Tax regime</Label>
            <Select defaultValue={tax.taxRegime}>
              <SelectTrigger className="mt-1 bg-white/60 border-white/50 rounded-2xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">Standard (income tax)</SelectItem>
                <SelectItem value="turnover_tax">Turnover tax</SelectItem>
                <SelectItem value="not_registered">Not registered</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Income tax number</Label>
            <Input
              defaultValue={tax.incomeTaxNumber ?? ""}
              className="mt-1 bg-white/60 border-white/50 rounded-2xl"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">VAT status</Label>
            <Select defaultValue={tax.vatStatus}>
              <SelectTrigger className="mt-1 bg-white/60 border-white/50 rounded-2xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="not_registered">Not registered</SelectItem>
                <SelectItem value="voluntary">Voluntary (under R1M)</SelectItem>
                <SelectItem value="mandatory">Mandatory (over R1M)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">VAT number</Label>
            <Input
              defaultValue={tax.vatNumber ?? ""}
              className="mt-1 bg-white/60 border-white/50 rounded-2xl"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">VAT submission frequency</Label>
            <Select defaultValue={tax.vatSubmissionFrequency}>
              <SelectTrigger className="mt-1 bg-white/60 border-white/50 rounded-2xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="bi-monthly">Bi-monthly</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Financial year end month</Label>
            <Input
              type="number"
              min={1}
              max={12}
              defaultValue={tax.financialYearEndMonth}
              className="mt-1 bg-white/60 border-white/50 rounded-2xl"
            />
          </div>
        </div>
        <Button onClick={() => toast.success("Tax settings saved.")}>Save settings</Button>
      </GlassCard>
    </div>
  );
}
