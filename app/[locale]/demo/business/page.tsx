"use client";

import DashboardClient from "@/app/[locale]/dashboard/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import {
  getDemoDashboardBillingSummary,
  getDemoDashboardOverview,
} from "@/lib/demo/live-adapters";

export default function DemoBusinessPage() {
  const { session, hydrated } = useDemoStore();

  if (!hydrated || !session) {
    return <div className="h-80 rounded-3xl border border-border/70 bg-card/40" />;
  }

  return (
    <DashboardClient
      data={getDemoDashboardOverview(session.business)}
      billingSummary={getDemoDashboardBillingSummary(session.business)}
      routeBase="/demo/business"
    />
  );
}
