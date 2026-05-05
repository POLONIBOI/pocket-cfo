"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GlassCard } from "@/components/glass/GlassCard";
import { BgGradient } from "@/components/glass/BgGradient";
import { PocketCFOLogo } from "@/components/brand/PocketCFOLogo";
import { useAppStore } from "@/lib/store/useAppStore";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("busi@saltrivercoffee.co.za");
  const [password, setPassword] = useState("demo");
  const [submitting, setSubmitting] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setTimeout(() => {
      useAppStore.getState().signIn();
      router.replace("/dashboard");
    }, 320);
  }

  return (
    <div className="relative min-h-screen grid lg:grid-cols-5 overflow-hidden">
      <BgGradient />

      {/* Story column */}
      <div className="hidden lg:flex flex-col justify-between p-12 lg:col-span-3 relative">
        <PocketCFOLogo size={40} withWordmark />
        <div className="max-w-lg">
          <h1 className="text-5xl font-semibold tracking-tight leading-[1.05]">
            Your money,
            <br />
            <span className="text-primary">sorted.</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-md">
            A calmer way to run your small business in South Africa — track income,
            send invoices that get paid, and stay ahead of SARS without accounting jargon.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-4 text-sm">
            <Feature title="Invoicing" sub="SARS-compliant with 15% VAT, emailed or WhatsApp'd." />
            <Feature title="Expenses" sub="Snap a receipt. VAT claim tracked automatically." />
            <Feature title="Reports" sub="A plain-English answer to: did I make money?" />
          </div>
        </div>
        <div className="text-xs text-muted-foreground">
          Made for creative businesses in Cape Town, Jo'burg and beyond.
        </div>
      </div>

      {/* Form column */}
      <div className="flex items-center justify-center p-6 lg:col-span-2">
        <GlassCard variant="strong" className="w-full max-w-sm p-7">
          <div className="lg:hidden mb-5">
            <PocketCFOLogo size={34} withWordmark />
          </div>
          <h2 className="text-xl font-semibold tracking-tight">Welcome back</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in with any credentials to explore the demo.
          </p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-white/70 border-white/50 rounded-2xl h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-white/70 border-white/50 rounded-2xl h-11"
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? "Signing in…" : "Sign in"}
              {!submitting && <ArrowRight className="ml-1 h-4 w-4" />}
            </Button>
            <p className="text-[0.7rem] text-muted-foreground text-center pt-1">
              Demo only — no real auth.
            </p>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}

function Feature({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-white/55 border border-white/50 backdrop-blur-xl p-4">
      <div className="text-sm font-semibold">{title}</div>
      <div className="mt-1 text-xs text-muted-foreground leading-snug">{sub}</div>
    </div>
  );
}
