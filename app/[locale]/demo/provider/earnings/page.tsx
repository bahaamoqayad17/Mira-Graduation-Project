"use client";

import ProviderEarningsClient from "@/app/[locale]/provider/earnings/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoProviderEarningsPageData } from "@/lib/demo/live-adapters";

export default function DemoProviderEarningsPage() {
  const { session, hydrated } = useDemoStore();

  if (!hydrated || !session) {
    return <div className="h-80 rounded-3xl border border-border/70 bg-card/40" />;
  }

  return (
    <ProviderEarningsClient
      data={getDemoProviderEarningsPageData(session.provider)}
      routeBase="/demo/provider"
      availableRoutes={[]}
    />
  );
}
