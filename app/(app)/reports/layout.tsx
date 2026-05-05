"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CircleDollarSign,
  Home,
  ListChecks,
  ReceiptText,
  Wallet,
} from "lucide-react";

import { cn } from "@/lib/utils";

type IconType = React.ComponentType<{ className?: string }>;

interface Tab {
  href: string;
  label: string;
  sub: string;
  icon: IconType;
  /** True for /reports itself — matches only on exact pathname. */
  exact?: boolean;
}

const TABS: Tab[] = [
  {
    href: "/reports",
    label: "Overview",
    sub: "YTD profit + trends",
    icon: Home,
    exact: true,
  },
  {
    href: "/reports/trial-balance",
    label: "Trial balance",
    sub: "Where your books stand",
    icon: ListChecks,
  },
  {
    href: "/reports/profit-loss",
    label: "Profit & loss",
    sub: "Income vs expenses",
    icon: CircleDollarSign,
  },
  {
    href: "/reports/vat-summary",
    label: "VAT summary",
    sub: "VAT201 prep",
    icon: ReceiptText,
  },
  {
    href: "/reports/cash-flow",
    label: "Cash flow",
    sub: "Money in, money out",
    icon: Wallet,
  },
];

function isActive(pathname: string, tab: Tab): boolean {
  if (tab.exact) return pathname === tab.href;
  return pathname.startsWith(tab.href);
}

export default function ReportsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="space-y-5 pt-2">
      {/* Tab strip — persistent across all /reports/* routes */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {TABS.map((tab) => {
          const active = isActive(pathname, tab);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative rounded-[22px] p-4 backdrop-blur-xl transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                active
                  ? "bg-primary/12 border border-primary/35 shadow-[0_2px_12px_-4px_rgba(233,75,60,0.25)]"
                  : "bg-white/55 border border-white/50 hover:bg-white/75 hover:-translate-y-0.5 shadow-[0_1px_0_0_rgba(255,255,255,0.55)_inset]",
              )}
            >
              {/* Active indicator bar */}
              {active && (
                <span
                  className="absolute top-0 left-4 right-4 h-0.5 rounded-full bg-primary"
                  aria-hidden
                />
              )}
              <div className="flex items-center justify-between">
                <div
                  className={cn(
                    "h-9 w-9 rounded-2xl flex items-center justify-center transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-primary/15 text-primary",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                {active ? (
                  <span
                    className="h-2 w-2 rounded-full bg-primary"
                    aria-hidden
                  />
                ) : (
                  <span className="text-[0.6rem] uppercase tracking-widest text-muted-foreground/70 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                    open
                  </span>
                )}
              </div>
              <div
                className={cn(
                  "mt-3 text-sm font-semibold",
                  active && "text-primary",
                )}
              >
                {tab.label}
              </div>
              <div className="text-[0.7rem] text-muted-foreground mt-0.5">
                {tab.sub}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Active report content */}
      {children}
    </div>
  );
}
