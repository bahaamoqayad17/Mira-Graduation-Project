"use client";

import Client from "@/app/[locale]/provider/notifications/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { demoProviderWorld } from "@/lib/demo/provider/seed";
import { getDemoProviderEarningsPageData } from "@/lib/demo/live-adapters";

export default function DemoProviderNotificationsPage() {
  const { session, hydrated } = useDemoStore();

  if (!hydrated || !session) {
    return <div className="h-80 rounded-3xl border border-border/70 bg-card/40" />;
  }

  return (
    <Client
      data={getDemoProviderEarningsPageData(session.provider ?? demoProviderWorld)}
      routeBase="/demo/provider"
      availableRoutes={[]}
    />
  );
}
