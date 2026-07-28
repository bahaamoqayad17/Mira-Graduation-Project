"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  BadgeCheck,
  Loader2,
  Save,
  Scissors,
  Sparkles,
  Tag,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { updateProviderServices } from "@/actions/provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ProviderGuidanceList from "@/components/provider/ProviderGuidanceList";
import ProviderMetricCard from "@/components/provider/ProviderMetricCard";
import type { ProviderServicesPageData } from "@/types/provider";

export default function Client({
  data,
  routeBase = "/provider",
  onSaveAssignments,
  availableRoutes,
}: {
  data: ProviderServicesPageData;
  routeBase?: string;
  onSaveAssignments?: (assignedServiceIds: string[]) => Promise<void> | void;
  availableRoutes?: string[];
}) {
  const router = useRouter();
  const [services, setServices] = useState(data.services);
  const [isPending, startTransition] = useTransition();
  const canNavigate = (href: string) =>
    !availableRoutes || availableRoutes.includes(href);

  useEffect(() => {
    setServices(data.services);
  }, [data.services]);

  const assignedCount = useMemo(
    () => services.filter((service) => service.assigned).length,
    [services],
  );

  const metrics = useMemo(
    () => [
      {
        icon: Scissors,
        label: "Assigned services",
        value: String(assignedCount),
        note: "Currently enabled for this provider in the selected business.",
        tone: "blue" as const,
      },
      {
        icon: TrendingUp,
        label: "Top demand",
        value:
          data.metrics.find((metric) => metric.label === "Top demand")?.value ??
          "Not available yet",
        note: "Highest-demand service returned by the current API.",
        tone: "green" as const,
      },
      {
        icon: Tag,
        label: "Highest ticket",
        value:
          data.metrics.find((metric) => metric.label === "Highest ticket")?.value ??
          "$0",
        note: "Largest service value currently visible here.",
        tone: "amber" as const,
      },
      {
        icon: BadgeCheck,
        label: "Active status",
        value: `${services.length > 0 ? Math.round((assignedCount / services.length) * 100) : 0}%`,
        note: "Share of visible services enabled for this provider.",
        tone: "violet" as const,
      },
    ],
    [assignedCount, data.metrics, services.length],
  );

  const handleSave = () => {
    startTransition(async () => {
      const assignedServiceIds = services
        .filter((service) => service.assigned)
        .map((service) => service.id);

      if (onSaveAssignments) {
        await onSaveAssignments(assignedServiceIds);
        toast.success("Provider services updated.");
        return;
      }

      const result = await updateProviderServices({
        assignedServiceIds,
      });

      if (!result.success) {
        toast.error(result.error || "Failed to update provider services.");
        return;
      }

      toast.success("Provider services updated.");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
            Services
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            The services you can perform in {data.businessName}
          </h1>
          <p className="max-w-3xl text-base leading-7 text-muted-foreground">
            This stays provider-scoped. The goal is to show exactly what can be
            booked under your name inside the selected business, then let you
            adjust that assignment cleanly when the backend supports it.
          </p>
        </div>
        <Button type="button" onClick={handleSave} disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 className="me-2 h-4 w-4 animate-spin" />
              Saving
            </>
          ) : (
            <>
              <Save className="me-2 h-4 w-4" />
              Save assignments
            </>
          )}
        </Button>
      </div>

      {data.warning ? (
        <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {data.warning}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <ProviderMetricCard
            key={metric.label}
            icon={metric.icon}
            label={metric.label}
            value={metric.value}
            note={metric.note}
            tone={metric.tone}
            valueClassName={
              metric.label === "Top demand" ? "text-xl sm:text-2xl leading-snug" : undefined
            }
          />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Service assignment catalog</CardTitle>
            <CardDescription>
              Toggle what is active for this provider, then save the assignment set.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {services.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border/70 px-4 py-8 text-sm text-muted-foreground">
                No services were returned for this provider and business.
              </div>
            ) : (
              services.map((service) => (
                <button
                  key={service.id}
                  type="button"
                  onClick={() =>
                    setServices((current) =>
                      current.map((item) =>
                        item.id === service.id
                          ? { ...item, assigned: !item.assigned }
                          : item,
                      ),
                    )
                  }
                  className="w-full rounded-lg border border-border/70 bg-background/70 px-4 py-4 text-start transition-colors hover:border-primary/20"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{service.name}</p>
                        <Badge variant={service.assigned ? "default" : "outline"}>
                          {service.assigned ? "assigned" : "not assigned"}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {service.durationLabel} - {service.demandLabel}
                      </p>
                    </div>
                    <p className="text-lg font-semibold">{service.priceLabel}</p>
                  </div>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <CardTitle className="text-xl">What this page should stay focused on</CardTitle>
              </div>
              <CardDescription>
                Provider-side service management should stay operational.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ProviderGuidanceList
                items={[
                  "Providers should clearly know what can be booked under their name in the current business.",
                  "Assigned services should switch cleanly when the business context changes.",
                  "Duration and ticket size should be easy to scan without turning this into an owner pricing screen.",
                ]}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Action shortcuts</CardTitle>
              <CardDescription>
                Stay close to the pages where service mix affects operations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
                {canNavigate(`${routeBase}/schedule`) ? (
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`${routeBase}/schedule`}>Open schedule</Link>
                  </Button>
                ) : null}
                {canNavigate(`${routeBase}/performance`) ? (
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`${routeBase}/performance`}>Open performance</Link>
                  </Button>
                ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
