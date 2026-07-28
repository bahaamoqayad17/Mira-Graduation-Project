"use client";

import {
  BadgeDollarSign,
  CalendarHeart,
  RefreshCcw,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ProviderGuidanceList from "@/components/provider/ProviderGuidanceList";
import ProviderMetricCard from "@/components/provider/ProviderMetricCard";
import type { ProviderGuestsPageData } from "@/types/provider";

export default function Client({
  data,
  routeBase = "/provider",
  availableRoutes,
}: {
  data: ProviderGuestsPageData;
  routeBase?: string;
  availableRoutes?: string[];
}) {
  const metricIcons = [UserRound, RefreshCcw, CalendarHeart, BadgeDollarSign] as const;
  const canNavigate = (href: string) =>
    !availableRoutes || availableRoutes.includes(href);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
          Guest intelligence
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Provider-side guest relationships for {data.businessName}
        </h1>
        <p className="max-w-4xl text-base leading-7 text-muted-foreground">
          This is the provider-facing guest view: booking history, spend context,
          repeat signals, and last-seen visibility without turning the page into
          a heavy CRM.
        </p>
      </div>

      {data.warning ? (
        <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {data.warning}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.metrics.map((metric, index) => (
          <ProviderMetricCard
            key={metric.label}
            icon={metricIcons[index] ?? Sparkles}
            label={metric.label}
            value={metric.value}
            note={metric.note}
            tone={metric.tone}
          />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Guest roster</CardTitle>
            <CardDescription>
              Live provider guest records returned by the current API.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.guests.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border/70 px-4 py-8 text-sm text-muted-foreground">
                No guests were returned for this provider and business.
              </div>
            ) : (
              data.guests.map((guest) => (
                <div
                  key={guest.id}
                  className="rounded-lg border border-border/70 bg-background/70 px-4 py-4"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <p className="font-medium">{guest.name}</p>
                      <p className="mt-1 text-sm text-primary">
                        {guest.totalBookings} total bookings - {guest.completedBookings} completed
                      </p>
                      <div className="mt-3 grid gap-1 text-sm text-muted-foreground">
                        <p>Email: {guest.email}</p>
                        <p>Phone: {guest.phone}</p>
                        <p>Last booking: {guest.lastBookingLabel}</p>
                        <p>Last seen: {guest.lastSeenLabel}</p>
                      </div>
                    </div>

                    <div className="space-y-2 text-left lg:text-right">
                      <p className="text-lg font-semibold">{guest.revenueLabel}</p>
                      <p className="text-sm text-muted-foreground">
                        Expected value: {guest.expectedRevenueLabel}
                      </p>
                      <Badge variant="outline">
                        {guest.cancelledBookings} cancelled
                      </Badge>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">How to use this page</CardTitle>
              <CardDescription>
                Keep the provider focused on relationships and retention.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ProviderGuidanceList
                items={[
                  "See who keeps coming back and who may be drifting.",
                  "Use last-seen and last-booking context before opening a conversation.",
                  "Understand guest value without exposing owner-only financial clutter.",
                ]}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Action shortcuts</CardTitle>
              <CardDescription>
                Move from guest context into the next operational page quickly.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
                {canNavigate(`${routeBase}/conversations`) ? (
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`${routeBase}/conversations`}>Open conversations</Link>
                  </Button>
                ) : null}
                {canNavigate(`${routeBase}/recovery`) ? (
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`${routeBase}/recovery`}>Open recovery</Link>
                  </Button>
                ) : null}
                {canNavigate(`${routeBase}/schedule`) ? (
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`${routeBase}/schedule`}>Open schedule</Link>
                  </Button>
                ) : null}
            </CardContent>
          </Card>

          {data.pagination ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Pagination status</CardTitle>
                <CardDescription>
                  Ready for later table controls when we add search and filters.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Showing page {data.pagination.page} of {data.pagination.totalPages}.
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
