"use client";

import PaymentsClient from "@/app/[locale]/dashboard/payments/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoBusinessPayments } from "@/lib/demo/live-adapters";

export default function DemoBusinessRevenueClient() {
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
    <PaymentsClient
      data={getDemoBusinessPayments(session.business)}
      checkoutState={{
        payment: null,
        sessionId: null,
        invoiceId: null,
        invoiceDetail: null,
        invoiceError: null,
      }}
      allowExternalActions={false}
    />
  );
}
