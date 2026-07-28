"use client";

import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DisplayBooking } from "./utils";

interface BookingsListViewProps {
  bookings: DisplayBooking[];
  activeBookingAction: {
    id: string;
    type: "checkIn" | "checkOut";
  } | null;
  formatDuration: (minutes: number) => string;
  formatCurrency: (value: number) => string;
  getStatusColor: (status: string) => string;
  getStatusLabel: (status: string) => string;
  onBookingAction: (
    booking: DisplayBooking,
    type: "checkIn" | "checkOut",
  ) => void;
}

export default function BookingsListView({
  bookings,
  activeBookingAction,
  formatDuration,
  formatCurrency,
  getStatusColor,
  getStatusLabel,
  onBookingAction,
}: BookingsListViewProps) {
  const t = useTranslations("DashboardBookings");

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      {bookings.length === 0 ? (
        <div className="p-12 text-center text-muted-foreground">
          <p>{t("empty.noBookingsForDate")}</p>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {bookings.map((booking) => (
            <div
              key={booking.id}
              className="flex cursor-pointer items-center gap-6 px-6 py-4 transition-colors hover:bg-secondary/30"
            >
              <div className="w-24 flex-shrink-0">
                <p className="font-medium text-foreground">{booking.time}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDuration(booking.duration)}
                </p>
              </div>

              <div className="min-w-0 flex-1">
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

              <div
                className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${getStatusColor(
                  booking.status,
                )}`}
              >
                {getStatusLabel(booking.status)}
              </div>

              <div className="w-20 flex-shrink-0 text-right">
                <p className="font-medium text-foreground">
                  {formatCurrency(booking.price)}
                </p>
              </div>

              <div className="flex w-32 flex-shrink-0 justify-end">
                {booking.status === "confirmed" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={activeBookingAction?.id === booking.id}
                    onClick={() => onBookingAction(booking, "checkIn")}
                  >
                    {activeBookingAction?.id === booking.id &&
                    activeBookingAction.type === "checkIn" ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    {t("actions.checkIn")}
                  </Button>
                ) : booking.status === "in_progress" ||
                  Boolean(booking.checkedInAt && !booking.checkedOutAt) ? (
                  <Button
                    size="sm"
                    className="bg-gradient-to-r from-primary to-accent transition-opacity hover:opacity-90"
                    disabled={activeBookingAction?.id === booking.id}
                    onClick={() => onBookingAction(booking, "checkOut")}
                  >
                    {activeBookingAction?.id === booking.id &&
                    activeBookingAction.type === "checkOut" ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    {t("actions.checkOut")}
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
