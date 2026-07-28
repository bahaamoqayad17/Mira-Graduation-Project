"use client";

import ProviderOverviewClient from "@/app/[locale]/provider/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoProviderOverviewPageData } from "@/lib/demo/live-adapters";

export default function DemoProviderPage() {
  const { session, hydrated } = useDemoStore();

  if (!hydrated || !session) {
    return <div className="h-80 rounded-3xl border border-border/70 bg-card/40" />;
  }

  return (
    <ProviderOverviewClient
      data={getDemoProviderOverviewPageData(session.provider)}
      routeBase="/demo/provider"
    />
  );
}
