"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Check, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GlassCard } from "@/components/glass/GlassCard";
import { BgGradient } from "@/components/glass/BgGradient";
import { PocketCFOLogo } from "@/components/brand/PocketCFOLogo";
import { cn } from "@/lib/utils";

const INDUSTRIES = [
  "Food & Beverage",
  "Fashion & Textiles",
  "Ceramics / Craft",
  "Design & Print",
  "Photography / Media",
  "Services",
  "Other",
];

const STEPS = [
  { key: "welcome", label: "Welcome" },
  { key: "business", label: "Your business" },
  { key: "incubator", label: "Incubator?" },
] as const;

type StepKey = (typeof STEPS)[number]["key"];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<StepKey>("welcome");
  const [business, setBusiness] = useState("");
  const [industry, setIndustry] = useState("");
  const [incubator, setIncubator] = useState<"yes" | "no" | undefined>(undefined);

  const idx = STEPS.findIndex((s) => s.key === step);

  function finish() {
    router.replace("/dashboard");
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center p-6">
      <BgGradient />
      <div className="relative w-full max-w-xl">
        <div className="flex items-center justify-between mb-6">
          <PocketCFOLogo size={34} withWordmark />
          <div className="flex items-center gap-1.5">
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i <= idx ? "bg-primary w-8" : "bg-foreground/15 w-4",
                )}
              />
            ))}
          </div>
        </div>

        <GlassCard variant="strong" className="p-8">
          {step === "welcome" && (
            <div className="text-center space-y-5">
              <div className="mx-auto h-14 w-14 rounded-3xl bg-primary/15 text-primary flex items-center justify-center">
                <Sparkles className="h-6 w-6" />
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">
                Welcome to Pocket CFO
              </h2>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                Let&apos;s get your business set up in under a minute. No accounting
                background required.
              </p>
              <Button size="lg" className="w-full" onClick={() => setStep("business")}>
                Get started <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          )}

          {step === "business" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">
                  Tell us about your business
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  We&apos;ll use this to stamp invoices and customise your dashboard.
                </p>
              </div>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="biz-name">Business name</Label>
                  <Input
                    id="biz-name"
                    value={business}
                    onChange={(e) => setBusiness(e.target.value)}
                    placeholder="Salt River Coffee Roastery"
                    autoFocus
                    className="mt-1 bg-white/70 border-white/50 rounded-2xl h-11"
                  />
                </div>
                <div>
                  <Label>What do you make or do?</Label>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {INDUSTRIES.map((i) => {
                      const active = industry === i;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setIndustry(i)}
                          className={cn(
                            "rounded-2xl border px-3 py-2 text-sm text-left transition-colors",
                            active
                              ? "bg-primary/10 border-primary/40 text-primary font-medium"
                              : "bg-white/60 border-white/50 hover:bg-white/80",
                          )}
                        >
                          {i}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" className="flex-1" onClick={() => setStep("welcome")}>
                  Back
                </Button>
                <Button
                  className="flex-[2]"
                  disabled={!business || !industry}
                  onClick={() => setStep("incubator")}
                >
                  Continue <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === "incubator" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">
                  Are you part of an incubator?
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Connect to share monthly summaries with your programme manager. You
                  control what they can see.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {(["yes", "no"] as const).map((opt) => {
                  const active = incubator === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setIncubator(opt)}
                      className={cn(
                        "rounded-2xl border p-4 text-left transition-colors",
                        active
                          ? "bg-primary/10 border-primary/40"
                          : "bg-white/60 border-white/50 hover:bg-white/80",
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={cn(
                            "h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0",
                            active ? "bg-primary border-primary" : "border-muted-foreground/40",
                          )}
                        >
                          {active && <Check className="h-3 w-3 text-primary-foreground" />}
                        </div>
                        <div className="font-semibold">{opt === "yes" ? "Yes, I am" : "Not yet"}</div>
                      </div>
                      <div className="mt-2 text-xs text-muted-foreground">
                        {opt === "yes"
                          ? "Connect to The Craft + Design Institute or another incubator."
                          : "Skip for now — you can connect later from Settings."}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" className="flex-1" onClick={() => setStep("business")}>
                  Back
                </Button>
                <Button
                  className="flex-[2]"
                  disabled={!incubator}
                  onClick={finish}
                >
                  Take me in <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
