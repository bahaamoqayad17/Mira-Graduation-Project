"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  TimerReset,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import ProviderInfoCard from "@/components/provider/ProviderInfoCard";
import ProviderMetricCard from "@/components/provider/ProviderMetricCard";
import ProviderStatBox from "@/components/provider/ProviderStatBox";
import { checkInProviderBooking, checkOutProviderBooking } from "@/actions/provider";
import { cn } from "@/lib/utils";
import type {
  ProviderSchedulePageData,
  ProviderSchedulePlannerEvent,
  ProviderScheduleTimelineItem,
} from "@/types/provider";

type ViewMode = "day" | "week";

const plannerSlots = [
  "9:00 AM",
  "9:30 AM",
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
  "12:30 PM",
  "1:00 PM",
  "1:30 PM",
  "2:00 PM",
  "2:30 PM",
  "3:00 PM",
  "3:30 PM",
  "4:00 PM",
  "4:30 PM",
  "5:00 PM",
  "5:30 PM",
  "6:00 PM",
  "6:30 PM",
] as const;

const getMinutesFrom12Hour = (value: string) => {
  const [timePart, period] = value.split(" ");
  const [hourString, minuteString] = timePart.split(":");
  let hour = Number.parseInt(hourString, 10);
  const minute = Number.parseInt(minuteString, 10);

  if (period === "PM" && hour !== 12) hour += 12;
  if (period === "AM" && hour === 12) hour = 0;

  return hour * 60 + minute;
};

const getSlotIndex = (value: string) => {
  const firstSlotMinutes = getMinutesFrom12Hour(plannerSlots[0]);
  const currentMinutes = getMinutesFrom12Hour(value);
  return Math.max(0, Math.floor((currentMinutes - firstSlotMinutes) / 30));
};

const formatTimestamp = (value?: string | null) => {
  if (!value) return null;
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatDateLabel = (value: string) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

const getEventTone = (status: ProviderSchedulePlannerEvent["status"]) => {
  switch (status) {
    case "completed":
      return "border-emerald-400/30 bg-emerald-500 text-white";
    case "in_progress":
      return "border-amber-400/30 bg-amber-500 text-zinc-950";
    case "confirmed":
      return "border-sky-400/30 bg-sky-500 text-white";
    case "holding":
      return "border-violet-400/30 bg-violet-500 text-white";
    case "personal":
      return "border-zinc-500/40 bg-zinc-800 text-zinc-100";
    default:
      return "border-border bg-background text-foreground";
  }
};

const getTimelineTone = (status: string) => {
  switch (status) {
    case "completed":
      return "border-emerald-500/20 bg-emerald-500/10";
    case "in_progress":
      return "border-amber-500/20 bg-amber-500/10";
    case "confirmed":
      return "border-primary/25 bg-primary/10";
    default:
      return "border-border/70 bg-background/70";
  }
};

export default function Client({
  data,
  onCheckIn,
  onCheckOut,
}: {
  data: ProviderSchedulePageData;
  onCheckIn?: (bookingId: string) => Promise<void> | void;
  onCheckOut?: (bookingId: string) => Promise<void> | void;
}) {
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [visibleStartIndex, setVisibleStartIndex] = useState(() => {
    const selectedIndex = data.plannerDays.findIndex(
      (day) => day.key === data.selectedDayKey,
    );
    return Math.max(0, selectedIndex === -1 ? 0 : selectedIndex - 2);
  });
  const [selectedDayKey, setSelectedDayKey] = useState(data.selectedDayKey);
  const [timeline, setTimeline] = useState(data.timeline);
  const [isPending, startTransition] = useTransition();
  const [activeAction, setActiveAction] = useState<{
    bookingId: string;
    type: "checkIn" | "checkOut";
  } | null>(null);

  useEffect(() => {
    setTimeline(data.timeline);
  }, [data.timeline]);

  const visibleDayCount = viewMode === "week" ? 5 : 1;
  const maxVisibleStartIndex = Math.max(0, data.plannerDays.length - visibleDayCount);
  const safeVisibleStartIndex = Math.min(visibleStartIndex, maxVisibleStartIndex);

  const visibleDays = data.plannerDays.slice(
    safeVisibleStartIndex,
    safeVisibleStartIndex + visibleDayCount,
  );

  const selectedDay =
    data.plannerDays.find((day) => day.key === selectedDayKey) ?? data.plannerDays[0];
  const isTodaySelection = selectedDayKey === data.selectedDayKey;

  const plannerEvents = useMemo(() => {
    const timelineMap = new Map(timeline.map((item) => [item.id, item]));

    return data.plannerEvents.map((event) => {
      if (!event.bookingId) return event;
      const booking = timelineMap.get(event.bookingId);
      if (!booking) return event;

      return {
        ...event,
        title: booking.customerName,
        subtitle: booking.serviceName,
        meta: booking.amountLabel,
        status:
          booking.status === "confirmed" ||
          booking.status === "in_progress" ||
          booking.status === "completed"
            ? booking.status
            : event.status,
      };
    });
  }, [data.plannerEvents, timeline]);

  const selectedDayEvents = useMemo(
    () =>
      plannerEvents
        .filter((event) => event.dayKey === selectedDayKey)
        .sort(
          (left, right) =>
            getMinutesFrom12Hour(left.start) - getMinutesFrom12Hour(right.start),
        ),
    [plannerEvents, selectedDayKey],
  );

  const selectedDayTimeline = useMemo(
    () =>
      timeline
        .filter(
          (item) =>
            new Date(item.startAt).toISOString().slice(0, 10) === selectedDayKey,
        )
        .sort(
          (left, right) =>
            new Date(left.startAt).getTime() - new Date(right.startAt).getTime(),
        ),
    [selectedDayKey, timeline],
  );

  const metrics = useMemo(() => {
    const completedCount = timeline.filter((item) => item.status === "completed").length;
    const confirmedCount = timeline.filter(
      (item) => item.status === "confirmed" || item.status === "in_progress",
    ).length;

    return [
      {
        icon: CalendarClock,
        label: "Completed so far",
        value: String(completedCount),
        note: "Finished appointments in the selected month.",
        tone: "green" as const,
      },
      {
        icon: Clock3,
        label: "Confirmed upcoming",
        value: String(confirmedCount),
        note: "Appointments still moving through the schedule.",
        tone: "blue" as const,
      },
      {
        icon: TimerReset,
        label: "Recoverable windows",
        value: String(data.selectedDayOpenBlocks.length),
        note: "Open time currently visible for the selected day.",
        tone: "amber" as const,
      },
      {
        icon: Users,
        label: "Waitlist momentum",
        value: String(data.summary.stats.waitlist),
        note: "Waitlist pressure tied to this schedule window.",
        tone: "violet" as const,
      },
    ];
  }, [data.selectedDayOpenBlocks.length, data.summary.stats.waitlist, timeline]);

  const updateVisibleWindow = (direction: "previous" | "next") => {
    const step = viewMode === "week" ? visibleDayCount : 1;
    setVisibleStartIndex((current) =>
      direction === "previous"
        ? Math.max(0, current - step)
        : Math.min(maxVisibleStartIndex, current + step),
    );
  };

  const selectDay = (dayKey: string) => {
    setSelectedDayKey(dayKey);
    const index = data.plannerDays.findIndex((day) => day.key === dayKey);
    if (index === -1) return;

    if (index < safeVisibleStartIndex) {
      setVisibleStartIndex(index);
      return;
    }

    if (index >= safeVisibleStartIndex + visibleDayCount) {
      setVisibleStartIndex(Math.max(0, index - visibleDayCount + 1));
    }
  };

  const applyBookingUpdate = (updatedBooking: ProviderScheduleTimelineItem) => {
    setTimeline((current) =>
      current.map((item) => (item.id === updatedBooking.id ? updatedBooking : item)),
    );
  };

  const handleBookingAction = (
    bookingId: string,
    type: "checkIn" | "checkOut",
  ) => {
    setActiveAction({ bookingId, type });

    startTransition(async () => {
      if (type === "checkIn" && onCheckIn) {
        await onCheckIn(bookingId);
        setActiveAction(null);
        return;
      }

      if (type === "checkOut" && onCheckOut) {
        await onCheckOut(bookingId);
        setActiveAction(null);
        return;
      }

      const result =
        type === "checkIn"
          ? await checkInProviderBooking(bookingId)
          : await checkOutProviderBooking(bookingId);

      if (result.success) {
        applyBookingUpdate({
          id: result.data.id,
          customerName: result.data.customer.name,
          serviceName: result.data.service.name,
          status: result.data.status,
          paymentStatus: result.data.paymentStatus,
          amountLabel: new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: result.data.currency.toUpperCase(),
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
          }).format(result.data.amount),
          startAt: result.data.startAt,
          endAt: result.data.endAt,
          checkedInAt: result.data.checkedInAt,
          checkedOutAt: result.data.checkedOutAt,
        });
      }

      setActiveAction(null);
    });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
          Schedule
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Calendar, bookings, and today&apos;s movement
        </h1>
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          This is the live operational schedule for {data.businessName}. It stays
          focused on booked time, open windows, check-in, check-out, and the
          state of the day.
        </p>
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
          />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="overflow-hidden border-primary/20">
          <CardHeader>
            <CardTitle className="text-2xl">Schedule context</CardTitle>
            <CardDescription className="max-w-2xl text-base leading-7 text-muted-foreground">
              Provider hours: {data.availabilityLabel}. Business hours:{" "}
              {data.businessHoursLabel}. Open slots and blocked windows below are
              coming from the live provider overview.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-0 sm:grid-cols-3">
            <ProviderStatBox
              label="Completed revenue"
              value={new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: data.currency.toUpperCase(),
                minimumFractionDigits: 0,
                maximumFractionDigits: 2,
              }).format(data.summary.revenue.completed)}
            />
            <ProviderStatBox
              label="Projected revenue"
              value={new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: data.currency.toUpperCase(),
                minimumFractionDigits: 0,
                maximumFractionDigits: 2,
              }).format(data.summary.revenue.projected)}
            />
            <ProviderStatBox
              label="Cancelled"
              value={`${data.summary.stats.cancelled}`}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Selected day</CardTitle>
            <CardDescription>
              {selectedDay
                ? `${selectedDay.full}, ${formatDateLabel(selectedDay.dateValue)}`
                : "Choose a day to inspect bookings and availability."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <ProviderInfoCard
              label="Open blocks"
              value={
                !isTodaySelection
                  ? "Live open-block detail is currently returned for today only."
                  : data.selectedDayOpenBlocks.length > 0
                    ? data.selectedDayOpenBlocks
                        .map(
                          (block) =>
                            `${formatTimestamp(block.startAt)} - ${formatTimestamp(block.endAt)}`,
                        )
                        .join(", ")
                    : "No open blocks returned for the selected day."
              }
              valueClassName="mt-2 text-sm leading-6 text-muted-foreground"
            />
            <ProviderInfoCard
              label="Closed blocks"
              value={
                !isTodaySelection
                  ? "Live closed-block detail is currently returned for today only."
                  : data.selectedDayClosedBlocks.length > 0
                    ? data.selectedDayClosedBlocks
                        .map(
                          (block) =>
                            `${formatTimestamp(block.startAt)} - ${formatTimestamp(block.endAt)}`,
                        )
                        .join(", ")
                    : "No closed blocks returned for the selected day."
              }
              valueClassName="mt-2 text-sm leading-6 text-muted-foreground"
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="overflow-hidden">
          <CardHeader className="gap-4 border-b border-border/60">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="space-y-2">
                <CardTitle className="text-xl">Planner view</CardTitle>
                <CardDescription>
                  The current month is rendered from the live bookings range. Use
                  the day and week toggle to inspect it quickly.
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-border bg-background p-1">
                  {(["day", "week"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setViewMode(mode)}
                      className={cn(
                        "min-w-[84px] rounded-md px-4 py-2 text-sm font-medium capitalize transition-colors",
                        viewMode === mode
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {mode}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 rounded-lg border border-border bg-background px-1 py-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => updateVisibleWindow("previous")}
                    disabled={safeVisibleStartIndex === 0}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => updateVisibleWindow("next")}
                    disabled={safeVisibleStartIndex >= maxVisibleStartIndex}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <div className="min-w-[840px]">
                <div
                  className="grid border-b border-border bg-secondary/20"
                  style={{
                    gridTemplateColumns: `5.5rem repeat(${visibleDays.length}, minmax(0, 1fr))`,
                  }}
                >
                  <div className="px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Time
                  </div>
                  {visibleDays.map((day) => (
                    <button
                      key={day.key}
                      type="button"
                      onClick={() => selectDay(day.key)}
                      className={cn(
                        "border-s border-border px-4 py-3 text-start transition-colors",
                        day.key === selectedDayKey ? "bg-primary/10" : "hover:bg-primary/5",
                      )}
                    >
                      <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                        {day.label}
                      </p>
                      <p className="mt-1 text-lg font-semibold">{day.date}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {day.occupancy}
                      </p>
                    </button>
                  ))}
                </div>

                <div
                  className="grid auto-rows-[76px] bg-background"
                  style={{
                    gridTemplateColumns: `5.5rem repeat(${visibleDays.length}, minmax(0, 1fr))`,
                  }}
                >
                  {plannerSlots.map((slot) => (
                    <div key={`label-${slot}`} className="contents">
                      <div className="border-e border-t border-border px-4 py-3 text-sm text-muted-foreground">
                        {slot}
                      </div>
                      {visibleDays.map((day) => (
                        <div
                          key={`${day.key}-${slot}`}
                          className={cn(
                            "border-s border-t border-border/70",
                            day.key === selectedDayKey && "bg-primary/[0.03]",
                          )}
                        />
                      ))}
                    </div>
                  ))}

                  {plannerEvents.map((event) => {
                    const dayIndex = visibleDays.findIndex((day) => day.key === event.dayKey);
                    if (dayIndex === -1) return null;
                    const slotIndex = getSlotIndex(event.start);
                    const rowSpan = Math.max(1, Math.round(event.durationMinutes / 30));

                    return (
                      <div
                        key={event.id}
                        className={cn(
                          "z-10 mx-1 my-[3px] rounded-xl border px-3 py-2 shadow-sm",
                          getEventTone(event.status),
                        )}
                        style={{
                          gridColumn: dayIndex + 2,
                          gridRow: `${slotIndex + 1} / span ${rowSpan}`,
                        }}
                      >
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] opacity-85">
                          {event.title}
                        </p>
                        <p className="mt-1 text-sm font-medium leading-5">
                          {event.subtitle}
                        </p>
                        <p className="mt-1 text-[11px] opacity-90">{event.meta}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Selected day timeline</CardTitle>
            <CardDescription>
              Bookings on {selectedDay?.full || "the selected day"} with live
              check-in and check-out actions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {selectedDayTimeline.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border/70 px-4 py-8 text-sm text-muted-foreground">
                No bookings returned for this day.
              </div>
            ) : (
              selectedDayTimeline.map((booking) => {
                const canCheckIn = booking.status === "confirmed";
                const canCheckOut = booking.status === "in_progress";
                const busy =
                  isPending && activeAction?.bookingId === booking.id;

                return (
                  <div
                    key={booking.id}
                    className={cn(
                      "rounded-xl border px-4 py-4",
                      getTimelineTone(booking.status),
                    )}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-medium">{booking.customerName}</p>
                        <p className="mt-1 text-sm text-primary">
                          {booking.serviceName}
                        </p>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                          {formatTimestamp(booking.startAt)} -{" "}
                          {formatTimestamp(booking.endAt)} | {booking.amountLabel}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>Payment: {booking.paymentStatus}</span>
                          {booking.checkedInAt ? (
                            <span>
                              Checked in {formatTimestamp(booking.checkedInAt)}
                            </span>
                          ) : null}
                          {booking.checkedOutAt ? (
                            <span>
                              Checked out {formatTimestamp(booking.checkedOutAt)}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="border-primary/20 bg-background/70">
                          {booking.status.replaceAll("_", " ")}
                        </Badge>
                        {canCheckIn ? (
                          <Button
                            size="sm"
                            onClick={() => handleBookingAction(booking.id, "checkIn")}
                            disabled={busy}
                          >
                            {busy ? (
                              <>
                                <Loader2 className="me-2 h-4 w-4 animate-spin" />
                                Checking in
                              </>
                            ) : (
                              "Check in"
                            )}
                          </Button>
                        ) : null}
                        {canCheckOut ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleBookingAction(booking.id, "checkOut")}
                            disabled={busy}
                          >
                            {busy ? (
                              <>
                                <Loader2 className="me-2 h-4 w-4 animate-spin" />
                                Checking out
                              </>
                            ) : (
                              "Check out"
                            )}
                          </Button>
                        ) : null}
                        {booking.status === "completed" ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            <ProviderInfoCard
              label="Planner event count"
              value={`${selectedDayEvents.length} visible planner blocks for this day.`}
              valueClassName="mt-2 text-sm text-muted-foreground"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
