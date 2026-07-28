"use client";

import ProviderWaitlistClient from "@/app/[locale]/provider/waitlist/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoProviderWaitlistPageData } from "@/lib/demo/live-adapters";

export default function DemoProviderWaitlistPage() {
  const { session, hydrated } = useDemoStore();

  if (!hydrated || !session) {
    return <div className="h-80 rounded-3xl border border-border/70 bg-card/40" />;
  }

  return (
    <ProviderWaitlistClient
      data={getDemoProviderWaitlistPageData(session.provider)}
      routeBase="/demo/provider"
    />
  );
}
