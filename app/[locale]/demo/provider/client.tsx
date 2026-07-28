"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Clock3,
  DollarSign,
  Loader2,
  RotateCcw,
  Scissors,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import DemoHero from "@/components/demo/shared/DemoHero";
import DemoQuickNav from "@/components/demo/shared/DemoQuickNav";
import DemoSectionCard from "@/components/demo/shared/DemoSectionCard";
import DemoStatsGrid from "@/components/demo/shared/DemoStatsGrid";
import DemoEmptyState from "@/components/demo/shared/DemoEmptyState";
import {
  getProviderAvailabilityDemo,
  getProviderEarningsDemo,
  getProviderGuestsDemo,
  getProviderOverviewDemo,
  getProviderScheduleDemo,
  getProviderServicesDemo,
  getProviderWaitlistDemo,
  useDemoStore,
} from "@/lib/demo";

type DemoProviderClientProps = {
  locale: string;
};

const sleep = (ms: number) =>
  new Promise((resolve) => window.setTimeout(resolve, ms));

const toDisplayTime = (value: string, locale: string, timeZone: string) =>
  new Date(value).toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  });

export default function DemoProviderClient({ locale }: DemoProviderClientProps) {
  const { session, hydrated, updateSession, resetSession } = useDemoStore();
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const pageData = useMemo(() => {
    if (!session) return null;

    return {
      overview: getProviderOverviewDemo(locale, session.provider),
      schedule: getProviderScheduleDemo(locale, session.provider),
      waitlist: getProviderWaitlistDemo(locale, session.provider),
      guests: getProviderGuestsDemo(locale, session.provider),
      earnings: getProviderEarningsDemo(locale, session.provider),
      services: getProviderServicesDemo(locale, session.provider),
      availability: getProviderAvailabilityDemo(session.provider),
    };
  }, [locale, session]);

  const scheduleSummary = pageData?.schedule.summary;

  const demoStats = useMemo(() => {
    if (!pageData) return [];

    return [
      {
        ...pageData.overview.stats[0],
        value: pageData.schedule.bookings.length.toString(),
      },
      {
        ...pageData.overview.stats[1],
        value: pageData.schedule.bookings
          .filter((item) => item.status === "completed")
          .length.toString(),
      },
      pageData.overview.stats[2],
      {
        ...pageData.overview.stats[3],
        value: pageData.services.services
          .filter((item: { enabled?: boolean }) => item.enabled !== false)
          .length.toString(),
      },
    ];
  }, [pageData]);

  const resetDemo = () => {
    resetSession();
    setBusyAction(null);
    toast.success("Provider demo reset.");
  };

  const checkInNextBooking = async () => {
    if (!session) return;

    const target = session.provider.bookings.find((item) => item.status === "confirmed");
    if (!target) return;

    const targetBooking = pageData?.schedule.bookings.find(
      (item) => item.id === target.id,
    );

    setBusyAction(`checkin:${target.id}`);
    await sleep(700);
    updateSession((current) => ({
      ...current,
      provider: {
        ...current.provider,
        bookings: current.provider.bookings.map((item) =>
          item.id === target.id ? { ...item, status: "checked_in" } : item,
        ),
      },
    }));
    setBusyAction(null);
    toast.success(`${targetBooking?.customerName ?? "Guest"} checked in.`);
  };

  const checkOutActiveBooking = async () => {
    if (!session) return;

    const target = session.provider.bookings.find((item) => item.status === "checked_in");
    if (!target) return;
    const targetBooking = pageData?.schedule.bookings.find(
      (item) => item.id === target.id,
    );

    setBusyAction(`checkout:${target.id}`);
    await sleep(800);
    updateSession((current) => ({
      ...current,
      provider: {
        ...current.provider,
        bookings: current.provider.bookings.map((item) =>
          item.id === target.id ? { ...item, status: "completed" } : item,
        ),
      },
    }));
    setBusyAction(null);
    toast.success(`${targetBooking?.customerName ?? "Guest"} checked out.`);
  };

  const toggleFirstService = async () => {
    if (!session) return;

    const target = session.provider.services[0];
    if (!target) return;

    setBusyAction(`service:${target.id}`);
    await sleep(500);
    let nextEnabled = true;
    updateSession((current) => ({
      ...current,
      provider: {
        ...current.provider,
        services: current.provider.services.map((item, index) => {
          if (index !== 0) return item;
          nextEnabled = !((item.enabled ?? true) as boolean);
          return { ...item, enabled: nextEnabled };
        }),
      },
    }));
    setBusyAction(null);
    toast.success(
      `${target.name} ${nextEnabled ? "enabled" : "disabled"} for this provider.`,
    );
  };

  const toggleFirstAvailabilityDay = async () => {
    if (!session) return;

    const target = session.provider.availability[0];
    if (!target) return;

    setBusyAction(`availability:${target.day}`);
    await sleep(500);
    let nextEnabled = false;
    updateSession((current) => ({
      ...current,
      provider: {
        ...current.provider,
        availability: current.provider.availability.map((item, index) => {
          if (index !== 0) return item;
          nextEnabled = !item.enabled;
          return { ...item, enabled: nextEnabled };
        }),
      },
    }));
    setBusyAction(null);
    toast.success(
      `${target.day} is now ${nextEnabled ? "open" : "closed"} in the demo schedule.`,
    );
  };

  const quickNavItems = [
    { label: "Overview", href: "/demo/provider", active: true },
    { label: "Schedule", href: "/demo/provider/schedule" },
    { label: "Waitlist", href: "/demo/provider/waitlist" },
    { label: "Guests", href: "/demo/provider/guests" },
    { label: "Earnings", href: "/demo/provider/earnings" },
    { label: "Services", href: "/demo/provider/services" },
    { label: "Availability", href: "/demo/provider/availability" },
  ];

  if (!hydrated || !pageData || !scheduleSummary) {
    return (
      <div className="space-y-6">
        <div className="h-36 rounded-3xl border border-border/70 bg-card/40" />
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="h-64 rounded-3xl border border-border/70 bg-card/40" />
          <div className="h-64 rounded-3xl border border-border/70 bg-card/40" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <DemoHero
        badge="Provider demo"
        title={`Operational day view for ${pageData.overview.provider.name}`}
        description="This is the provider-facing mock world: schedule, waitlist, guests, earnings, services, and weekly availability, all isolated from the live provider auth flow."
        aside={<DemoQuickNav title="Demo surfaces" items={quickNavItems} />}
      />

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="border-primary/20">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-2">
                <CardTitle className="text-2xl">Today at a glance</CardTitle>
                <CardDescription className="text-base leading-7">
                  {pageData.overview.selectedBusiness.name} /{" "}
                  {pageData.overview.selectedBusiness.location}
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={resetDemo} className="gap-2">
                <RotateCcw className="h-4 w-4" />
                Reset demo
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <DemoStatsGrid stats={demoStats} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Business switcher snapshot</CardTitle>
            <CardDescription>
              The demo provider world can move between multiple seats without any
              real business cookie logic.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm">
              <p className="font-medium">{pageData.overview.selectedBusiness.name}</p>
              <p className="mt-1 text-muted-foreground">
                {pageData.overview.selectedBusiness.location} /{" "}
                {pageData.overview.selectedBusiness.roleLabel}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <DemoSectionCard
          title="Schedule"
          icon={CalendarDays}
          description={`Confirmed: ${scheduleSummary.confirmed} / Holding: ${scheduleSummary.holding} / Completed: ${scheduleSummary.completed}`}
        >
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={checkInNextBooking}
                disabled={
                  !!busyAction ||
                  !pageData.schedule.bookings.some((item) => item.status === "confirmed")
                }
                className="gap-2"
              >
                {busyAction?.startsWith("checkin:") ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                Check in next
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={checkOutActiveBooking}
                disabled={
                  !!busyAction ||
                  !pageData.schedule.bookings.some((item) => item.status === "checked_in")
                }
                className="gap-2"
              >
                {busyAction?.startsWith("checkout:") ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                Check out active
              </Button>
            </div>

            {!pageData.schedule.bookings.some(
              (item) => item.status === "confirmed" || item.status === "checked_in",
            ) ? (
              <DemoEmptyState
                title="Today's active schedule is fully worked."
                description="There are no more confirmed or checked-in bookings left to advance in the demo."
              />
            ) : null}

            {pageData.schedule.bookings.slice(0, 4).map((booking) => (
              <div
                key={booking.id}
                className="rounded-lg border border-border/70 p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{booking.customerName}</span>
                  <span className="text-muted-foreground">
                    {toDisplayTime(
                      booking.startsAt,
                      locale,
                      pageData.overview.selectedBusiness.timezone,
                    )}
                  </span>
                </div>
                <p className="mt-1 text-muted-foreground">
                  {booking.serviceName} / {booking.amountLabel}
                </p>
              </div>
            ))}
          </div>
        </DemoSectionCard>

        <DemoSectionCard
          title="Waitlist"
          icon={Users}
          description={`Ready: ${pageData.waitlist.summary.ready} / Converted: ${pageData.waitlist.summary.converted} / Value: ${pageData.waitlist.summary.value}`}
        >
          <div className="space-y-3">
            {pageData.waitlist.summary.ready === 0 ? (
              <DemoEmptyState
                title="No ready waitlist matches."
                description="This provider has already worked through the current demo opportunities."
              />
            ) : null}

            {pageData.waitlist.entries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-lg border border-border/70 p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{entry.customerName}</span>
                  <span className="text-primary">{entry.fitScore}% fit</span>
                </div>
                <p className="mt-1 text-muted-foreground">
                  {entry.requestedServiceName} / {entry.preferredWindow}
                </p>
              </div>
            ))}
          </div>
        </DemoSectionCard>

        <DemoSectionCard
          title="Guests"
          icon={Users}
          description={`Total guests: ${pageData.guests.summary.totalGuests} / Repeat: ${pageData.guests.summary.repeatGuests}`}
        >
          <div className="space-y-3">
            {pageData.guests.guests.slice(0, 3).map((guest) => (
              <div
                key={guest.id}
                className="rounded-lg border border-border/70 p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{guest.name}</span>
                  <span className="text-muted-foreground">{guest.visitCount} visits</span>
                </div>
                <p className="mt-1 text-muted-foreground">
                  {guest.preferredServiceName}
                </p>
              </div>
            ))}
          </div>
        </DemoSectionCard>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr_0.9fr]">
        <DemoSectionCard
          title="Earnings"
          icon={DollarSign}
          description={`Total: ${pageData.earnings.summary.totalRevenue} / Avg ticket: ${pageData.earnings.summary.averageTicket}`}
        >
          <div className="space-y-3">
            {pageData.earnings.series.slice(-4).map((bucket) => (
              <div
                key={bucket.label}
                className="flex items-center justify-between rounded-lg border border-border/70 p-3 text-sm"
              >
                <span className="font-medium">{bucket.label}</span>
                <span className="text-muted-foreground">{bucket.revenueLabel}</span>
              </div>
            ))}
          </div>
        </DemoSectionCard>

        <DemoSectionCard
          title="Services"
          icon={Scissors}
          description={`Assigned: ${pageData.services.services.filter((item: { enabled?: boolean }) => item.enabled !== false).length} / Top ticket: ${pageData.services.summary.topTicket?.name ?? "N/A"}`}
        >
          <div className="space-y-3">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleFirstService}
              disabled={!!busyAction}
              className="gap-2"
            >
              {busyAction?.startsWith("service:") ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Toggle first service
            </Button>

            {pageData.services.services.map((service) => (
              <div
                key={service.id}
                className="rounded-lg border border-border/70 p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{service.name}</span>
                  <span className="text-muted-foreground">
                    {service.enabled !== false ? "enabled" : "disabled"}
                  </span>
                </div>
                <p className="mt-1 text-muted-foreground">
                  {service.durationMinutes} min / {service.demandLabel}
                </p>
              </div>
            ))}
          </div>
        </DemoSectionCard>

        <DemoSectionCard
          title="Availability"
          icon={Clock3}
          description={`Enabled days: ${pageData.availability.availability.filter((item) => item.enabled).length} / ${pageData.availability.summary.consistencyScore}`}
        >
          <div className="space-y-3">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleFirstAvailabilityDay}
              disabled={!!busyAction}
              className="gap-2"
            >
              {busyAction?.startsWith("availability:") ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Toggle first day
            </Button>

            {pageData.availability.availability.slice(0, 4).map((day) => (
              <div
                key={day.day}
                className="rounded-lg border border-border/70 p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{day.day}</span>
                  <span className="text-muted-foreground">
                    {day.enabled ? `${day.startTime} - ${day.endTime}` : "Closed"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </DemoSectionCard>
      </section>
    </div>
  );
}
