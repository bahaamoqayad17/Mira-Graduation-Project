"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Save, Plus, X, Coffee, Calendar, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { updateAvailability } from "@/actions/availability-actions";
import {
  ApiAvailability,
  DaySchedule,
  Break,
  DAY_NUMBER_TO_KEY,
  DAY_KEY_TO_NUMBER,
} from "@/types/availability";

const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

const daysOfWeek = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const generateTimeSlots = () => {
  const slots: string[] = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let min = 0; min < 60; min += 30) {
      slots.push(
        `${hour.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`
      );
    }
  }
  return slots;
};

const timeSlots = generateTimeSlots();

const formatTimeTo12Hour = (time: string) => {
  const [hourString, minute] = time.split(":");
  const hour = Number.parseInt(hourString, 10);
  const period = hour >= 12 ? "PM" : "AM";
  const normalizedHour = hour % 12 || 12;

  return `${normalizedHour}:${minute} ${period}`;
};

// Convert API format to UI format
const apiToUISchedule = (apiData: ApiAvailability): Record<string, DaySchedule> => {
  const schedule: Record<string, DaySchedule> = {};
  
  // Initialize all days with defaults
  daysOfWeek.forEach((dayKey) => {
    schedule[dayKey] = {
      enabled: false,
      openTime: "09:00",
      closeTime: "17:00",
      breaks: [],
    };
  });

  // Map API data to UI format
  apiData.weekly.forEach((daySchedule) => {
    const dayKey = DAY_NUMBER_TO_KEY[daySchedule.day];
    if (dayKey) {
      schedule[dayKey] = {
        enabled: daySchedule.enabled,
        openTime: daySchedule.open,
        closeTime: daySchedule.close,
        breaks: daySchedule.breaks.map((brk, index) => ({
          id: `${daySchedule.day}-${index}`,
          name: brk.label,
          startTime: brk.start,
          endTime: brk.end,
        })),
      };
    }
  });

  return schedule;
};

// Convert UI format to API format
const uiToApiSchedule = (
  schedule: Record<string, DaySchedule>
): { weekly: Array<{ day: number; enabled: boolean; open: string; close: string; breaks: Array<{ label: string; start: string; end: string }> }> } => {
  const weekly = daysOfWeek.map((dayKey) => {
    const daySchedule = schedule[dayKey];
    return {
      day: DAY_KEY_TO_NUMBER[dayKey],
      enabled: daySchedule.enabled,
      open: daySchedule.openTime,
      close: daySchedule.closeTime,
      breaks: daySchedule.breaks.map((brk) => ({
        label: brk.name,
        start: brk.startTime,
        end: brk.endTime,
      })),
    };
  });

  return { weekly };
};

interface AvailabilityClientProps {
  initialData: ApiAvailability;
  allowMutations?: boolean;
}

export default function AvailabilityClient({
  initialData,
  allowMutations = true,
}: AvailabilityClientProps) {
  const t = useTranslations("DashboardAvailability");
  const router = useRouter();
  const [schedule, setSchedule] = useState<Record<string, DaySchedule>>(() =>
    apiToUISchedule(initialData)
  );
  const [expandedDay, setExpandedDay] = useState<string | null>("Mon");
  const [isSaving, setIsSaving] = useState(false);

  const toggleDay = (day: string, enabled: boolean) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: { ...prev[day], enabled },
    }));
  };

  const updateDayTime = (
    day: string,
    field: "openTime" | "closeTime",
    value: string
  ) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: { ...prev[day], [field]: value },
    }));
  };

  const addBreak = (day: string) => {
    const newBreak: Break = {
      id: Date.now().toString(),
      name: t("break.defaultName"),
      startTime: "12:00",
      endTime: "12:30",
    };
    setSchedule((prev) => ({
      ...prev,
      [day]: { ...prev[day], breaks: [...prev[day].breaks, newBreak] },
    }));
  };

  const removeBreak = (day: string, breakId: string) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        breaks: prev[day].breaks.filter((b) => b.id !== breakId),
      },
    }));
  };

  const updateBreak = (
    day: string,
    breakId: string,
    field: keyof Break,
    value: string
  ) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        breaks: prev[day].breaks.map((b) =>
          b.id === breakId ? { ...b, [field]: value } : b
        ),
      },
    }));
  };

  const handleSave = async () => {
    if (!allowMutations) {
      toast.info("Demo mode: availability changes stay local to this demo.");
      return;
    }
    setIsSaving(true);
    try {
      const apiData = uiToApiSchedule(schedule);
      const result = await updateAvailability(apiData);

      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(t("toasts.saved"));
        router.refresh();
      }
    } catch {
      toast.error(t("toasts.saveFailed"));
    } finally {
      setIsSaving(false);
    }
  };

  // Calculate total working hours
  const calculateTotalHours = () => {
    let total = 0;
    Object.values(schedule).forEach((day) => {
      if (day.enabled) {
        const start =
          parseInt(day.openTime.split(":")[0]) +
          parseInt(day.openTime.split(":")[1]) / 60;
        const end =
          parseInt(day.closeTime.split(":")[0]) +
          parseInt(day.closeTime.split(":")[1]) / 60;
        let dayHours = end - start;

        // Subtract breaks
        day.breaks.forEach((brk) => {
          const brkStart =
            parseInt(brk.startTime.split(":")[0]) +
            parseInt(brk.startTime.split(":")[1]) / 60;
          const brkEnd =
            parseInt(brk.endTime.split(":")[0]) +
            parseInt(brk.endTime.split(":")[1]) / 60;
          dayHours -= brkEnd - brkStart;
        });

        total += dayHours;
      }
    });
    return total.toFixed(1);
  };

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      {/* Header */}
      <motion.div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        variants={fadeInUp}
      >
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            {t("heading")}
          </h1>
          <p className="text-muted-foreground">
            {t("description")}
          </p>
        </div>
        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
        >
          {isSaving ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Save className="w-4 h-4 mr-2" />
          )}
          {t("actions.saveChanges")}
        </Button>
      </motion.div>

      {/* Summary Stats */}
      <motion.div
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
        variants={fadeInUp}
      >
        <div className="p-4 bg-card rounded-xl border border-border">
          <p className="text-sm text-muted-foreground">{t("stats.workingDays")}</p>
          <p className="text-2xl font-semibold text-foreground">
            {Object.values(schedule).filter((d) => d.enabled).length}
          </p>
        </div>
        <div className="p-4 bg-card rounded-xl border border-border">
          <p className="text-sm text-muted-foreground">{t("stats.weeklyHours")}</p>
          <p className="text-2xl font-semibold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            {calculateTotalHours()}h
          </p>
        </div>
        <div className="p-4 bg-card rounded-xl border border-border">
          <p className="text-sm text-muted-foreground">{t("stats.totalBreaks")}</p>
          <p className="text-2xl font-semibold text-foreground">
            {Object.values(schedule).reduce(
              (acc, d) => acc + d.breaks.length,
              0
            )}
          </p>
        </div>
        <div className="p-4 bg-card rounded-xl border border-border">
          <p className="text-sm text-muted-foreground">{t("stats.status")}</p>
          <Badge className="mt-1 bg-primary/10 text-primary border-primary/20">
            {t("status.active")}
          </Badge>
        </div>
      </motion.div>

      {/* Info Banner */}
      <motion.div
        className="flex items-start gap-3 p-4 rounded-lg bg-gradient-to-r from-primary/5 to-accent/5 border border-primary/20"
        variants={fadeInUp}
      >
        <AlertCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-foreground">
            {t("banner.title")}
          </p>
          <p className="text-sm text-muted-foreground">
            {t("banner.description")}
          </p>
        </div>
      </motion.div>

      {/* Schedule */}
      <motion.div
        className="bg-card rounded-xl border border-border overflow-hidden"
        variants={fadeInUp}
      >
        <div className="px-6 py-4 border-b border-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
            <Calendar className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">
              {t("schedule.title")}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t("schedule.description")}
            </p>
          </div>
        </div>

        <div className="divide-y divide-border">
          {daysOfWeek.map((day) => (
            <div key={day} className="transition-colors">
              {/* Day Header */}
              <div
                className={`flex items-center gap-4 px-6 py-4 cursor-pointer hover:bg-secondary/30 transition-colors ${
                  expandedDay === day ? "bg-secondary/20" : ""
                }`}
                onClick={() => setExpandedDay(expandedDay === day ? null : day)}
              >
                <Switch
                  checked={schedule[day].enabled}
                  onCheckedChange={(checked) => {
                    toggleDay(day, checked);
                  }}
                  onClick={(e) => e.stopPropagation()}
                />
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-medium ${
                        schedule[day].enabled
                          ? "text-foreground"
                          : "text-muted-foreground"
                      }`}
                    >
                      {t(`days.${day}`)}
                    </span>
                    {schedule[day].enabled &&
                      schedule[day].breaks.length > 0 && (
                        <Badge
                          variant="outline"
                          className="text-xs bg-accent/10 text-accent border-accent/20"
                        >
                          <Coffee className="w-3 h-3 mr-1" />
                          {t("break.count", {
                            count: schedule[day].breaks.length,
                          })}
                        </Badge>
                      )}
                  </div>
                  {schedule[day].enabled ? (
                    <p className="text-sm text-muted-foreground">
                      {formatTimeTo12Hour(schedule[day].openTime)} -{" "}
                      {formatTimeTo12Hour(schedule[day].closeTime)}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">
                      {t("status.notWorking")}
                    </p>
                  )}
                </div>
              </div>

              {/* Expanded Content */}
              {expandedDay === day && schedule[day].enabled && (
                <motion.div
                  className="px-6 pb-6 space-y-4 bg-secondary/10"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  {/* Working Hours */}
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <div className="flex items-center gap-2">
                      <Label className="text-sm text-muted-foreground whitespace-nowrap">
                        {t("schedule.start")}
                      </Label>
                      <Select
                        value={schedule[day].openTime}
                        onValueChange={(value) =>
                          updateDayTime(day, "openTime", value)
                        }
                      >
                        <SelectTrigger className="w-28 bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {timeSlots.map((time) => (
                            <SelectItem key={time} value={time}>
                              {formatTimeTo12Hour(time)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <span className="text-muted-foreground">
                      {t("schedule.to")}
                    </span>
                    <div className="flex items-center gap-2">
                      <Label className="text-sm text-muted-foreground whitespace-nowrap">
                        {t("schedule.end")}
                      </Label>
                      <Select
                        value={schedule[day].closeTime}
                        onValueChange={(value) =>
                          updateDayTime(day, "closeTime", value)
                        }
                      >
                        <SelectTrigger className="w-28 bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {timeSlots.map((time) => (
                            <SelectItem key={time} value={time}>
                              {formatTimeTo12Hour(time)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Breaks Section */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-medium text-foreground flex items-center gap-2">
                        <Coffee className="w-4 h-4 text-accent" />
                        {t("break.title")}
                      </Label>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addBreak(day)}
                        className="h-8"
                      >
                        <Plus className="w-3.5 h-3.5 mr-1" />
                        {t("actions.addBreak")}
                      </Button>
                    </div>

                    {schedule[day].breaks.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic py-2">
                        {t("break.empty")}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {schedule[day].breaks.map((brk) => (
                          <div
                            key={brk.id}
                            className="flex items-center gap-3 p-3 rounded-lg bg-background border border-border"
                          >
                            <Coffee className="w-4 h-4 text-accent flex-shrink-0" />
                            <Input
                              value={brk.name}
                              onChange={(e) =>
                                updateBreak(day, brk.id, "name", e.target.value)
                              }
                              className="w-32 h-8 text-sm"
                              placeholder={t("break.namePlaceholder")}
                            />
                            <Select
                              value={brk.startTime}
                              onValueChange={(value) =>
                                updateBreak(day, brk.id, "startTime", value)
                              }
                            >
                              <SelectTrigger className="w-28 h-8 text-sm">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {timeSlots.map((time) => (
                                  <SelectItem key={time} value={time}>
                                    {formatTimeTo12Hour(time)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <span className="text-muted-foreground text-sm">
                              -
                            </span>
                            <Select
                              value={brk.endTime}
                              onValueChange={(value) =>
                                updateBreak(day, brk.id, "endTime", value)
                              }
                            >
                              <SelectTrigger className="w-28 h-8 text-sm">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {timeSlots.map((time) => (
                                  <SelectItem key={time} value={time}>
                                    {formatTimeTo12Hour(time)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              onClick={() => removeBreak(day, brk.id)}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          ))}
        </div>
      </motion.div>

      {/* Quick Actions */}
      <motion.div className="flex flex-wrap gap-3" variants={fadeInUp}>
        <Button
          variant="outline"
          onClick={() => {
            const updatedSchedule = { ...schedule };
            daysOfWeek.forEach((day) => {
              if (
                updatedSchedule[day].enabled &&
                updatedSchedule[day].breaks.length === 0
              ) {
                updatedSchedule[day].breaks.push({
                  id: Date.now().toString() + day,
                  name: t("break.lunch"),
                  startTime: "12:00",
                  endTime: "13:00",
                });
              }
            });
            setSchedule(updatedSchedule);
            toast.success(t("toasts.lunchAdded"));
          }}
        >
          <Coffee className="w-4 h-4 mr-2" />
          {t("actions.addLunchToAll")}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            const updatedSchedule = { ...schedule };
            daysOfWeek.forEach((day) => {
              updatedSchedule[day].breaks = [];
            });
            setSchedule(updatedSchedule);
            toast.success(t("toasts.breaksCleared"));
          }}
        >
          <X className="w-4 h-4 mr-2" />
          {t("actions.clearAllBreaks")}
        </Button>
      </motion.div>
    </motion.div>
  );
}
