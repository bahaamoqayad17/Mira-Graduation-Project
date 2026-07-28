"use client";

import { useCallback, useMemo } from "react";
import BookingsClient from "@/app/[locale]/dashboard/bookings/client";
import { transformBookings } from "@/app/[locale]/dashboard/bookings/utils";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import {
  getDemoBusinessAvailability,
  getDemoBusinessBookings,
} from "@/lib/demo/live-adapters";
import type { DisplayBooking } from "@/app/[locale]/dashboard/bookings/utils";

const DEMO_DATE = "2026-07-22";

export default function DemoBusinessBookingsClient() {
  const { session, hydrated, updateSession } = useDemoStore();

  const data = useMemo(() => {
    if (!hydrated || !session) return null;
    return {
      bookings: transformBookings(getDemoBusinessBookings(session.business)),
      availability: getDemoBusinessAvailability(session.business),
    };
  }, [hydrated, session]);

  const updateBookingStatus = useCallback(
    async (booking: DisplayBooking, nextStatus: "checked_in" | "completed") => {
      updateSession((current) => ({
        ...current,
        business: {
          ...current.business,
          bookings: current.business.bookings.map((item) =>
            item.id === booking.id ? { ...item, status: nextStatus } : item,
          ),
        },
      }));

      if (nextStatus === "checked_in") {
        return {
          ...booking,
          status: "in_progress",
          checkedInAt: booking.startAt,
        };
      }

      return {
        ...booking,
        status: "completed",
        checkedInAt: booking.checkedInAt ?? booking.startAt,
        checkedOutAt: booking.startAt,
      };
    },
    [updateSession],
  );

  if (!data) {
    return (
      <div className="space-y-6">
        <div className="h-24 rounded-2xl border border-border/70 bg-card/40" />
        <div className="h-80 rounded-2xl border border-border/70 bg-card/40" />
      </div>
    );
  }

  return (
    <BookingsClient
      initialData={data.bookings}
      initialDate={DEMO_DATE}
      availability={data.availability}
      onCheckInBooking={(booking) => updateBookingStatus(booking, "checked_in")}
      onCheckOutBooking={(booking) => updateBookingStatus(booking, "completed")}
      allowCreateBooking={false}
    />
  );
}
