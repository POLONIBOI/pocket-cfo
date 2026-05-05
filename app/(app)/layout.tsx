"use client";

import { useEffect, useState } from "react";

import { BgGradient } from "@/components/glass/BgGradient";
import { PageTransition } from "@/components/glass/PageTransition";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { CfoLauncher } from "@/components/cfo/CfoLauncher";
import { useAppStore } from "@/lib/store/useAppStore";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const result = useAppStore.persist.rehydrate();
    const finish = () => setHydrated(true);
    if (result && typeof (result as Promise<void>).then === "function") {
      (result as Promise<void>).then(finish);
    } else {
      finish();
    }
  }, []);

  return (
    <div className="flex min-h-screen">
      <BgGradient />
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar />
        <main className="flex-1 px-6 pb-8">
          <div className="mx-auto w-full max-w-[1600px]">
            {hydrated ? (
              <PageTransition>{children}</PageTransition>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                Loading…
              </div>
            )}
          </div>
        </main>
      </div>
      {hydrated && <CfoLauncher />}
    </div>
  );
}
