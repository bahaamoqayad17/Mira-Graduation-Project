"use client";

import Client from "@/app/[locale]/provider/businesses/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { demoProviderWorld } from "@/lib/demo/provider/seed";
import { getDemoProviderShellData } from "@/lib/demo/live-adapters";

export default function DemoProviderBusinessesPage() {
  const { session, hydrated, updateSession } = useDemoStore();

  if (!hydrated || !session) {
    return <div className="h-80 rounded-3xl border border-border/70 bg-card/40" />;
  }

  return (
    <Client
      data={getDemoProviderShellData(session.provider ?? demoProviderWorld)}
      onBusinessChange={(businessId) => {
        updateSession((current) => ({
          ...current,
          provider: {
            ...current.provider,
            activeBusinessId: businessId,
          },
        }));
      }}
    />
  );
}
