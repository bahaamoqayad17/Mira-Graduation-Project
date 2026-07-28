"use client";

import { useTranslations } from "next-intl";
import type { DisplayBooking } from "./utils";

type WeekDayConfig = {
  date: Date;
  dateKey: string;
  openingHours: string;
  daySlots: string[];
  isClosed: boolean;
};

interface BookingsCalendarViewProps {
  calendarPreview: "day" | "week";
  timeSlots: string[];
  displayBookings: DisplayBooking[];
  weekDayConfigs: WeekDayConfig[];
  weeklyBookingsByDate: Record<string, DisplayBooking[]>;
  weekGridSlots: string[];
  weekBookingsByDateAndTime: Record<string, Record<string, DisplayBooking[]>>;
  formatDuration: (minutes: number) => string;
  formatShortDay: (date: Date) => string;
}

const getCalendarBookingClasses = (status: string) => {
  if (status === "completed") return "bg-muted/50";
  if (status === "confirmed") return "border border-success/20 bg-success/10";
  return "border border-warning/20 bg-warning/10";
};

export default function BookingsCalendarView({
  calendarPreview,
  timeSlots,
  displayBookings,
  weekDayConfigs,
  weeklyBookingsByDate,
  weekGridSlots,
  weekBookingsByDateAndTime,
  formatDuration,
  formatShortDay,
}: BookingsCalendarViewProps) {
  const t = useTranslations("DashboardBookings");

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      {calendarPreview === "day" ? (
        <div className="divide-y divide-border">
          {timeSlots.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <p>{t("empty.noAvailabilityForDay")}</p>
            </div>
          ) : (
            timeSlots.map((slot) => {
              const slotBookings = displayBookings.filter(
                (booking) => booking.time === slot,
              );

              return (
                <div key={slot} className="flex">
                  <div className="w-24 flex-shrink-0 border-r border-border px-4 py-3 text-sm text-muted-foreground">
                    {slot}
                  </div>
                  <div className="min-h-[3rem] flex-1 space-y-2 px-4 py-2">
                    {slotBookings.map((booking) => (
                      <div
                        key={booking.id}
                        className={`rounded-md px-3 py-2 ${getCalendarBookingClasses(
                          booking.status,
                        )}`}
                      >
                        <p className="text-sm font-medium text-foreground">
                          {booking.customer}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {booking.service} - {formatDuration(booking.duration)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[980px]">
            <div
              className="grid border-b border-border bg-secondary/20"
              style={{ gridTemplateColumns: "6rem repeat(7, minmax(0, 1fr))" }}
            >
              <div className="px-3 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t("calendar.time")}
              </div>
              {weekDayConfigs.map((day) => {
                const dayBookingCount =
                  weeklyBookingsByDate[day.dateKey]?.length ?? 0;

                return (
                  <div
                    key={day.dateKey}
                    className="border-l border-border px-3 py-3"
                  >
                    <p className="text-sm font-medium text-foreground">
                      {formatShortDay(day.date)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {day.openingHours}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {t("dateNav.bookingCount", { count: dayBookingCount })}
                    </p>
                  </div>
                );
              })}
            </div>

            {weekGridSlots.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <p>{t("empty.noOpeningHoursForWeek")}</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {weekGridSlots.map((slot) => (
                  <div
                    key={slot}
                    className="grid"
                    style={{
                      gridTemplateColumns: "6rem repeat(7, minmax(0, 1fr))",
                    }}
                  >
                    <div className="border-r border-border px-3 py-3 text-xs text-muted-foreground">
                      {slot}
                    </div>
                    {weekDayConfigs.map((day) => {
                      const bookingsForCell =
                        weekBookingsByDateAndTime[day.dateKey]?.[slot] ?? [];
                      const isOpenSlot = day.daySlots.includes(slot);

                      return (
                        <div
                          key={`${day.dateKey}-${slot}`}
                          className={`min-h-[4.5rem] border-l border-border p-2 ${
                            isOpenSlot ? "" : "bg-muted/30"
                          }`}
                        >
                          {bookingsForCell.length > 0 ? (
                            <div className="space-y-1.5">
                              {bookingsForCell.map((booking) => (
                                <div
                                  key={booking.id}
                                  className={`rounded-md px-2 py-1.5 ${getCalendarBookingClasses(
                                    booking.status,
                                  )}`}
                                >
                                  <p className="truncate text-xs font-medium text-foreground">
                                    {booking.customer}
                                  </p>
                                  <p className="truncate text-[11px] text-muted-foreground">
                                    {booking.service} -{" "}
                                    {formatDuration(booking.duration)}
                                  </p>
                                </div>
                              ))}
                            </div>
                          ) : !isOpenSlot && day.isClosed ? (
                            <p className="text-[11px] text-muted-foreground">
                              {t("closed")}
                            </p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
