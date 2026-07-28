"use client";

import {
  ArrowRight,
  CalendarClock,
  CircleCheckBig,
  Hourglass,
  Sparkles,
  TimerReset,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import ProviderFeatureTile from "@/components/provider/ProviderFeatureTile";
import ProviderInfoCard from "@/components/provider/ProviderInfoCard";
import ProviderMetricCard from "@/components/provider/ProviderMetricCard";
import type { ProviderWaitlistPageData } from "@/types/provider";

const statusTone: Record<string, string> = {
  waiting: "border-primary/25 bg-primary/5 text-primary",
  contacted: "border-amber-500/25 bg-amber-500/10 text-amber-500",
  holding: "border-sky-500/25 bg-sky-500/10 text-sky-500",
  converted: "border-emerald-500/25 bg-emerald-500/10 text-emerald-500",
};

export default function Client({
  data,
  routeBase = "/provider",
}: {
  data: ProviderWaitlistPageData;
  routeBase?: string;
}) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
          Waitlist
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Keep openings from turning into empty chair time
        </h1>
        <p className="max-w-4xl text-base leading-7 text-muted-foreground">
          This is the live waitlist view for {data.businessName}. It stays focused
          on assigned demand, eligible demand, queue pressure, and what can still
          convert into booked time.
        </p>
      </div>

      {data.warning ? (
        <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {data.warning}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.metrics.map((metric, index) => {
          const icon =
            index === 0
              ? Hourglass
              : index === 1
                ? Users
                : index === 2
                  ? TimerReset
                  : CircleCheckBig;

          return (
            <ProviderMetricCard
              key={metric.label}
              icon={icon}
              label={metric.label}
              value={metric.value}
              note={metric.note}
              tone={metric.tone}
            />
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Waitlist queue</CardTitle>
            <CardDescription>
              Every row here comes from the live provider waitlist endpoint and
              shows the guest, the requested service, the preferred window, and
              the assignment scope.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.items.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border/70 px-4 py-8 text-sm text-muted-foreground">
                No waitlist entries were returned for this provider and business.
              </div>
            ) : (
              data.items.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-lg border border-border/70 bg-background/70 px-4 py-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-medium">{entry.guestName}</p>
                      <p className="mt-1 text-sm text-primary">
                        {entry.serviceName} - {entry.servicePriceLabel}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge
                        variant="outline"
                        className={
                          statusTone[entry.status] ??
                          "border-border/70 bg-background/70 text-muted-foreground"
                        }
                      >
                        {entry.status}
                      </Badge>
                      <Badge variant="outline" className="border-primary/25 bg-primary/5">
                        {entry.assignmentScopeLabel}
                      </Badge>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <ProviderInfoCard
                      label="Preferred date"
                      value={entry.preferredDateLabel}
                      valueClassName="mt-2 text-sm font-medium"
                    />
                    <ProviderInfoCard
                      label="Requested window"
                      value={entry.requestedWindow}
                      valueClassName="mt-2 text-sm font-medium"
                    />
                    <ProviderInfoCard
                      label="Provider scope"
                      value={entry.providerLabel}
                      valueClassName="mt-2 text-sm font-medium"
                    />
                    <ProviderInfoCard
                      label="Queue created"
                      value={entry.createdAtLabel}
                      valueClassName="mt-2 text-sm font-medium"
                    />
                  </div>

                  <div className="mt-4 rounded-lg border border-border/70 bg-background/80 px-3 py-3">
                    <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                      Provider note
                    </p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {entry.note}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Strongest current match</CardTitle>
              <CardDescription>
                This section stays simple for now and uses the first live waitlist
                item as the clearest next candidate.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.strongestMatch ? (
                <>
                  <div className="rounded-lg border border-primary/25 bg-primary/5 px-4 py-4">
                    <p className="font-medium">{data.strongestMatch.guestName}</p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {data.strongestMatch.serviceName} -{" "}
                      {data.strongestMatch.requestedWindow}
                    </p>
                    <p className="mt-3 text-sm text-muted-foreground">
                      {data.strongestMatch.note}
                    </p>
                  </div>
                  <Button asChild className="w-full">
                    <Link href={`${routeBase}/schedule`}>
                      Open schedule
                      <ArrowRight className="ms-2 h-4 w-4" />
                    </Link>
                  </Button>
                </>
              ) : (
                <div className="rounded-lg border border-dashed border-border/70 px-4 py-8 text-sm text-muted-foreground">
                  No current waitlist candidate is available.
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">What the backend already gives us</CardTitle>
              <CardDescription>
                This is the operational layer we can test right now.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  icon: Sparkles,
                  title: "Assignment scope",
                  body: "We can already distinguish entries directly assigned to this provider from entries that are only eligible matches.",
                },
                {
                  icon: CalendarClock,
                  title: "Preferred time windows",
                  body: "The current API already returns the preferred date and preferred time ranges needed to render provider-relevant queue context.",
                },
                {
                  icon: Users,
                  title: "Provider visibility",
                  body: "We can already show whether the queue item is attached to a provider or still floating inside the business waitlist.",
                },
              ].map((item) => (
                <ProviderFeatureTile
                  key={item.title}
                  icon={item.icon}
                  title={item.title}
                  body={item.body}
                />
              ))}

              {data.pagination ? (
                <ProviderInfoCard
                  label="Pagination status"
                  value={`Showing page ${data.pagination.page} of ${data.pagination.totalPages}.`}
                  valueClassName="mt-2 text-sm leading-6 text-muted-foreground"
                />
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
