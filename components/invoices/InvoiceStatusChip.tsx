import { cn } from "@/lib/utils";
import type { InvoiceStatus } from "@/lib/data/types";

const STYLES: Record<InvoiceStatus, string> = {
  draft: "bg-white/70 text-muted-foreground border border-white/60",
  sent: "bg-chart-4/15 text-chart-4",
  viewed: "bg-accent/20 text-accent",
  paid: "bg-primary/15 text-primary",
  overdue: "bg-destructive/15 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
};

const LABELS: Record<InvoiceStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  viewed: "Viewed",
  paid: "Paid",
  overdue: "Overdue",
  cancelled: "Cancelled",
};

export function InvoiceStatusChip({
  status,
  className,
}: {
  status: InvoiceStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.72rem] font-medium",
        STYLES[status],
        className,
      )}
    >
      {LABELS[status]}
    </span>
  );
}
