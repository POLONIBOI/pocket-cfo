"use client";

import { useMemo, useState } from "react";
import { Plus, Store, Truck, Globe, MapPin, Package as PackageIcon } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass/GlassCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useAppStore } from "@/lib/store/useAppStore";
import { fmtZAR } from "@/lib/money";
import type { Sale } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const CHANNEL_ICONS: Record<Sale["channel"], React.ComponentType<{ className?: string }>> = {
  retail: Store,
  wholesale: Truck,
  online: Globe,
  market: MapPin,
  other: PackageIcon,
};

const CHANNEL_LABELS: Record<Sale["channel"], string> = {
  retail: "Retail",
  wholesale: "Wholesale",
  online: "Online",
  market: "Market",
  other: "Other",
};

export default function SalesPage() {
  const products = useAppStore((s) => s.seed.products);
  const sales = useAppStore((s) => s.seed.sales);
  const recordSale = useAppStore((s) => s.recordSale);

  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [quantity, setQuantity] = useState<string>("1");
  const [channel, setChannel] = useState<Sale["channel"]>("retail");
  const [date, setDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));

  const product = products.find((p) => p.id === productId);
  const qty = parseFloat(quantity) || 0;
  const unitPrice = product?.retailPrice ?? 0;
  const total = qty * unitPrice;

  const sortedSales = useMemo(
    () => [...sales].sort((a, b) => b.date.localeCompare(a.date)),
    [sales],
  );

  const totalRevenue = sales.reduce((a, s) => a + s.total, 0);
  const totalUnits = sales.reduce((a, s) => a + s.quantity, 0);

  // Revenue by channel
  const byChannel = useMemo(() => {
    const m = new Map<Sale["channel"], number>();
    sales.forEach((s) => m.set(s.channel, (m.get(s.channel) ?? 0) + s.total));
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [sales]);

  function handleLog() {
    if (!product || qty <= 0) {
      toast.error("Pick a product and quantity.");
      return;
    }
    recordSale({
      productId: product.id,
      quantity: qty,
      date,
      unitPrice,
      channel,
    });
    toast.success(`Logged ${qty} × ${product.name}.`);
    setQuantity("1");
  }

  return (
    <div className="space-y-5 pt-2">
      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GlassCard variant="strong" padded={false} className="p-5">
          <div className="text-[0.68rem] uppercase tracking-widest text-muted-foreground font-medium">
            Revenue (last 30 days)
          </div>
          <div className="mt-1 text-3xl font-semibold tabular-nums">{fmtZAR(totalRevenue)}</div>
        </GlassCard>
        <GlassCard padded={false} className="p-5">
          <div className="text-[0.68rem] uppercase tracking-widest text-muted-foreground font-medium">
            Units sold
          </div>
          <div className="mt-1 text-3xl font-semibold tabular-nums">{totalUnits}</div>
        </GlassCard>
        <GlassCard padded={false} className="p-5">
          <div className="text-[0.68rem] uppercase tracking-widest text-muted-foreground font-medium mb-2">
            Top channel
          </div>
          {byChannel[0] ? (
            <div>
              <div className="text-xl font-semibold capitalize">{CHANNEL_LABELS[byChannel[0][0]]}</div>
              <div className="text-sm text-muted-foreground tabular-nums">
                {fmtZAR(byChannel[0][1])}
              </div>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">No sales yet.</div>
          )}
        </GlassCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Log a sale */}
        <GlassCard className="lg:col-span-2 space-y-4">
          <div>
            <h3 className="text-sm font-semibold">Log a sale</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              This updates your weighted margin on the dashboard.
            </p>
          </div>
          <div>
            <Label>Product</Label>
            <Select value={productId} onValueChange={(v) => v && setProductId(v)}>
              <SelectTrigger className="mt-1 bg-white/60 border-white/50 rounded-2xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} · {fmtZAR(p.retailPrice)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="q">Quantity</Label>
              <Input
                id="q"
                type="number"
                min={1}
                step="0.5"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1 bg-white/60 border-white/50 rounded-2xl tabular-nums"
              />
            </div>
            <div>
              <Label htmlFor="d">Date</Label>
              <Input
                id="d"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 bg-white/60 border-white/50 rounded-2xl"
              />
            </div>
          </div>
          <div>
            <Label>Channel</Label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(Object.keys(CHANNEL_LABELS) as Sale["channel"][]).map((c) => {
                const active = channel === c;
                const Icon = CHANNEL_ICONS[c];
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setChannel(c)}
                    className={cn(
                      "rounded-2xl border px-2 py-2 text-xs font-medium transition-colors inline-flex flex-col items-center gap-1",
                      active
                        ? "bg-primary/10 border-primary/40 text-primary"
                        : "bg-white/55 border-white/50 hover:bg-white/75",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {CHANNEL_LABELS[c]}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="rounded-2xl bg-white/55 border border-white/50 p-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Sale total</span>
              <span className="font-semibold tabular-nums">{fmtZAR(total)}</span>
            </div>
          </div>
          <Button onClick={handleLog} className="w-full">
            <Plus className="h-4 w-4" /> Log sale
          </Button>
        </GlassCard>

        {/* Channel mix */}
        <GlassCard className="lg:col-span-3">
          <h3 className="text-sm font-semibold">Where sales come from</h3>
          <p className="text-xs text-muted-foreground mt-0.5 mb-4">
            Revenue split by channel this month.
          </p>
          <ul className="space-y-3">
            {byChannel.length === 0 && (
              <li className="text-sm text-muted-foreground">No sales recorded yet.</li>
            )}
            {byChannel.map(([c, amt]) => {
              const pct = Math.round((amt / totalRevenue) * 100);
              const Icon = CHANNEL_ICONS[c];
              return (
                <li key={c}>
                  <div className="flex items-center gap-2 text-sm mb-1">
                    <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-medium">{CHANNEL_LABELS[c]}</span>
                    <span className="ml-auto tabular-nums">
                      {fmtZAR(amt)}
                      <span className="text-muted-foreground"> · {pct}%</span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/50 overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </GlassCard>
      </div>

      <Separator />

      {/* Sales log */}
      <GlassCard padded={false} className="overflow-hidden">
        <div className="px-5 py-4 border-b border-white/40 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Recent sales</h3>
          <span className="text-xs text-muted-foreground">{sales.length} entries</span>
        </div>
        <div className="divide-y divide-white/40">
          {sortedSales.slice(0, 20).map((s) => {
            const product = products.find((p) => p.id === s.productId);
            const Icon = CHANNEL_ICONS[s.channel];
            return (
              <div
                key={s.id}
                className="px-5 py-3 flex items-center gap-3 hover:bg-white/50 transition-colors"
              >
                <div className="h-8 w-8 rounded-2xl bg-white/70 text-muted-foreground flex items-center justify-center shrink-0">
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">
                    {s.quantity} × {product?.name ?? "Unknown"}
                  </div>
                  <div className="text-[0.72rem] text-muted-foreground">
                    {format(new Date(s.date), "d MMM yyyy")} · {CHANNEL_LABELS[s.channel]}
                  </div>
                </div>
                <div className="text-sm font-semibold tabular-nums shrink-0">
                  {fmtZAR(s.total)}
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
}
