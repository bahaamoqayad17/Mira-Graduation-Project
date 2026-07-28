"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  CalendarRange,
  Clock3,
  Copy,
  Loader2,
  LockKeyhole,
  Plus,
  Save,
  TimerReset,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { updateProviderAvailability } from "@/actions/provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import ProviderInfoCard from "@/components/provider/ProviderInfoCard";
import ProviderMetricCard from "@/components/provider/ProviderMetricCard";
import { DAY_KEY_TO_NUMBER, type ApiDaySchedule } from "@/types/availability";
import type {
  ProviderAvailabilityDay,
  ProviderAvailabilityPageData,
} from "@/types/provider";

const formatTime = (value: string) => {
  const [hourString, minuteString] = value.split(":");
  let hour = Number.parseInt(hourString, 10);
  const minute = minuteString;
  const suffix = hour >= 12 ? "PM" : "AM";
  if (hour === 0) hour = 12;
  if (hour > 12) hour -= 12;
  return `${hour}:${minute} ${suffix}`;
};

const toWeeklyPayload = (days: ProviderAvailabilityDay[]): ApiDaySchedule[] =>
  days.map((day) => ({
    day:
      DAY_KEY_TO_NUMBER[
        day.shortLabel as keyof typeof DAY_KEY_TO_NUMBER
      ],
    enabled: day.enabled,
    open: day.open,
    close: day.close,
    breaks: day.breaks.map((item) => ({
      label: item.label,
      start: item.start,
      end: item.end,
    })),
  }));

export default function Client({
  data,
  routeBase = "/provider",
  onSaveAvailability,
}: {
  data: ProviderAvailabilityPageData;
  routeBase?: string;
  onSaveAvailability?: (weekly: ApiDaySchedule[]) => Promise<void> | void;
}) {
  const router = useRouter();
  const [week, setWeek] = useState(data.providerAvailability);
  const [selectedDayKey, setSelectedDayKey] = useState(week[0]?.key ?? "mon");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setWeek(data.providerAvailability);
    setSelectedDayKey(data.providerAvailability[0]?.key ?? "mon");
  }, [data.providerAvailability]);

  const selectedDay =
    week.find((day) => day.key === selectedDayKey) ?? week[0];

  const metrics = useMemo(() => {
    const enabledDays = week.filter((day) => day.enabled).length;
    const protectedBlocks = week.reduce((total, day) => total + day.breaks.length, 0);
    const totalHours = week.reduce((total, day) => {
      if (!day.enabled) return total;
      const [openHour, openMinute] = day.open.split(":").map(Number);
      const [closeHour, closeMinute] = day.close.split(":").map(Number);
      const shiftMinutes =
        closeHour * 60 + closeMinute - (openHour * 60 + openMinute);
      const breakMinutes = day.breaks.reduce((breakTotal, item) => {
        const [startHour, startMinute] = item.start.split(":").map(Number);
        const [endHour, endMinute] = item.end.split(":").map(Number);
        return (
          breakTotal +
          (endHour * 60 + endMinute - (startHour * 60 + startMinute))
        );
      }, 0);
      return total + Math.max(0, shiftMinutes - breakMinutes) / 60;
    }, 0);

    return [
      {
        icon: Clock3,
        label: "Weekly hours",
        value: `${totalHours.toFixed(1)}h`,
        note: "Editable provider hours minus protected breaks.",
        tone: "blue" as const,
      },
      {
        icon: LockKeyhole,
        label: "Protected blocks",
        value: String(protectedBlocks),
        note: "Breaks and intentional holds across the week.",
        tone: "violet" as const,
      },
      {
        icon: TimerReset,
        label: "Enabled days",
        value: String(enabledDays),
        note: "Days currently open for bookings.",
        tone: "green" as const,
      },
      {
        icon: CalendarRange,
        label: "Business schedule",
        value: String(data.businessHours.filter((day) => day.enabled).length),
        note: "Business-wide operating days returned by the backend.",
        tone: "amber" as const,
      },
    ];
  }, [data.businessHours, week]);

  const updateDay = (
    dayKey: string,
    updater: (day: ProviderAvailabilityDay) => ProviderAvailabilityDay,
  ) => {
    setWeek((current) =>
      current.map((day) => (day.key === dayKey ? updater(day) : day)),
    );
  };

  const addBreak = () => {
    if (!selectedDay) return;
    updateDay(selectedDay.key, (day) => ({
      ...day,
      breaks: [
        ...day.breaks,
        {
          id: `${day.key}-break-${Date.now()}`,
          label: `Break ${day.breaks.length + 1}`,
          start: "12:00",
          end: "12:30",
        },
      ],
    }));
  };

  const removeBreak = (breakId: string) => {
    if (!selectedDay) return;
    updateDay(selectedDay.key, (day) => ({
      ...day,
      breaks: day.breaks.filter((item) => item.id !== breakId),
    }));
  };

  const copyToEnabledDays = () => {
    if (!selectedDay) return;
    setWeek((current) =>
      current.map((day) =>
        day.key === selectedDay.key
          ? day
          : {
              ...day,
              open: selectedDay.open,
              close: selectedDay.close,
              breaks: selectedDay.breaks.map((item, index) => ({
                ...item,
                id: `${day.key}-break-${index}`,
              })),
            },
      ),
    );
    toast.success(`Copied ${selectedDay.label} rhythm across the rest of the week.`);
  };

  const handleSave = () => {
    startTransition(async () => {
      const weekly = toWeeklyPayload(week);

      if (onSaveAvailability) {
        await onSaveAvailability(weekly);
        toast.success("Provider availability saved.");
        return;
      }

      const result = await updateProviderAvailability({
        weekly,
      });

      if (!result.success) {
        toast.error(result.error || "Failed to save provider availability.");
        return;
      }

      toast.success("Provider availability saved.");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5">
            Availability
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Working hours and protected time for {data.businessName}
          </h1>
          <p className="max-w-4xl text-base leading-7 text-muted-foreground">
            This keeps the provider schedule operational. Edit when you are
            bookable, protect breaks, and make sure MIRA only recovers the time
            you actually want opened.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={copyToEnabledDays}>
            <Copy className="me-2 h-4 w-4" />
            Copy selected day
          </Button>
          <Button type="button" onClick={handleSave} disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
                Saving
              </>
            ) : (
              <>
                <Save className="me-2 h-4 w-4" />
                Save changes
              </>
            )}
          </Button>
        </div>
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

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Weekly provider availability</CardTitle>
            <CardDescription>
              Edit your real working week. Business hours stay visible beside it
              so provider hours do not drift out of sync with the shop.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-4 xl:grid-cols-7">
              {week.map((day) => (
                <button
                  key={day.key}
                  type="button"
                  onClick={() => setSelectedDayKey(day.key)}
                  className={`rounded-lg border px-3 py-3 text-start transition-colors ${
                    day.key === selectedDayKey
                      ? "border-primary/30 bg-primary/10"
                      : "border-border/70 bg-background/70 hover:border-primary/20"
                  }`}
                >
                  <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">
                    {day.shortLabel}
                  </p>
                  <p className="mt-2 font-medium">{day.label}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {day.enabled ? `${formatTime(day.open)} - ${formatTime(day.close)}` : "Closed"}
                  </p>
                </button>
              ))}
            </div>

            {selectedDay ? (
              <div className="rounded-xl border border-border/70 bg-background/70 p-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <p className="font-medium">{selectedDay.label}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Adjust the hours, then manage breaks below.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Label htmlFor={`enabled-${selectedDay.key}`}>Available</Label>
                    <Switch
                      id={`enabled-${selectedDay.key}`}
                      checked={selectedDay.enabled}
                      onCheckedChange={(checked) =>
                        updateDay(selectedDay.key, (day) => ({
                          ...day,
                          enabled: checked,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Open</Label>
                    <Input
                      type="time"
                      value={selectedDay.open}
                      disabled={!selectedDay.enabled}
                      onChange={(event) =>
                        updateDay(selectedDay.key, (day) => ({
                          ...day,
                          open: event.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Close</Label>
                    <Input
                      type="time"
                      value={selectedDay.close}
                      disabled={!selectedDay.enabled}
                      onChange={(event) =>
                        updateDay(selectedDay.key, (day) => ({
                          ...day,
                          close: event.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">Protected blocks</p>
                      <p className="text-sm text-muted-foreground">
                        Lunch, admin time, or any other window MIRA should leave alone.
                      </p>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={addBreak}>
                      <Plus className="me-2 h-4 w-4" />
                      Add break
                    </Button>
                  </div>

                  {selectedDay.breaks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border/70 px-4 py-6 text-sm text-muted-foreground">
                      No protected blocks for this day yet.
                    </div>
                  ) : (
                    selectedDay.breaks.map((item) => (
                      <div
                        key={item.id}
                        className="grid gap-3 rounded-lg border border-border/70 bg-background/80 p-3 sm:grid-cols-[1.2fr_1fr_1fr_auto]"
                      >
                        <Input
                          value={item.label}
                          onChange={(event) =>
                            updateDay(selectedDay.key, (day) => ({
                              ...day,
                              breaks: day.breaks.map((current) =>
                                current.id === item.id
                                  ? { ...current, label: event.target.value }
                                  : current,
                              ),
                            }))
                          }
                        />
                        <Input
                          type="time"
                          value={item.start}
                          onChange={(event) =>
                            updateDay(selectedDay.key, (day) => ({
                              ...day,
                              breaks: day.breaks.map((current) =>
                                current.id === item.id
                                  ? { ...current, start: event.target.value }
                                  : current,
                              ),
                            }))
                          }
                        />
                        <Input
                          type="time"
                          value={item.end}
                          onChange={(event) =>
                            updateDay(selectedDay.key, (day) => ({
                              ...day,
                              breaks: day.breaks.map((current) =>
                                current.id === item.id
                                  ? { ...current, end: event.target.value }
                                  : current,
                              ),
                            }))
                          }
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeBreak(item.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Business hours reference</CardTitle>
              <CardDescription>
                Read-only business hours returned from the backend for context.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.businessHours.map((day) => (
                <ProviderInfoCard
                  key={day.key}
                  label={day.label}
                  value={
                    day.enabled
                      ? `${formatTime(day.open)} - ${formatTime(day.close)}`
                      : "Closed"
                  }
                  icon={CalendarRange}
                  valueClassName="mt-2 text-sm text-muted-foreground"
                />
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Operational follow-through</CardTitle>
              <CardDescription>
                Availability should protect the schedule and feed recovery.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button asChild variant="outline" className="w-full">
                <Link href={`${routeBase}/schedule`}>Open provider schedule</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link href={`${routeBase}/waitlist`}>Open waitlist</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
