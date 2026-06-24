"use client";

import { useState, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  DollarSign,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import BookingModal from "./BookingModal";
import { getBookings } from "@/actions/booking-actions";
import { DisplayBooking, transformBookings } from "./utils";
import { ApiAvailability, ApiDaySchedule } from "@/types/availability";
import { addDays, format, parse, startOfWeek } from "date-fns";

interface BookingsProps {
  initialData: DisplayBooking[];
  initialDate: string;
  availability: ApiAvailability | null;
}

// Convert 24-hour time (HH:MM) to localized 12-hour format
const formatTime12Hour = (time24: string, locale: string): string => {
  const [hours, minutes] = time24.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
};

// Generate time slots based on business availability for a specific day
const generateTimeSlotsFromAvailability = (
  daySchedule: ApiDaySchedule | undefined,
  locale: string,
): string[] => {
  if (!daySchedule || !daySchedule.enabled) {
    return [];
  }

  const slots: string[] = [];
  const [openHour, openMin] = daySchedule.open.split(":").map(Number);
  const [closeHour, closeMin] = daySchedule.close.split(":").map(Number);

  // Convert to minutes for easier calculation
  const openMinutes = openHour * 60 + openMin;
  const closeMinutes = closeHour * 60 + closeMin;

  // Generate 30-minute intervals
  for (let minutes = openMinutes; minutes < closeMinutes; minutes += 30) {
    const hour = Math.floor(minutes / 60);
    const min = minutes % 60;
    const time24 = `${hour.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`;

    // Check if this time slot is within a break
    const isInBreak = daySchedule.breaks.some((brk) => {
      const [breakStartHour, breakStartMin] = brk.start.split(":").map(Number);
      const [breakEndHour, breakEndMin] = brk.end.split(":").map(Number);
      const breakStartMinutes = breakStartHour * 60 + breakStartMin;
      const breakEndMinutes = breakEndHour * 60 + breakEndMin;
      return minutes >= breakStartMinutes && minutes < breakEndMinutes;
    });

    // Only add slot if it's not in a break
    if (!isInBreak) {
      slots.push(formatTime12Hour(time24, locale));
    }
  }

  return slots;
};

const generateDefaultTimeSlots = (locale: string): string[] => {
  const slots: string[] = [];
  for (let hour = 9; hour < 18; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const time24 = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
      slots.push(formatTime12Hour(time24, locale));
    }
  }
  return slots;
};

const timeLabelToMinutes = (time12: string): number => {
  // Regex to handle localized AM/PM
  const match = time12.match(/(\d+):(\d+)\s*(.*)/);
  if (!match) return 0;

  let [, hourStr, minuteStr, period] = match;
  let hours = Number(hourStr);
  const minutes = Number(minuteStr);

  // Period handling (rough fallback, ideally we use 24h keys or store minutes)
  period = period.trim().toLowerCase();
  if ((period.includes("p") || period.includes("م")) && hours !== 12) {
    hours += 12;
  } else if ((period.includes("a") || period.includes("ص")) && hours === 12) {
    hours = 0;
  }

  return hours * 60 + minutes;
};

export default function Bookings({
  initialData,
  initialDate,
  availability: initialAvailability,
}: BookingsProps) {
  const t = useTranslations("DashboardBookings");
  const locale = useLocale();
  const [view, setView] = useState<"calendar" | "list">("list");
  const [calendarPreview, setCalendarPreview] = useState<"day" | "week">(
    "week",
  );
  const [selectedDate, setSelectedDate] = useState(
    parse(initialDate, "yyyy-MM-dd", new Date()),
  );
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [allBookings, setAllBookings] = useState<DisplayBooking[]>(initialData);
  const [availability] = useState<ApiAvailability | null>(initialAvailability);

  // Refresh all bookings (called after successful booking creation)
  const refreshBookings = useCallback(async () => {
    try {
      const result = await getBookings();
      if (result.success && result.data) {
        // Transform the fetched data
        const transformed = transformBookings(result.data);
        setAllBookings(transformed);
      }
    } catch (error) {
      console.error("Error refreshing bookings:", error);
    }
  }, []);

  // Filter bookings by selected date (client-side filtering)
  const displayBookings = useMemo(() => {
    const selectedDateString = format(selectedDate, "yyyy-MM-dd");
    return allBookings
      .filter((booking) => {
        const bookingDate = new Date(booking.startAt);
        const bookingDateString = format(bookingDate, "yyyy-MM-dd");
        return bookingDateString === selectedDateString;
      })
      .sort((a, b) => {
        return new Date(a.startAt).getTime() - new Date(b.startAt).getTime();
      });
  }, [allBookings, selectedDate]);

  const weekDates = useMemo(() => {
    const weekStart = startOfWeek(selectedDate, { weekStartsOn: 0 });
    return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  }, [selectedDate]);

  const weekDateKeys = useMemo(
    () => weekDates.map((date) => format(date, "yyyy-MM-dd")),
    [weekDates],
  );

  const weeklyBookingsByDate = useMemo(() => {
    const grouped: Record<string, DisplayBooking[]> = {};

    weekDateKeys.forEach((dateKey) => {
      grouped[dateKey] = [];
    });

    allBookings.forEach((booking) => {
      const bookingDateString = format(new Date(booking.startAt), "yyyy-MM-dd");
      if (grouped[bookingDateString]) {
        grouped[bookingDateString].push(booking);
      }
    });

    Object.values(grouped).forEach((bookings) => {
      bookings.sort(
        (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime(),
      );
    });

    return grouped;
  }, [allBookings, weekDateKeys]);

  const weeklyBookings = useMemo(
    () =>
      weekDateKeys.flatMap((dateKey) => weeklyBookingsByDate[dateKey] ?? []),
    [weekDateKeys, weeklyBookingsByDate],
  );

  const weekDayConfigs = useMemo(() => {
    return weekDates.map((date) => {
      const dateKey = format(date, "yyyy-MM-dd");
      const daySchedule = availability?.weekly.find(
        (schedule) => schedule.day === date.getDay(),
      );

      if (!availability) {
        return {
          date,
          dateKey,
          daySlots: generateDefaultTimeSlots(locale),
          openingHours: `${formatTime12Hour("09:00", locale)} - ${formatTime12Hour("18:00", locale)}`,
          isClosed: false,
        };
      }

      if (!daySchedule || !daySchedule.enabled) {
        return {
          date,
          dateKey,
          daySlots: [] as string[],
          openingHours: t("closed"),
          isClosed: true,
        };
      }

      return {
        date,
        dateKey,
        daySlots: generateTimeSlotsFromAvailability(daySchedule, locale),
        openingHours: `${formatTime12Hour(daySchedule.open, locale)} - ${formatTime12Hour(daySchedule.close, locale)}`,
        isClosed: false,
      };
    });
  }, [weekDates, availability, t, locale]);

  const weekBookingsByDateAndTime = useMemo(() => {
    const grouped: Record<string, Record<string, DisplayBooking[]>> = {};

    weekDateKeys.forEach((dateKey) => {
      grouped[dateKey] = {};
    });

    weeklyBookings.forEach((booking) => {
      const bookingDateString = format(new Date(booking.startAt), "yyyy-MM-dd");
      if (!grouped[bookingDateString]) {
        return;
      }

      if (!grouped[bookingDateString][booking.time]) {
        grouped[bookingDateString][booking.time] = [];
      }

      grouped[bookingDateString][booking.time].push(booking);
    });

    Object.values(grouped).forEach((timeMap) => {
      Object.values(timeMap).forEach((bookings) => {
        bookings.sort(
          (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime(),
        );
      });
    });

    return grouped;
  }, [weeklyBookings, weekDateKeys]);

  const weekGridSlots = useMemo(() => {
    const slotSet = new Set<string>();

    weekDayConfigs.forEach((day) => {
      day.daySlots.forEach((slot) => {
        slotSet.add(slot);
      });
    });

    weeklyBookings.forEach((booking) => {
      slotSet.add(booking.time);
    });

    return Array.from(slotSet).sort(
      (a, b) => timeLabelToMinutes(a) - timeLabelToMinutes(b),
    );
  }, [weekDayConfigs, weeklyBookings]);

  // Generate time slots based on business availability for selected date
  const timeSlots = useMemo(() => {
    if (!availability) {
      return generateDefaultTimeSlots(locale);
    }

    // Get day of week (0 = Sunday, 1 = Monday, etc.)
    const dayOfWeek = selectedDate.getDay();

    // Find the schedule for this day
    const daySchedule = availability.weekly.find(
      (schedule) => schedule.day === dayOfWeek,
    );

    return generateTimeSlotsFromAvailability(daySchedule, locale);
  }, [availability, selectedDate, locale]);

  const summarySourceBookings = useMemo(() => {
    if (view === "calendar" && calendarPreview === "week") {
      return weeklyBookings;
    }
    return displayBookings;
  }, [view, calendarPreview, weeklyBookings, displayBookings]);

  // Calculate summary stats
  const summaryStats = useMemo(() => {
    const totalBookings = summarySourceBookings.length;
    const totalDuration = summarySourceBookings.reduce(
      (sum, b) => sum + b.duration,
      0,
    );
    const totalRevenue = summarySourceBookings.reduce(
      (sum, b) => sum + b.price,
      0,
    );

    return {
      totalBookings,
      totalDuration,
      totalRevenue,
    };
  }, [summarySourceBookings]);

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat(locale, {
      weekday: "long",
      month: "long",
      day: "numeric",
    }).format(date);
  };

  const formatWeekRange = (dates: Date[]) => {
    const weekStart = dates[0];
    const weekEnd = dates[dates.length - 1];

    if (!weekStart || !weekEnd) {
      return "";
    }

    const startFormatter = new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
    });
    const endFormatter = new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    return `${startFormatter.format(weekStart)} - ${endFormatter.format(weekEnd)}`;
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (hours > 0) {
      return t("duration.hoursMinutes", { hours, minutes: remainingMinutes });
    }
    return t("duration.minutes", { count: minutes });
  };

  const formatShortDay = (date: Date) =>
    new Intl.DateTimeFormat(locale, {
      weekday: "short",
      day: "numeric",
    }).format(date);

  const headerTitle =
    view === "calendar" && calendarPreview === "week"
      ? formatWeekRange(weekDates)
      : formatDate(selectedDate);

  const headerBookingCount =
    view === "calendar" && calendarPreview === "week"
      ? weeklyBookings.length
      : displayBookings.length;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-muted text-muted-foreground";
      case "confirmed":
        return "bg-gradient-to-r from-primary/10 to-accent/10 text-primary border border-primary/20";
      case "pending":
        return "bg-warning/10 text-warning border border-warning/20";
      default:
        return "bg-secondary text-secondary-foreground";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "completed":
      case "confirmed":
      case "pending":
        return t(`status.${status}`);
      default:
        return status;
    }
  };

  const handleDateChange = (direction: "prev" | "next") => {
    const dateStep = view === "calendar" && calendarPreview === "week" ? 7 : 1;
    const newDate = new Date(selectedDate);
    if (direction === "prev") {
      newDate.setDate(newDate.getDate() - dateStep);
    } else {
      newDate.setDate(newDate.getDate() + dateStep);
    }
    setSelectedDate(newDate);
  };

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium text-foreground">{t("heading")}</h1>
          <p className="text-muted-foreground mt-1">
            {t("description")}
          </p>
        </div>
        <Button
          onClick={() => setIsBookingModalOpen(true)}
          className="bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
        >
          <Plus size={18} className="mr-2" />
          {t("actions.addBooking")}
        </Button>
      </div>

      {/* Date navigation */}
      <div className="flex items-center justify-between bg-card rounded-xl border border-border p-4">
        <button
          onClick={() => handleDateChange("prev")}
          className="p-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
          <h2 className="font-medium text-foreground">{headerTitle}</h2>
          <p className="text-sm text-muted-foreground">
            {view === "calendar" && calendarPreview === "week"
              ? t("dateNav.weekAppointmentCount", { count: headerBookingCount })
              : t("dateNav.appointmentCount", { count: headerBookingCount })}
          </p>
        </div>
        <button
          onClick={() => handleDateChange("next")}
          className="p-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* View toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => setView("list")}
          className={`px-4 py-2 text-sm rounded-md transition-colors ${
            view === "list"
              ? "bg-secondary text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {t("views.list")}
        </button>
        <button
          onClick={() => setView("calendar")}
          className={`px-4 py-2 text-sm rounded-md transition-colors ${
            view === "calendar"
              ? "bg-secondary text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {t("views.calendar")}
        </button>
      </div>

      {view === "calendar" && (
        <div className="flex gap-2">
          <button
            onClick={() => setCalendarPreview("day")}
            className={`px-4 py-2 text-sm rounded-md transition-colors ${
              calendarPreview === "day"
                ? "bg-secondary text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t("views.dayPreview")}
          </button>
          <button
            onClick={() => setCalendarPreview("week")}
            className={`px-4 py-2 text-sm rounded-md transition-colors ${
              calendarPreview === "week"
                ? "bg-secondary text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t("views.weekPreview")}
          </button>
        </div>
      )}

      {/* Bookings list */}
      {view === "list" && (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          {displayBookings.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <p>{t("empty.noBookingsForDate")}</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {displayBookings.map((booking) => (
                <div
                  key={booking.id}
                  className="px-6 py-4 flex items-center gap-6 hover:bg-secondary/30 transition-colors cursor-pointer"
                >
                  {/* Time */}
                  <div className="w-24 flex-shrink-0">
                    <p className="font-medium text-foreground">
                      {booking.time}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDuration(booking.duration)}
                    </p>
                  </div>

                  {/* Customer & Service */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3">
                      <div>
                        <p className="font-medium text-foreground">
                          {booking.customer}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {booking.service}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Status */}
                  <div
                    className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(
                      booking.status,
                    )}`}
                  >
                    {getStatusLabel(booking.status)}
                  </div>

                  {/* Price */}
                  <div className="w-20 text-right flex-shrink-0">
                    <p className="font-medium text-foreground">
                      {formatCurrency(booking.price)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Calendar view */}
      {view === "calendar" && (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          {calendarPreview === "day" ? (
            <div className="divide-y divide-border">
              {timeSlots.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <p>{t("empty.noAvailabilityForDay")}</p>
                </div>
              ) : (
                timeSlots.map((slot) => {
                  const slotBookings = displayBookings.filter(
                    (b) => b.time === slot,
                  );
                  return (
                    <div key={slot} className="flex">
                      <div className="w-24 px-4 py-3 text-sm text-muted-foreground border-r border-border flex-shrink-0">
                        {slot}
                      </div>
                      <div className="flex-1 px-4 py-2 min-h-[3rem] space-y-2">
                        {slotBookings.map((booking) => (
                          <div
                            key={booking.id}
                            className={`px-3 py-2 rounded-md ${
                              booking.status === "completed"
                                ? "bg-muted/50"
                                : booking.status === "confirmed"
                                  ? "bg-success/10 border border-success/20"
                                  : "bg-warning/10 border border-warning/20"
                            }`}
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
                      <div key={day.dateKey} className="border-l border-border px-3 py-3">
                        <p className="text-sm font-medium text-foreground">
                          {formatShortDay(day.date)}
                        </p>
                        <p className="text-xs text-muted-foreground">{day.openingHours}</p>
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
                        style={{ gridTemplateColumns: "6rem repeat(7, minmax(0, 1fr))" }}
                      >
                        <div className="px-3 py-3 text-xs text-muted-foreground border-r border-border">
                          {slot}
                        </div>
                        {weekDayConfigs.map((day) => {
                          const bookingsForCell =
                            weekBookingsByDateAndTime[day.dateKey]?.[slot] ?? [];
                          const isOpenSlot = day.daySlots.includes(slot);

                          return (
                            <div
                              key={`${day.dateKey}-${slot}`}
                              className={`min-h-[4.5rem] border-l border-border p-2 ${isOpenSlot ? "" : "bg-muted/30"}`}
                            >
                              {bookingsForCell.length > 0 ? (
                                <div className="space-y-1.5">
                                  {bookingsForCell.map((booking) => (
                                    <div
                                      key={booking.id}
                                      className={`rounded-md px-2 py-1.5 ${booking.status === "completed"
                                        ? "bg-muted/50"
                                        : booking.status === "confirmed"
                                          ? "bg-success/10 border border-success/20"
                                          : "bg-warning/10 border border-warning/20"
                                        }`}
                                    >
                                      <p className="text-xs font-medium text-foreground truncate">
                                        {booking.customer}
                                      </p>
                                      <p className="text-[11px] text-muted-foreground truncate">
                                        {booking.service} - {formatDuration(booking.duration)}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                !isOpenSlot &&
                                day.isClosed && (
                                  <p className="text-[11px] text-muted-foreground">{t("closed")}</p>
                                )
                              )}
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
      )}

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-colors"
          whileHover={{ y: -2 }}
          transition={{ duration: 0.2 }}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
              <User className="w-5 h-5 text-primary" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-2xl font-medium text-foreground">
            {summaryStats.totalBookings}
          </p>
          <p className="text-sm text-muted-foreground">{t("summary.totalBookings")}</p>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-colors"
          whileHover={{ y: -2 }}
          transition={{ duration: 0.2 }}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-primary" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-2xl font-medium text-foreground">
            {formatDuration(summaryStats.totalDuration)}
          </p>
          <p className="text-sm text-muted-foreground">{t("summary.bookedTime")}</p>
        </motion.div>
        <motion.div
          className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-colors"
          whileHover={{ y: -2 }}
          transition={{ duration: 0.2 }}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-primary" strokeWidth={1.5} />
            </div>
          </div>
          <p className="text-2xl font-medium text-foreground">
            {formatCurrency(summaryStats.totalRevenue)}
          </p>
          <p className="text-sm text-muted-foreground">{t("summary.expectedRevenue")}</p>
        </motion.div>
      </div>

      {/* Booking Modal */}
      <BookingModal
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        onSuccess={refreshBookings}
      />
    </motion.div>
  );
}
