"use client";

import ProviderAvailabilityClient from "@/app/[locale]/provider/availability/client";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { getDemoProviderAvailabilityPageData } from "@/lib/demo/live-adapters";
import type { ApiDaySchedule } from "@/types/availability";

const DAY_NUMBER_TO_SHORT: Record<number, string> = {
  0: "Sun",
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
};

const to12Hour = (value: string) => {
  const [hourString, minuteString] = value.split(":");
  let hour = Number.parseInt(hourString, 10);
  const minute = minuteString;
  const suffix = hour >= 12 ? "PM" : "AM";

  if (hour === 0) hour = 12;
  if (hour > 12) hour -= 12;

  return `${hour}:${minute} ${suffix}`;
};

export default function DemoProviderAvailabilityPage() {
  const { session, hydrated, updateSession } = useDemoStore();

  if (!hydrated || !session) {
    return <div className="h-80 rounded-3xl border border-border/70 bg-card/40" />;
  }

  return (
    <ProviderAvailabilityClient
      data={getDemoProviderAvailabilityPageData(session.provider)}
      routeBase="/demo/provider"
      onSaveAvailability={async (weekly: ApiDaySchedule[]) => {
        updateSession((current) => ({
          ...current,
          provider: {
            ...current.provider,
            availability: weekly.map((day) => ({
              day: DAY_NUMBER_TO_SHORT[day.day] || "Mon",
              enabled: day.enabled,
              start: day.enabled ? to12Hour(day.open) : "",
              end: day.enabled ? to12Hour(day.close) : "",
            })),
          },
        }));
      }}
    />
  );
}
