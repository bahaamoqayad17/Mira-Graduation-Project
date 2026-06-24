"use client";

import { useState, useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  format,
  startOfWeek,
  addDays,
  addWeeks,
  subWeeks,
  isSameDay,
  parseISO,
} from "date-fns";
import { ChevronLeft, ChevronRight, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface TeamMember {
  id: string;
  name: string;
  role: string;
  avatar?: string;
  workingDays: string[];
  workingHours: { start: string; end: string };
}

interface Booking {
  id: string;
  memberId: string;
  customerName: string;
  service: string;
  date: string;
  startTime: string;
  endTime: string;
  status: "confirmed" | "pending" | "completed" | "cancelled";
}

interface TeamCalendarViewProps {
  teamMembers: TeamMember[];
}

// Generate mock bookings for the calendar
const generateMockBookings = (
  members: TeamMember[],
  services: string[],
): Booking[] => {
  const bookings: Booking[] = [];
  const customers = [
    "Mike Johnson",
    "Sarah Williams",
    "David Brown",
    "Emily Davis",
    "Chris Miller",
    "Lisa Anderson",
  ];
  const statuses: Booking["status"][] = ["confirmed", "pending", "completed"];

  const today = new Date();

  members.forEach((member) => {
    // Generate 3-8 bookings per member for the week
    const numBookings = Math.floor(Math.random() * 6) + 3;

    for (let i = 0; i < numBookings; i++) {
      const dayOffset = Math.floor(Math.random() * 7);
      const date = addDays(startOfWeek(today, { weekStartsOn: 1 }), dayOffset);
      const dayName = format(date, "EEE");

      // Only add booking if member works that day
      if (member.workingDays.includes(dayName)) {
        const startHour = Math.floor(Math.random() * 8) + 9; // 9 AM to 5 PM
        const duration = Math.random() > 0.5 ? 1 : 0.5; // 30min or 1hr

        bookings.push({
          id: `${member.id}-${i}`,
          memberId: member.id,
          customerName: customers[Math.floor(Math.random() * customers.length)],
          service: services[Math.floor(Math.random() * services.length)],
          date: format(date, "yyyy-MM-dd"),
          startTime: `${startHour.toString().padStart(2, "0")}:${
            Math.random() > 0.5 ? "00" : "30"
          }`,
          endTime: `${(startHour + Math.floor(duration))
            .toString()
            .padStart(2, "0")}:${duration === 0.5 ? "30" : "00"}`,
          status: statuses[Math.floor(Math.random() * statuses.length)],
        });
      }
    }
  });

  return bookings;
};

const statusColors = {
  confirmed: "bg-cyan/20 text-cyan border-cyan/30",
  pending: "bg-warning/20 text-warning border-warning/30",
  completed: "bg-success/20 text-success border-success/30",
  cancelled: "bg-muted text-muted-foreground border-border",
};

export default function TeamCalendarView({
  teamMembers,
}: TeamCalendarViewProps) {
  const t = useTranslations("TeamCalendarView");
  const locale = useLocale();
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const mockServices = useMemo(
    () => [
      t("mockServices.haircut"),
      t("mockServices.beardTrim"),
      t("mockServices.color"),
      t("mockServices.styling"),
      t("mockServices.hotTowelShave"),
    ],
    [t],
  );

  const bookings = useMemo(
    () => generateMockBookings(teamMembers, mockServices),
    [teamMembers, mockServices]
  );

  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const hours = Array.from({ length: 10 }, (_, i) => i + 9); // 9 AM to 6 PM
  const formatDay = (date: Date) =>
    new Intl.DateTimeFormat(locale, { weekday: "short" }).format(date);
  const formatWeekRange = () => {
    const start = new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
    }).format(weekStart);
    const end = new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(addDays(weekStart, 6));
    return `${start} - ${end}`;
  };
  const formatFullDate = (date: string) =>
    new Intl.DateTimeFormat(locale, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(parseISO(date));
  const getStatusLabel = (status: Booking["status"]) => t(`status.${status}`);

  const getBookingsForMemberAndDay = (memberId: string, date: Date) => {
    return bookings.filter(
      (b) => b.memberId === memberId && b.date === format(date, "yyyy-MM-dd")
    );
  };

  const isWorkingDay = (member: TeamMember, date: Date) => {
    const dayName = format(date, "EEE");
    return member.workingDays.includes(dayName);
  };

  const getBookingPosition = (booking: Booking) => {
    const [startHour, startMin] = booking.startTime.split(":").map(Number);
    const [endHour, endMin] = booking.endTime.split(":").map(Number);

    const startOffset = (startHour - 9) * 60 + startMin;
    const duration = endHour * 60 + endMin - (startHour * 60 + startMin);

    return {
      top: `${(startOffset / 60) * 48}px`,
      height: `${(duration / 60) * 48 - 2}px`,
    };
  };

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrentWeek(subWeeks(currentWeek, 1))}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <h3 className="font-semibold text-foreground">
            {formatWeekRange()}
          </h3>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrentWeek(addWeeks(currentWeek, 1))}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCurrentWeek(new Date())}
        >
          {t("today")}
        </Button>
      </div>

      {/* Calendar Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[900px]">
          {/* Day Headers */}
          <div className="grid grid-cols-[200px_repeat(7,1fr)] border-b border-border">
            <div className="p-3 bg-secondary/50 flex items-center gap-2">
              <Users className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">
                {t("teamMembers")}
              </span>
            </div>
            {weekDays.map((day, i) => (
              <div
                key={i}
                className={`p-3 text-center border-l border-border ${
                  isSameDay(day, new Date()) ? "bg-cyan/5" : "bg-secondary/50"
                }`}
              >
                <p className="text-xs text-muted-foreground">
                  {formatDay(day)}
                </p>
                <p
                  className={`text-lg font-semibold ${
                    isSameDay(day, new Date()) ? "text-cyan" : "text-foreground"
                  }`}
                >
                  {format(day, "d")}
                </p>
              </div>
            ))}
          </div>

          {/* Team Member Rows */}
          {teamMembers.map((member) => (
            <div
              key={member.id}
              className="grid grid-cols-[200px_repeat(7,1fr)] border-b border-border last:border-b-0"
            >
              {/* Member Info */}
              <div className="p-3 bg-card flex items-center gap-3 border-r border-border">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={member.avatar} />
                  <AvatarFallback className="bg-secondary text-foreground text-xs">
                    {member.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {member.name}
                  </p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {member.role}
                  </p>
                </div>
              </div>

              {/* Day Cells */}
              {weekDays.map((day, dayIndex) => {
                const dayBookings = getBookingsForMemberAndDay(member.id, day);
                const isWorking = isWorkingDay(member, day);

                return (
                  <div
                    key={dayIndex}
                    className={`relative min-h-[120px] border-l border-border ${
                      !isWorking
                        ? "bg-muted/30"
                        : isSameDay(day, new Date())
                        ? "bg-cyan/5"
                        : ""
                    }`}
                  >
                    {!isWorking ? (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-xs text-muted-foreground">
                          {t("off")}
                        </span>
                      </div>
                    ) : (
                      <div className="relative h-full p-1">
                        {dayBookings.map((booking) => {
                          const position = getBookingPosition(booking);
                          return (
                            <Tooltip key={booking.id}>
                              <TooltipTrigger asChild>
                                <button
                                  onClick={() => setSelectedBooking(booking)}
                                  className={`absolute left-1 right-1 rounded-md px-2 py-1 text-left border transition-all hover:scale-[1.02] hover:z-10 ${
                                    statusColors[booking.status]
                                  }`}
                                  style={{
                                    top: position.top,
                                    height: position.height,
                                  }}
                                >
                                  <p className="text-xs font-medium truncate">
                                    {booking.customerName}
                                  </p>
                                  <p className="text-[10px] opacity-80 truncate">
                                    {booking.service}
                                  </p>
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="font-medium">
                                  {booking.customerName}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {booking.service}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {booking.startTime} - {booking.endTime}
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Booking Detail Dialog */}
      <Dialog
        open={!!selectedBooking}
        onOpenChange={() => setSelectedBooking(null)}
      >
        <DialogContent className="max-w-md">
          {selectedBooking && (
            <>
              <DialogHeader>
                <DialogTitle>{t("bookingDetails")}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    {t("fields.customer")}
                  </span>
                  <span className="font-medium">
                    {selectedBooking.customerName}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{t("fields.service")}</span>
                  <span className="font-medium">{selectedBooking.service}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{t("fields.date")}</span>
                  <span className="font-medium">
                    {formatFullDate(selectedBooking.date)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{t("fields.time")}</span>
                  <span className="font-medium">
                    {selectedBooking.startTime} - {selectedBooking.endTime}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{t("fields.status")}</span>
                  <Badge className={statusColors[selectedBooking.status]}>
                    {getStatusLabel(selectedBooking.status)}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{t("fields.provider")}</span>
                  <span className="font-medium">
                    {
                      teamMembers.find((m) => m.id === selectedBooking.memberId)
                        ?.name
                    }
                  </span>
                </div>
                <div className="flex gap-2 pt-4">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setSelectedBooking(null)}
                  >
                    {t("actions.close")}
                  </Button>
                  <Button className="flex-1 btn-gradient">{t("actions.editBooking")}</Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
