"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Camera,
  Check,
  Lightbulb,
  Package,
  PencilLine,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { useAppStore } from "@/lib/store/useAppStore";
import {
  SEED_CONVERSATION,
  type ChatMessage,
  type ProductProposal,
} from "@/lib/cfo/seedConversation";
import { fmtZAR } from "@/lib/money";
import { cn } from "@/lib/utils";

export function CfoLauncher() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(SEED_CONVERSATION);
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const createProduct = useAppStore((s) => s.createProduct);

  // Scroll to bottom when messages change or drawer opens.
  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, open]);

  function handleApply(messageId: string, proposal: ProductProposal) {
    // Translate the proposal into a real Product write.
    const created = createProduct({
      name: proposal.name,
      sku: proposal.name
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "-")
        .slice(0, 12),
      description: proposal.description,
      category: proposal.category,
      imageColor: "lavender",
      materials:
        proposal.materialsCost > 0
          ? [
              {
                id: "m1",
                name: "Materials",
                quantity: 1,
                unit: "unit",
                unitPrice: proposal.materialsCost,
              },
            ]
          : [],
      labourTasks:
        proposal.labourMinutes > 0
          ? [
              {
                id: "l1",
                name: "Production",
                timeMinutes: proposal.labourMinutes,
                hourlyRate: proposal.hourlyRate,
              },
            ]
          : [],
      packaging:
        proposal.packagingCost > 0
          ? [
              {
                id: "p1",
                name: "Packaging",
                quantity: 1,
                unit: "unit",
                unitPrice: proposal.packagingCost,
              },
            ]
          : [],
      otherCosts: [],
      retailPrice: proposal.retailPrice,
      unitsSoldLast30Days: 0,
      isActive: true,
    });

    setMessages((prev) => {
      const next = prev.map((m) =>
        m.id === messageId ? { ...m, appliedProductId: created.id } : m,
      );
      next.push({
        id: `ack-${Date.now()}`,
        role: "assistant",
        content: `Saved **${proposal.name}**. It's on your products list now. Want me to suggest a wholesale price too?`,
      });
      return next;
    });
    toast.success(`${proposal.name} saved.`);
  }

  function handleSkip(messageId: string) {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, skipped: true } : m)),
    );
  }

  function handleSend() {
    const text = draft.trim();
    if (!text) return;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", content: text },
      {
        id: `a-${Date.now()}`,
        role: "assistant",
        content:
          "_(Demo) The chat backend isn't wired up here — the Pocket CFO is showing canned content. The proposal above is fully functional._",
      },
    ]);
    setDraft("");
  }

  return (
    <>
      {/* Floating action button — bottom right, persistent */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "no-print fixed bottom-5 right-5 z-50 group",
          "h-14 px-5 inline-flex items-center gap-2 rounded-full",
          "bg-primary text-primary-foreground shadow-[0_8px_28px_-6px_rgba(233,75,60,0.55)]",
          "hover:shadow-[0_12px_32px_-4px_rgba(233,75,60,0.65)] hover:-translate-y-0.5",
          "transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
          open && "opacity-0 pointer-events-none",
        )}
        aria-label="Open Pocket CFO chat"
      >
        <Sparkles className="h-4 w-4" />
        <span className="text-sm font-semibold">Pocket CFO</span>
        <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-background animate-pulse" />
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          showCloseButton={false}
          className="w-full sm:max-w-[440px] p-0 bg-background/85 backdrop-blur-xl border-l border-white/40"
        >
          <div className="flex h-full flex-col">
            {/* Header */}
            <header className="px-5 py-4 border-b border-white/30 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold">Pocket CFO</div>
                  <div className="text-[0.65rem] text-muted-foreground inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary inline-block" />
                    Online · uses your business context
                  </div>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="h-9 w-9 rounded-2xl hover:bg-white/55 flex items-center justify-center text-muted-foreground"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
              {messages.map((m) => (
                <MessageBubble
                  key={m.id}
                  message={m}
                  onApply={handleApply}
                  onSkip={handleSkip}
                />
              ))}
            </div>

            {/* Composer */}
            <div className="border-t border-white/30 p-3">
              <div className="rounded-3xl bg-white/65 border border-white/50 px-2 pl-3 py-1.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    toast.message("Scan stub", {
                      description:
                        "In the demo, the receipt scan modal lives on the Expenses page.",
                    })
                  }
                  className="h-8 w-8 rounded-full hover:bg-white/70 flex items-center justify-center text-muted-foreground"
                  aria-label="Scan a receipt"
                  title="Scan a receipt"
                >
                  <Camera className="h-4 w-4" />
                </button>
                <Input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Ask anything, or describe what to log…"
                  className="flex-1 border-0 bg-transparent rounded-full h-9 text-sm"
                />
                <Button
                  size="icon-sm"
                  onClick={handleSend}
                  disabled={!draft.trim()}
                  aria-label="Send"
                >
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="mt-2 px-2 text-[0.65rem] text-muted-foreground inline-flex items-center gap-1">
                <Lightbulb className="h-2.5 w-2.5" />
                Try: "log R350 fuel" · "what's my margin on House Blend?" ·
                "scan this receipt"
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function MessageBubble({
  message,
  onApply,
  onSkip,
}: {
  message: ChatMessage;
  onApply: (id: string, proposal: ProductProposal) => void;
  onSkip: (id: string) => void;
}) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-primary/12 border border-primary/15 px-3.5 py-2.5 text-sm">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2.5">
      <div className="h-7 w-7 rounded-2xl bg-primary/15 text-primary flex items-center justify-center shrink-0 mt-0.5">
        <Sparkles className="h-3 w-3" />
      </div>
      <div className="flex-1 min-w-0 space-y-2.5">
        <div className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
          <FormattedText text={message.content} />
        </div>
        {message.proposal && (
          <ProposalCard
            messageId={message.id}
            proposal={message.proposal}
            applied={!!message.appliedProductId}
            appliedProductId={message.appliedProductId}
            skipped={!!message.skipped}
            onApply={onApply}
            onSkip={onSkip}
          />
        )}
      </div>
    </div>
  );
}

function ProposalCard({
  messageId,
  proposal,
  applied,
  appliedProductId,
  skipped,
  onApply,
  onSkip,
}: {
  messageId: string;
  proposal: ProductProposal;
  applied: boolean;
  appliedProductId?: string;
  skipped: boolean;
  onApply: (id: string, proposal: ProductProposal) => void;
  onSkip: (id: string) => void;
}) {
  const labourCost = (proposal.labourMinutes / 60) * proposal.hourlyRate;
  const totalCost = proposal.materialsCost + labourCost + proposal.packagingCost;
  const profit = proposal.retailPrice - totalCost;
  const margin = proposal.retailPrice > 0 ? (profit / proposal.retailPrice) * 100 : 0;

  return (
    <div
      className={cn(
        "rounded-2xl border bg-white/65 backdrop-blur-sm overflow-hidden",
        applied && "border-primary/30 bg-primary/5",
        skipped && "opacity-60",
        !applied && !skipped && "border-accent/30",
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-white/40">
        <div
          className={cn(
            "h-7 w-7 rounded-xl flex items-center justify-center shrink-0",
            applied ? "bg-primary text-primary-foreground" : "bg-accent/15 text-accent",
          )}
        >
          {applied ? <Check className="h-3.5 w-3.5" /> : <Package className="h-3.5 w-3.5" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[0.62rem] uppercase tracking-widest font-semibold text-muted-foreground">
            {applied ? "Saved" : skipped ? "Skipped" : "Proposal · new product"}
          </div>
          <div className="text-sm font-semibold truncate">{proposal.name}</div>
        </div>
      </div>

      {/* Body */}
      <div className="px-3.5 py-3 space-y-2.5">
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
          <Row label="Materials" value={fmtZAR(proposal.materialsCost)} />
          <Row
            label="Labour"
            value={fmtZAR(labourCost)}
            sub={`${proposal.labourMinutes}min @ R${proposal.hourlyRate}/h`}
          />
          <Row label="Packaging" value={fmtZAR(proposal.packagingCost)} />
          <Row label="Retail price" value={fmtZAR(proposal.retailPrice)} bold />
        </div>
        <div className="rounded-xl bg-white/55 border border-white/50 px-3 py-2 flex items-center justify-between">
          <div>
            <div className="text-[0.62rem] uppercase tracking-widest text-muted-foreground font-semibold">
              Profit / unit
            </div>
            <div className="text-base font-semibold tabular-nums text-primary">
              +{fmtZAR(profit)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[0.62rem] uppercase tracking-widest text-muted-foreground font-semibold">
              Margin
            </div>
            <div
              className={cn(
                "text-base font-semibold tabular-nums",
                margin >= 30 ? "text-primary" : margin >= 15 ? "text-accent" : "text-destructive",
              )}
            >
              {margin.toFixed(1)}%
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      {!applied && !skipped && (
        <div className="px-3.5 pb-3 flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => onSkip(messageId)}
          >
            <X className="h-3.5 w-3.5" /> Skip
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() =>
              toast.message("Edit stub", {
                description:
                  "In the live build this opens a prefilled product form.",
              })
            }
          >
            <PencilLine className="h-3.5 w-3.5" /> Edit
          </Button>
          <Button
            size="sm"
            className="flex-1"
            onClick={() => onApply(messageId, proposal)}
          >
            <Check className="h-3.5 w-3.5" /> Apply
          </Button>
        </div>
      )}
      {applied && appliedProductId && (
        <div className="px-3.5 pb-3">
          <Link
            href={`/products/${appliedProductId}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            View product <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      )}
    </div>
  );
}

function Row({
  label,
  value,
  sub,
  bold,
}: {
  label: string;
  value: string;
  sub?: string;
  bold?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-muted-foreground">
        {label}
        {sub && <span className="text-[0.62rem] ml-1">· {sub}</span>}
      </span>
      <span
        className={cn(
          "tabular-nums",
          bold ? "font-semibold text-foreground" : "text-foreground/85",
        )}
      >
        {value}
      </span>
    </div>
  );
}

/** Minimal markdown — turns **bold** into <strong> and preserves newlines. */
function FormattedText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|_[^_]+_)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={i} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("_") && part.endsWith("_")) {
          return (
            <em key={i} className="text-muted-foreground italic">
              {part.slice(1, -1)}
            </em>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

