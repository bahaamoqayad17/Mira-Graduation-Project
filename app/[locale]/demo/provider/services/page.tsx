"use client";

import ProviderServicesClient from "@/app/[locale]/provider/services/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoProviderServicesPageData } from "@/lib/demo/live-adapters";

export default function DemoProviderServicesPage() {
  const { session, hydrated, updateSession } = useDemoStore();

  if (!hydrated || !session) {
    return <div className="h-80 rounded-3xl border border-border/70 bg-card/40" />;
  }

  return (
    <ProviderServicesClient
      data={getDemoProviderServicesPageData(session.provider)}
      routeBase="/demo/provider"
      availableRoutes={["/demo/provider/schedule"]}
      onSaveAssignments={async (assignedServiceIds) => {
        updateSession((current) => ({
          ...current,
          provider: {
            ...current.provider,
            services: current.provider.services.map((service) => ({
              ...service,
              enabled: assignedServiceIds.includes(service.id),
            })),
          },
        }));
      }}
    />
  );
}
