"use client";

import AvailabilityClient from "@/app/[locale]/dashboard/availability/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoBusinessAvailability } from "@/lib/demo/live-adapters";

export default function DemoBusinessAvailabilityPage() {
  const { session, hydrated } = useDemoStore();

  if (!hydrated || !session) {
    return <div className="h-96 rounded-3xl border border-border/70 bg-card/40" />;
  }

  return (
    <AvailabilityClient
      initialData={getDemoBusinessAvailability(session.business)}
      allowMutations={false}
    />
  );
}
