"use client";

import { useMemo } from "react";
import { CalendarClock, Clock3, Users, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import ProviderMetricCard from "@/components/provider/ProviderMetricCard";
import ProviderOverviewBriefing from "@/components/provider/overview/ProviderOverviewBriefing";
import ProviderOverviewQuickActions from "@/components/provider/overview/ProviderOverviewQuickActions";
import type { ProviderOverviewPageData } from "@/types/provider";

const toCurrency = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);

const toDisplayTime = (value: string, timeZone: string) =>
  new Date(value).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  });

const parseMinutes = (value: string) => {
  const [hours, minutes] = value
    .split(":")
    .map((part) => Number.parseInt(part, 10));
  return (hours || 0) * 60 + (minutes || 0);
};

const minutesToLabel = (minutes: number) => {
  const hours24 = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const suffix = hours24 >= 12 ? "PM" : "AM";
  const normalizedHour = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${normalizedHour}:${String(mins).padStart(2, "0")} ${suffix}`;
};

type CalendarRow = {
  kind: "booking" | "open" | "closed";
  sortKey: string;
  startLabel: string;
  title: string;
  subtitle: string;
  detail: string;
  status: string;
};

const getCalendarRows = (data: ProviderOverviewPageData): CalendarRow[] => {
  const { overview } = data;
  const timeZone = overview.business.timezone;

  const bookingRows: CalendarRow[] = overview.todayCalendar.bookings.map(
    (booking) => ({
      kind: "booking",
      sortKey: booking.startAt,
      startLabel: toDisplayTime(booking.startAt, timeZone),
      title: booking.customerName,
      subtitle: booking.serviceName,
      detail: `${toDisplayTime(booking.startAt, timeZone)} - ${toDisplayTime(booking.endAt, timeZone)} - ${toCurrency(booking.amount, overview.business.currency)}`,
      status: booking.status.replace(/_/g, " "),
    }),
  );

  const openRows: CalendarRow[] = overview.todayCalendar.openBlocks.map(
    (block) => ({
      kind: "open",
      sortKey: block.startAt,
      startLabel: toDisplayTime(block.startAt, timeZone),
      title: "Open slot",
      subtitle: "Available booking window",
      detail: `${toDisplayTime(block.startAt, timeZone)} - ${toDisplayTime(block.endAt, timeZone)}`,
      status: "open",
    }),
  );

  const closedRows: CalendarRow[] = overview.todayCalendar.closedBlocks.map(
    (block) => ({
      kind: "closed",
      sortKey: block.startAt,
      startLabel: toDisplayTime(block.startAt, timeZone),
      title: "Closed block",
      subtitle: "Outside provider availability",
      detail: `${toDisplayTime(block.startAt, timeZone)} - ${toDisplayTime(block.endAt, timeZone)}`,
      status: "closed",
    }),
  );

  return [...bookingRows, ...openRows, ...closedRows].sort((left, right) =>
    left.sortKey.localeCompare(right.sortKey),
  );
};

const getRowTone = (kind: CalendarRow["kind"]) => {
  switch (kind) {
    case "booking":
      return "border-emerald-500/20 bg-emerald-500/10";
    case "open":
      return "border-primary/25 bg-primary/8";
    case "closed":
      return "border-border/70 bg-secondary/20";
    default:
      return "border-border/70 bg-background/70";
  }
};

export default function Client({
  data,
  routeBase = "/provider",
}: {
  data: ProviderOverviewPageData;
  routeBase?: string;
}) {
  const { selectedBusiness, overview } = data;

  const calendarRows = useMemo(() => getCalendarRows(data), [data]);

  const operatingWindow = useMemo(() => {
    const startMinutes = parseMinutes(
      overview.todayCalendar.providerAvailability.startTime,
    );
    const endMinutes = parseMinutes(
      overview.todayCalendar.providerAvailability.endTime,
    );
    const rows: string[] = [];

    for (let cursor = startMinutes; cursor <= endMinutes; cursor += 30) {
      rows.push(minutesToLabel(cursor));
    }

    return rows;
  }, [
    overview.todayCalendar.providerAvailability.endTime,
    overview.todayCalendar.providerAvailability.startTime,
  ]);

  const quickActions = [
    {
      label: "View schedule",
      body: "Move into the provider schedule page to test live bookings and the timeline.",
      href: `${routeBase}/schedule`,
    },
    {
      label: "Open waitlist",
      body: "Review assigned and eligible waitlist opportunities for the selected business.",
      href: `${routeBase}/waitlist`,
    },
    {
      label: "Review guests",
      body: "Inspect provider-scoped guest relationships and repeat activity.",
      href: `${routeBase}/guests`,
    },
    {
      label: "Update availability",
      body: "Adjust working hours once the provider availability API is wired in a later pass.",
      href: `${routeBase}/availability`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge
          variant="outline"
          className="w-fit border-primary/25 bg-primary/5"
        >
          Provider overview
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Daily command center
        </h1>
        <p className="max-w-4xl text-base leading-7 text-muted-foreground">
          This page is now wired to the live provider operational surface for{" "}
          {selectedBusiness.name}. It is focused on what matters today: your
          appointments, your open time, your guest volume, and where schedule
          opportunities still exist.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="overflow-hidden border-primary/20">
          <CardHeader
            className={`bg-gradient-to-br ${selectedBusiness.accentClass || ""} border-b border-primary/10`}
          >
            <Badge
              variant="outline"
              className="w-fit border-primary/30 bg-background/60"
            >
              Today&apos;s operations
            </Badge>
            <CardTitle className="text-3xl">How today is unfolding</CardTitle>
            <CardDescription className="max-w-2xl text-base leading-7 text-muted-foreground">
              A fast read on what is booked, what has already been earned, and
              where MIRA can still protect your day.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-2 xl:grid-cols-4">
            <ProviderMetricCard
              icon={CalendarClock}
              label="Appointments today"
              value={`${overview.stats.appointmentsToday}`}
              note={`${overview.todayCalendar.bookings.length} bookings on the live calendar`}
              tone="blue"
            />
            <ProviderMetricCard
              icon={Wallet}
              label="Revenue completed"
              value={toCurrency(
                overview.stats.completedRevenueToday,
                overview.business.currency,
              )}
              note={`Projected end of day: ${toCurrency(
                overview.stats.projectedRevenueToday,
                overview.business.currency,
              )}`}
              tone="green"
            />
            <ProviderMetricCard
              icon={Clock3}
              label="Open time slots"
              value={`${overview.stats.openSlotsToday}`}
              note="Open calendar windows returned by the provider overview API"
              tone="amber"
            />
            <ProviderMetricCard
              icon={Users}
              label="Waitlist opportunities"
              value={`${overview.stats.providerWaitlistCount + overview.stats.unassignedEligibleWaitlistCount}`}
              note={`${overview.stats.providerWaitlistCount} assigned - ${overview.stats.unassignedEligibleWaitlistCount} eligible unassigned`}
              tone="violet"
            />
          </CardContent>
        </Card>

        <ProviderOverviewQuickActions actions={quickActions} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border/60">
            <CardTitle className="text-xl">Today&apos;s calendar</CardTitle>
            <CardDescription>
              Live provider overview data rendered into a calendar-style day
              book.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <div className="min-w-[700px]">
                <div
                  className="grid border-b border-border bg-secondary/20"
                  style={{ gridTemplateColumns: "7rem minmax(0, 1fr)" }}
                >
                  <div className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Time
                  </div>
                  <div className="border-s border-border px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {overview.business.name} day view
                  </div>
                </div>

                <div className="divide-y divide-border">
                  {operatingWindow.map((timeLabel) => {
                    const row = calendarRows.find(
                      (item) => item.startLabel === timeLabel,
                    );

                    return (
                      <div
                        key={timeLabel}
                        className="grid"
                        style={{ gridTemplateColumns: "7rem minmax(0, 1fr)" }}
                      >
                        <div className="border-e border-border px-4 py-4 text-sm text-muted-foreground">
                          {timeLabel}
                        </div>
                        <div className="min-h-[5.75rem] p-3">
                          {row ? (
                            <div
                              className={`h-full rounded-xl border p-4 ${getRowTone(row.kind)}`}
                            >
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0">
                                  <p className="font-medium">{row.title}</p>
                                  <p className="mt-1 text-sm text-primary">
                                    {row.subtitle}
                                  </p>
                                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                    {row.detail}
                                  </p>
                                </div>
                                <Badge
                                  variant="outline"
                                  className="border-border/70 bg-background/80 capitalize"
                                >
                                  {row.status}
                                </Badge>
                              </div>
                            </div>
                          ) : (
                            <div className="h-full rounded-xl border border-dashed border-border/70 bg-background/40" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <ProviderOverviewBriefing overview={overview} />
      </div>
    </div>
  );
}
