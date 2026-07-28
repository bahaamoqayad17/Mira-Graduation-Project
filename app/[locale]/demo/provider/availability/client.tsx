"use client";

import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getProviderAvailabilityDemo } from "@/lib/demo";
import { useDemoStore } from "@/lib/demo/store/use-demo-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const sleep = (ms: number) =>
  new Promise((resolve) => window.setTimeout(resolve, ms));

export default function DemoProviderAvailabilityClient() {
  const { session, hydrated, updateSession } = useDemoStore();
  const [busyDay, setBusyDay] = useState<string | null>(null);

  const availability = useMemo(() => {
    if (!hydrated || !session) return null;
    return getProviderAvailabilityDemo(session.provider);
  }, [hydrated, session]);

  const toggleDay = async (dayKey: string) => {
    setBusyDay(dayKey);
    await sleep(450);
    let nextEnabled = false;
    updateSession((current) => ({
      ...current,
      provider: {
        ...current.provider,
        availability: current.provider.availability.map((day) => {
          if (day.day !== dayKey) return day;
          nextEnabled = !day.enabled;
          return { ...day, enabled: nextEnabled };
        }),
      },
    }));
    setBusyDay(null);
    toast.success(`${dayKey} is now ${nextEnabled ? "open" : "closed"}.`);
  };

  if (!hydrated || !session || !availability) {
    return (
      <div className="space-y-6">
        <div className="h-24 rounded-2xl border border-border/70 bg-card/40" />
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="h-28 rounded-2xl border border-border/70 bg-card/40"
            />
          ))}
        </div>
        <div className="h-96 rounded-2xl border border-border/70 bg-card/40" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <Badge variant="outline" className="border-primary/25 bg-primary/5 text-primary">
          Provider demo / Availability
        </Badge>
        <h2 className="text-3xl font-semibold tracking-tight">
          Provider availability surface
        </h2>
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          This mock weekly editor supports day toggles, which is enough to make the
          demo feel operational before we build a richer time editor.
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Enabled days</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {availability.summary.enabledDays}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Coverage</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">
            {availability.summary.consistencyScore}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Weekly availability</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {availability.availability.map((day) => (
            <div
              key={day.day}
              className="flex flex-col gap-3 rounded-xl border border-border/60 p-4 md:flex-row md:items-center md:justify-between"
            >
              <div>
                <h3 className="font-semibold">{day.day}</h3>
                <p className="text-sm text-muted-foreground">
                  {day.enabled ? `${day.startTime} - ${day.endTime}` : "Closed"}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={busyDay === day.day}
                onClick={() => toggleDay(day.day)}
              >
                {busyDay === day.day ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                Toggle day
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
