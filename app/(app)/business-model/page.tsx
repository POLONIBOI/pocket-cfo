"use client";

import {
  Boxes,
  Cloud,
  HandHeart,
  Handshake,
  HeartHandshake,
  Leaf,
  Receipt,
  Sparkles,
  TrendingUp,
  Truck,
  Users,
  Workflow,
} from "lucide-react";

import { GlassCard } from "@/components/glass/GlassCard";
import { useAppStore } from "@/lib/store/useAppStore";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "primary" | "accent" | "danger" | "success";

interface SectionContent {
  title: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  bullets: string[];
  tone?: Tone;
}

const KEY_PARTNERS: SectionContent = {
  title: "Key Partners",
  hint: "Who you depend on.",
  icon: Handshake,
  bullets: [
    "Unparallel Trading — green coffee importers",
    "Capitec Business — banking",
    "CDI Business Support — incubator",
    "Khayelitsha Creative Co-op — weekend baristas",
  ],
};

const KEY_ACTIVITIES: SectionContent = {
  title: "Key Activities",
  hint: "What you do every week.",
  icon: Workflow,
  bullets: [
    "Roast small batches Tue & Fri",
    "Wholesale deliveries Mon, Wed, Fri",
    "Saturday market stall in Salt River",
  ],
};

const KEY_RESOURCES: SectionContent = {
  title: "Key Resources",
  hint: "What you can't do without.",
  icon: Boxes,
  bullets: [
    "Probat sample roaster",
    "Albert Road roastery (rented)",
    "Direct relationships with 3 farms",
  ],
};

const VALUE_PROPOSITIONS: SectionContent = {
  title: "Value Propositions",
  hint: "Why people choose you.",
  icon: Sparkles,
  tone: "primary",
  bullets: [
    "Specialty single-origins for cafés that care about quality",
    "Roasted-to-order — never sits longer than 7 days",
    "Direct-trade traceability you can tell your customers about",
    "Personal service — you'll talk to the roaster, not a CRM",
  ],
};

const CUSTOMER_RELATIONSHIPS: SectionContent = {
  title: "Customer Relationships",
  hint: "How you stay close.",
  icon: HeartHandshake,
  bullets: [
    "Monthly in-person check-ins with each café",
    "WhatsApp ordering — no portal hoops",
    "Tasting notes & pairing tips with every delivery",
  ],
};

const CHANNELS: SectionContent = {
  title: "Channels",
  hint: "How you reach customers.",
  icon: Truck,
  bullets: [
    "Direct B2B delivery (cafés, restaurants)",
    "Saturday Salt River market stall",
    "Online retail store (saltrivercoffee.co.za)",
  ],
};

const CUSTOMER_SEGMENTS: SectionContent = {
  title: "Customer Segments",
  hint: "Who you serve.",
  icon: Users,
  bullets: [
    "Specialty cafés in Cape Town (5 active)",
    "Walk-in retail at weekend markets",
    "Subscription home customers (~30)",
  ],
};

const COST_STRUCTURE: SectionContent = {
  title: "Cost Structure",
  hint: "What you pay every month.",
  icon: Receipt,
  tone: "accent",
  bullets: [
    "Green coffee — R12,500/mo",
    "Roastery rent — R6,800/mo",
    "Utilities — R1,620/mo",
    "Bookkeeper + weekend wages — R4,200/mo",
    "Subscriptions, insurance, marketing — R1,605/mo",
  ],
};

const REVENUE_STREAMS: SectionContent = {
  title: "Revenue Streams",
  hint: "Where the money comes in.",
  icon: TrendingUp,
  tone: "success",
  bullets: [
    "Wholesale 1kg & 500g bags — 60% of revenue",
    "Retail walk-in & markets — 20%",
    "Subscriptions — 15%",
    "Events & coffee carts — 5%",
  ],
};

const ENV_COSTS: SectionContent = {
  title: "Environmental Costs",
  hint: "What you take from the planet.",
  icon: Cloud,
  tone: "danger",
  bullets: [
    "Shipping carbon for green-coffee imports",
    "Roasting energy use (gas-fired drum)",
  ],
};

const SOCIETAL_COSTS: SectionContent = {
  title: "Societal Costs",
  hint: "What it takes from people.",
  icon: Users,
  tone: "danger",
  bullets: ["Foil-lined bag waste from retail packaging"],
};

const SOCIETAL_BENEFITS: SectionContent = {
  title: "Societal Benefits",
  hint: "What it gives back to people.",
  icon: HandHeart,
  tone: "success",
  bullets: [
    "Direct-trade premiums paid to farms",
    "Two part-time jobs in Salt River",
    "Free coffee training for incubator alumni",
  ],
};

const ENV_BENEFITS: SectionContent = {
  title: "Environmental Benefits",
  hint: "What it gives back to the planet.",
  icon: Leaf,
  tone: "success",
  bullets: [
    "Compostable bags trial (Q3 rollout)",
    "Coffee chaff donated for community compost",
  ],
};

export default function BusinessModelCanvasPage() {
  const business = useAppStore((s) => s.seed.business);

  return (
    <div className="space-y-5 pt-2">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-[0.7rem] uppercase tracking-widest text-muted-foreground font-medium">
          <Sparkles className="h-3 w-3 text-primary" /> Business model canvas
        </div>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">
          {business.name} — one page.
        </h2>
        <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
          Map who you serve, what you sell them, and what it costs you to do it.
          This is your scratchpad — a living view, not a finished plan.
        </p>
      </div>

      {/* Top tier — value, customers, what you do */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
        <Section content={KEY_PARTNERS} className="lg:col-span-1" />
        <div className="grid grid-rows-2 gap-3">
          <Section content={KEY_ACTIVITIES} />
          <Section content={KEY_RESOURCES} />
        </div>
        <Section content={VALUE_PROPOSITIONS} className="lg:col-span-1 ring-1 ring-primary/15" />
        <div className="grid grid-rows-2 gap-3">
          <Section content={CUSTOMER_RELATIONSHIPS} />
          <Section content={CHANNELS} />
        </div>
        <Section content={CUSTOMER_SEGMENTS} className="lg:col-span-1" />
      </div>

      {/* Middle tier — cost vs revenue */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Section content={COST_STRUCTURE} />
        <Section content={REVENUE_STREAMS} />
      </div>

      {/* Bottom tier — the "double bottom line" */}
      <div>
        <div className="flex items-center gap-2 text-[0.62rem] uppercase tracking-widest text-muted-foreground font-semibold mb-2 px-1">
          <span className="h-px flex-1 bg-foreground/15" />
          The double bottom line
          <span className="h-px flex-1 bg-foreground/15" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Section content={ENV_COSTS} />
          <Section content={SOCIETAL_COSTS} />
          <Section content={SOCIETAL_BENEFITS} />
          <Section content={ENV_BENEFITS} />
        </div>
      </div>

      {/* Footer note */}
      <div className="rounded-2xl bg-white/45 border border-white/50 px-4 py-3 flex items-start gap-2.5">
        <Sparkles className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
        <p className="text-xs text-muted-foreground leading-relaxed">
          Pre-filled from your business profile and recent expenses. In the live
          build, ask <span className="text-foreground font-medium">Pocket CFO</span>{" "}
          to refine any section — &ldquo;rewrite my value propositions for a wholesale
          audience&rdquo; or &ldquo;turn last month&apos;s expenses into a cost structure
          summary.&rdquo;
        </p>
      </div>
    </div>
  );
}

function Section({
  content,
  className,
}: {
  content: SectionContent;
  className?: string;
}) {
  const { title, hint, icon: Icon, bullets, tone = "neutral" } = content;

  const toneStyles = {
    neutral: {
      iconBg: "bg-white/70 text-muted-foreground",
      headerColor: "text-foreground/85",
    },
    primary: {
      iconBg: "bg-primary/15 text-primary",
      headerColor: "text-primary",
    },
    accent: {
      iconBg: "bg-accent/15 text-accent",
      headerColor: "text-accent",
    },
    danger: {
      iconBg: "bg-destructive/15 text-destructive",
      headerColor: "text-destructive/90",
    },
    success: {
      iconBg: "bg-emerald-500/15 text-emerald-700",
      headerColor: "text-emerald-700",
    },
  }[tone];

  return (
    <GlassCard
      interactive
      padded={false}
      className={cn("p-3.5 flex flex-col gap-2 min-h-[160px]", className)}
    >
      <header className="flex items-start gap-2">
        <div
          className={cn(
            "h-7 w-7 rounded-2xl flex items-center justify-center shrink-0",
            toneStyles.iconBg,
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div
            className={cn(
              "text-[0.62rem] uppercase tracking-widest font-semibold",
              toneStyles.headerColor,
            )}
          >
            {title}
          </div>
          <div className="text-[0.65rem] text-muted-foreground leading-snug mt-0.5">
            {hint}
          </div>
        </div>
      </header>
      <ul className="space-y-1.5 text-xs leading-relaxed text-foreground/85">
        {bullets.map((b, i) => (
          <li key={i} className="flex gap-1.5">
            <span
              className={cn(
                "mt-1.5 h-1 w-1 rounded-full shrink-0",
                tone === "primary" && "bg-primary",
                tone === "accent" && "bg-accent",
                tone === "danger" && "bg-destructive/60",
                tone === "success" && "bg-emerald-500",
                tone === "neutral" && "bg-foreground/30",
              )}
            />
            <span>{b}</span>
          </li>
        ))}
      </ul>
    </GlassCard>
  );
}
