"use client";

import ProviderScheduleClient from "@/app/[locale]/provider/schedule/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoProviderSchedulePageData } from "@/lib/demo/live-adapters";

export default function DemoProviderSchedulePage() {
  const { session, hydrated, updateSession } = useDemoStore();

  if (!hydrated || !session) {
    return <div className="h-80 rounded-3xl border border-border/70 bg-card/40" />;
  }

  const data = getDemoProviderSchedulePageData(session.provider);

  return (
    <ProviderScheduleClient
      data={data}
      onCheckIn={async (bookingId) => {
        updateSession((current) => ({
          ...current,
          provider: {
            ...current.provider,
            bookings: current.provider.bookings.map((booking) =>
              booking.id === bookingId
                ? { ...booking, status: "checked_in" }
                : booking,
            ),
          },
        }));
      }}
      onCheckOut={async (bookingId) => {
        updateSession((current) => ({
          ...current,
          provider: {
            ...current.provider,
            bookings: current.provider.bookings.map((booking) =>
              booking.id === bookingId
                ? { ...booking, status: "completed" }
                : booking,
            ),
          },
        }));
      }}
    />
  );
}
