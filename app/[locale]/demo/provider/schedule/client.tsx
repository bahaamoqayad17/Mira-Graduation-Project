"use client";

import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getProviderOverviewDemo, getProviderScheduleDemo } from "@/lib/demo";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import DemoEmptyState from "@/components/demo/shared/DemoEmptyState";

const sleep = (ms: number) =>
  new Promise((resolve) => window.setTimeout(resolve, ms));

export default function DemoProviderScheduleClient({
  locale,
}: {
  locale: string;
}) {
  const { session, hydrated, updateSession } = useDemoStore();
  const [busyId, setBusyId] = useState<string | null>(null);

  const overview = useMemo(() => {
    if (!hydrated || !session) return null;
    return getProviderOverviewDemo(locale, session.provider);
  }, [hydrated, locale, session]);

  const schedule = useMemo(() => {
    if (!hydrated || !session) return null;
    return getProviderScheduleDemo(locale, session.provider);
  }, [hydrated, locale, session]);

  const handleStatus = async (
    bookingId: string,
    nextStatus: "checked_in" | "completed",
  ) => {
    if (!schedule) return;

    const target = schedule.bookings.find((booking) => booking.id === bookingId);
    if (!target) return;

    setBusyId(bookingId);
    await sleep(550);
    updateSession((current) => ({
      ...current,
      provider: {
        ...current.provider,
        bookings: current.provider.bookings.map((booking) =>
          booking.id === bookingId ? { ...booking, status: nextStatus } : booking,
        ),
      },
    }));
    setBusyId(null);
    toast.success(
      nextStatus === "checked_in"
        ? `${target.customerName} checked in.`
        : `${target.customerName} checked out.`,
    );
  };

  if (!hydrated || !session || !overview || !schedule) {
    return (
      <div className="space-y-6">
        <div className="h-24 rounded-2xl border border-border/70 bg-card/40" />
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-28 rounded-2xl border border-border/70 bg-card/40"
            />
          ))}
        </div>
        <div className="h-80 rounded-2xl border border-border/70 bg-card/40" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <Badge variant="outline" className="border-primary/25 bg-primary/5 text-primary">
          Provider demo / Schedule
        </Badge>
        <h2 className="text-3xl font-semibold tracking-tight">
          Provider schedule surface
        </h2>
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          This mock schedule supports provider-side check-in and check-out, with
          state persisted in the local demo session.
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Total</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {schedule.summary.total}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Confirmed</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {schedule.summary.confirmed}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Checked in</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {schedule.summary.checkedIn}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Completed</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {schedule.summary.completed}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{overview.selectedBusiness.name} schedule</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!schedule.bookings.some(
            (booking) =>
              booking.status === "confirmed" || booking.status === "checked_in",
          ) ? (
            <DemoEmptyState
              title="No active schedule actions left."
              description="This demo day has already been fully worked through."
            />
          ) : null}

          {schedule.bookings.map((booking) => (
            <div key={booking.id} className="rounded-xl border border-border/60 p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <h3 className="text-lg font-semibold">{booking.customerName}</h3>
                  <p className="text-sm text-muted-foreground">{booking.serviceName}</p>
                </div>
                <div className="text-sm text-muted-foreground">
                  {booking.timeRange} / {booking.amountLabel}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full border border-border/60 px-3 py-1">
                  {booking.statusLabel}
                </span>
                <span className="rounded-full border border-border/60 px-3 py-1">
                  Source: {booking.source}
                </span>
                <span className="rounded-full border border-border/60 px-3 py-1">
                  {booking.startLabel}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {booking.status === "confirmed" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === booking.id}
                    onClick={() => handleStatus(booking.id, "checked_in")}
                  >
                    {busyId === booking.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    Check in
                  </Button>
                ) : null}
                {booking.status === "checked_in" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === booking.id}
                    onClick={() => handleStatus(booking.id, "completed")}
                  >
                    {busyId === booking.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    Check out
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
