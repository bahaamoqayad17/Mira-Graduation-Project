"use client";

import SettingsClient from "@/app/[locale]/dashboard/settings/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoDashboardBusiness } from "@/lib/demo/live-adapters";

export default function DemoBusinessSettingsClient() {
  const { session, hydrated } = useDemoStore();

  if (!hydrated || !session) {
    return (
      <div className="space-y-6">
        <div className="h-24 rounded-2xl border border-border/70 bg-card/40" />
        <div className="h-80 rounded-2xl border border-border/70 bg-card/40" />
      </div>
    );
  }

  return (
    <SettingsClient
      initialKnowledgeBaseItems={[]}
      initialBusinessData={getDemoDashboardBusiness(session.business)}
      allowMutations={false}
      showKnowledgeBase
    />
  );
}
