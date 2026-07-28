"use client";

import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getProviderServicesDemo } from "@/lib/demo";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const sleep = (ms: number) =>
  new Promise((resolve) => window.setTimeout(resolve, ms));

export default function DemoProviderServicesClient({
  locale,
}: {
  locale: string;
}) {
  const { session, hydrated, updateSession } = useDemoStore();
  const [busyId, setBusyId] = useState<string | null>(null);

  const services = useMemo(() => {
    if (!hydrated || !session) return null;
    return getProviderServicesDemo(locale, session.provider);
  }, [hydrated, locale, session]);

  const toggleService = async (serviceId: string) => {
    if (!services) return;

    const target = services.services.find((service) => service.id === serviceId);
    if (!target) return;

    setBusyId(serviceId);
    await sleep(450);
    let nextEnabled = false;
    updateSession((current) => ({
      ...current,
      provider: {
        ...current.provider,
        services: current.provider.services.map((service) => {
          if (service.id !== serviceId) return service;
          nextEnabled = service.enabled === false ? true : false;
          return { ...service, enabled: nextEnabled };
        }),
      },
    }));
    setBusyId(null);
    toast.success(`${target.name} ${nextEnabled ? "enabled" : "disabled"}.`);
  };

  if (!hydrated || !session || !services) {
    return (
      <div className="space-y-6">
        <div className="h-24 rounded-2xl border border-border/70 bg-card/40" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-44 rounded-2xl border border-border/70 bg-card/40"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <Badge variant="outline" className="border-primary/25 bg-primary/5 text-primary">
          Provider demo / Services
        </Badge>
        <h2 className="text-3xl font-semibold tracking-tight">
          Provider services surface
        </h2>
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          This mock services view lets you enable and disable assigned services so
          the provider demo behaves more like a live assignment tool.
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {services.services.map((service) => (
          <Card key={service.id}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-lg font-semibold">{service.name}</h3>
                <span className="text-sm font-medium">{service.priceLabel}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {service.durationMinutes} minutes
              </p>
              <div className="mt-4 flex items-center justify-between gap-4">
                <span className="rounded-full border border-border/60 px-3 py-1 text-xs text-muted-foreground">
                  {service.enabled ? "Enabled" : "Disabled"}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busyId === service.id}
                  onClick={() => toggleService(service.id)}
                >
                  {busyId === service.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  Toggle
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
