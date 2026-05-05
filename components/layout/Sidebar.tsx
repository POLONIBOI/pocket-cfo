"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Calculator,
  ChevronDown,
  Factory,
  FileText,
  Home,
  LayoutGrid,
  Package,
  PiggyBank,
  Receipt,
  ScrollText,
  Settings,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Sparkles,
  TrendingUp,
  Users,
  WalletCards,
} from "lucide-react";

import { PocketCFOLogo } from "@/components/brand/PocketCFOLogo";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/lib/store/useAppStore";

type IconType = React.ComponentType<{ className?: string }>;

type NavLeaf = {
  label: string;
  href: string;
  icon: IconType;
};

type NavNode = NavLeaf & {
  group: "main" | "pricing" | "money" | "account";
  children?: NavLeaf[];
};

const NAV: NavNode[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: Home,
    group: "main",
    children: [
      { label: "Calculator", href: "/calculator", icon: Calculator },
      { label: "Scenarios", href: "/scenarios", icon: Sliders },
      { label: "Business Model Canvas", href: "/business-model", icon: LayoutGrid },
    ],
  },
  { label: "Products", href: "/products", icon: Package, group: "pricing" },
  { label: "Sales", href: "/sales", icon: ShoppingBag, group: "pricing" },
  { label: "Fixed costs", href: "/fixed-costs", icon: Factory, group: "pricing" },
  { label: "Invoices", href: "/invoices", icon: FileText, group: "money" },
  { label: "Quotes", href: "/quotes", icon: ScrollText, group: "money" },
  { label: "Income", href: "/income", icon: PiggyBank, group: "money" },
  { label: "Expenses", href: "/expenses", icon: Receipt, group: "money" },
  { label: "Customers", href: "/customers", icon: Users, group: "money" },
  { label: "Reports", href: "/reports", icon: TrendingUp, group: "account" },
  { label: "Tax (SARS)", href: "/tax", icon: ShieldCheck, group: "account" },
  { label: "Incubator", href: "/incubator", icon: Sparkles, group: "account" },
  { label: "Settings", href: "/settings", icon: Settings, group: "account" },
];

export function Sidebar() {
  const pathname = usePathname();
  const business = useAppStore((s) => s.seed.business);

  // One expansion state per top-level node that has children. Auto-expand when
  // the current route matches the parent or any of its children.
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const item of NAV) {
      if (!item.children) continue;
      init[item.href] =
        pathname.startsWith(item.href) ||
        item.children.some((c) => pathname.startsWith(c.href));
    }
    return init;
  });

  // Re-expand when nav changes route into a child (e.g. external link).
  useEffect(() => {
    setExpanded((prev) => {
      const next = { ...prev };
      for (const item of NAV) {
        if (!item.children) continue;
        const onChild = item.children.some((c) => pathname.startsWith(c.href));
        if (onChild) next[item.href] = true;
      }
      return next;
    });
  }, [pathname]);

  const groups: Array<{
    key: "main" | "pricing" | "money" | "account";
    label: string | null;
  }> = [
    { key: "main", label: null },
    { key: "pricing", label: "Pricing & profit" },
    { key: "money", label: "Money in / out" },
    { key: "account", label: "Business" },
  ];

  return (
    <aside className="no-print shrink-0 w-64 h-screen sticky top-0 z-40 p-3">
      <div className="h-full rounded-[28px] glass flex flex-col overflow-hidden">
        {/* Brand */}
        <div className="px-5 pt-5 pb-4">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 text-foreground hover:opacity-80 transition-opacity"
          >
            <PocketCFOLogo size={34} withWordmark />
          </Link>
        </div>

        {/* Business pill — shows the active business */}
        <div className="px-3 mb-2">
          <div className="rounded-2xl bg-white/55 border border-white/50 px-3 py-2 flex items-center gap-2.5">
            <WalletCards className="h-4 w-4 text-primary shrink-0" />
            <div className="min-w-0">
              <div className="text-[0.78rem] font-semibold truncate leading-tight">
                {business.tradingName ?? business.name}
              </div>
              <div className="text-[0.65rem] text-muted-foreground truncate">
                {business.city} · {business.currency}
              </div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto no-scrollbar px-3 py-2 space-y-4">
          {groups.map((g) => {
            const items = NAV.filter((i) => i.group === g.key);
            return (
              <div key={g.key}>
                {g.label && (
                  <div className="px-2 mb-1.5 text-[0.62rem] uppercase tracking-widest text-muted-foreground/80">
                    {g.label}
                  </div>
                )}
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const active = pathname.startsWith(item.href);
                    const Icon = item.icon;
                    const hasChildren = !!item.children?.length;
                    const isExpanded = hasChildren && expanded[item.href];

                    return (
                      <li key={item.label}>
                        <div className="relative flex items-center">
                          <Link
                            href={item.href}
                            className={cn(
                              "group flex flex-1 items-center gap-3 rounded-2xl px-3 py-2 text-[0.88rem] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                              active
                                ? "bg-primary text-primary-foreground font-medium shadow-[0_1px_0_0_rgba(255,255,255,0.25)_inset,0_4px_14px_-6px_rgba(14,159,110,0.5)]"
                                : "text-foreground/80 hover:bg-white/55 hover:text-foreground",
                              hasChildren && "pr-9",
                            )}
                          >
                            <Icon
                              className={cn(
                                "h-4 w-4 shrink-0 transition-colors",
                                active
                                  ? "text-primary-foreground"
                                  : "text-muted-foreground",
                              )}
                            />
                            <span>{item.label}</span>
                          </Link>
                          {hasChildren && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpanded((prev) => ({
                                  ...prev,
                                  [item.href]: !prev[item.href],
                                }))
                              }
                              className={cn(
                                "absolute right-1.5 h-7 w-7 rounded-xl flex items-center justify-center transition-colors",
                                active
                                  ? "text-primary-foreground/80 hover:bg-white/15"
                                  : "text-muted-foreground hover:bg-white/55",
                              )}
                              aria-label={
                                isExpanded
                                  ? `Collapse ${item.label}`
                                  : `Expand ${item.label}`
                              }
                              aria-expanded={isExpanded}
                            >
                              <ChevronDown
                                className={cn(
                                  "h-3.5 w-3.5 transition-transform duration-200",
                                  isExpanded ? "rotate-0" : "-rotate-90",
                                )}
                              />
                            </button>
                          )}
                        </div>

                        {hasChildren && isExpanded && (
                          <ul className="mt-0.5 ml-5 pl-3 border-l border-white/40 space-y-0.5">
                            {item.children!.map((child) => {
                              const childActive = pathname.startsWith(child.href);
                              const ChildIcon = child.icon;
                              return (
                                <li key={child.href}>
                                  <Link
                                    href={child.href}
                                    className={cn(
                                      "flex items-center gap-2.5 rounded-2xl px-2.5 py-1.5 text-[0.82rem] transition-all duration-150",
                                      childActive
                                        ? "bg-primary/12 text-primary font-medium"
                                        : "text-foreground/75 hover:bg-white/55 hover:text-foreground",
                                    )}
                                  >
                                    <ChildIcon
                                      className={cn(
                                        "h-3.5 w-3.5 shrink-0",
                                        childActive
                                          ? "text-primary"
                                          : "text-muted-foreground",
                                      )}
                                    />
                                    <span className="truncate">{child.label}</span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Footer — setup pill (re-opens onboarding wizard, pre-filled) */}
        <div className="px-3 pb-3">
          <Link
            href="/setup"
            className={cn(
              "group block rounded-2xl border px-3 py-2.5 transition-colors",
              pathname.startsWith("/setup")
                ? "bg-primary/10 border-primary/30"
                : "bg-white/50 border-white/50 hover:bg-white/70",
            )}
          >
            <div className="flex items-center gap-2">
              <Settings2
                className={cn(
                  "h-3.5 w-3.5 transition-colors",
                  pathname.startsWith("/setup")
                    ? "text-primary"
                    : "text-muted-foreground group-hover:text-primary",
                )}
              />
              <div className="text-[0.72rem] font-semibold">Setup & business</div>
            </div>
            <div className="mt-0.5 text-[0.65rem] text-muted-foreground inline-flex items-center gap-1">
              <Sparkles className="h-2.5 w-2.5 text-primary/70" />
              Connected to CDI · Business Support
            </div>
          </Link>
        </div>
      </div>
    </aside>
  );
}
