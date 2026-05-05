"use client";

import { usePathname, useRouter } from "next/navigation";
import { Bell, Plus, Search } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppStore } from "@/lib/store/useAppStore";

const ROUTE_TITLES: Array<[RegExp, string, string?]> = [
  [/^\/dashboard/, "Business health", "What it costs, what it sells, what's left."],
  [/^\/products\/new/, "New product", "Enter materials, labour time, and packaging."],
  [/^\/products\/[^/]+$/, "Product", "Cost breakdown and pricing health."],
  [/^\/products/, "Products", "True cost, margin, and suggested prices per item."],
  [/^\/calculator/, "Calculator", "Price a product in under a minute."],
  [/^\/scenarios/, "Scenarios", "What if prices, costs, or fixed costs change?"],
  [/^\/sales\/new/, "Record a sale", "Log what sold and at what price."],
  [/^\/sales/, "Sales", "What you've sold, channel by channel."],
  [/^\/fixed-costs/, "Fixed costs", "Monthly recurring — the bar you have to clear."],
  [/^\/production/, "Production capacity", "Hours you have to make product."],
  [/^\/invoices\/new/, "New invoice", "Build and send a SARS-compliant invoice."],
  [/^\/invoices\/[^/]+$/, "Invoice", "Preview and send."],
  [/^\/invoices/, "Invoices", "Track what's out, what's paid, and what's chasing."],
  [/^\/quotes\/new/, "New quote", "Put a price on paper — ready to convert."],
  [/^\/quotes\/[^/]+$/, "Quote", "Preview, send, or turn into an invoice."],
  [/^\/quotes/, "Quotes", "Estimates you've sent."],
  [/^\/income\/new/, "Log income", "Add money coming in."],
  [/^\/income/, "Income", "Money coming in this month."],
  [/^\/expenses\/new/, "Log expense", "Add money going out."],
  [/^\/expenses/, "Expenses", "Money going out this month."],
  [/^\/customers\/[^/]+$/, "Customer", ""],
  [/^\/customers/, "Customers", "Who you bill."],
  [/^\/reports/, "Did I make money?", "A plain-English look at your P&L."],
  [/^\/tax\/settings/, "Tax settings", "VAT status, numbers, financial year."],
  [/^\/tax/, "Tax (SARS)", "Where you stand on VAT and provisional tax."],
  [/^\/incubator/, "Incubator", "What your incubator can see."],
  [/^\/settings/, "Settings", "Business profile and preferences."],
];

function pageCopy(path: string): { title: string; sub?: string } {
  for (const [rx, title, sub] of ROUTE_TITLES) if (rx.test(path)) return { title, sub };
  return { title: "Pocket CFO" };
}

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const profile = useAppStore((s) => s.seed.profile);
  const { title, sub } = pageCopy(pathname);

  return (
    <header className="no-print sticky top-0 z-30 px-6 py-4">
      <div className="mx-auto w-full max-w-[1600px] flex items-center gap-4">
        <div className="flex-1 min-w-0">
          <h1 className="text-[1.55rem] font-semibold tracking-tight leading-tight">
            {title}
          </h1>
          {sub && (
            <p className="mt-0.5 text-sm text-muted-foreground">{sub}</p>
          )}
        </div>

        {/* Search pill */}
        <div className="relative hidden lg:block w-[280px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search invoices, customers, expenses…"
            className="pl-9 h-10 rounded-2xl bg-white/60 backdrop-blur-xl border-white/50 placeholder:text-muted-foreground/80"
          />
        </div>

        {/* Quick actions */}
        <DropdownMenu>
          <DropdownMenuTrigger
            className="inline-flex items-center justify-center gap-1.5 h-11 px-6 rounded-2xl text-[0.95rem] font-medium bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_1px_0_0_rgba(255,255,255,0.25)_inset,0_6px_16px_-8px_rgba(14,159,110,0.45)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Plus className="h-4 w-4" /> New
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem onClick={() => router.push("/invoices/new")}>
              New invoice
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/quotes/new")}>
              New quote
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/income/new")}>
              Log income
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/expenses/new")}>
              Log expense
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Bell */}
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-accent" />
        </Button>

        {/* Avatar */}
        <button
          className="flex items-center gap-2 rounded-2xl pl-1 pr-2 py-1 hover:bg-white/55 transition-colors"
          aria-label="Account"
        >
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
              {initials(profile.fullName)}
            </AvatarFallback>
          </Avatar>
          <div className="hidden xl:flex flex-col items-start leading-tight text-left">
            <span className="text-[0.78rem] font-medium">{profile.fullName}</span>
            <span className="text-[0.7rem] text-muted-foreground">
              {profile.subscriptionTier === "free" ? "Free" : profile.subscriptionTier === "pro" ? "Pro" : "Starter"}
            </span>
          </div>
        </button>
      </div>
    </header>
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
