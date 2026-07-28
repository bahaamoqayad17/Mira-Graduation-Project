"use client";

import ProviderGuestsClient from "@/app/[locale]/provider/guests/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoProviderGuestsPageData } from "@/lib/demo/live-adapters";

export default function DemoProviderGuestsPage() {
  const { session, hydrated } = useDemoStore();

  if (!hydrated || !session) {
    return <div className="h-80 rounded-3xl border border-border/70 bg-card/40" />;
  }

  return (
    <ProviderGuestsClient
      data={getDemoProviderGuestsPageData(session.provider)}
      routeBase="/demo/provider"
      availableRoutes={["/demo/provider/schedule"]}
    />
  );
}
