/** Shared types for team dashboard (schedule tab, availability tab, client). */

export interface Break {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
}

export interface DaySchedule {
  enabled: boolean;
  openTime: string;
  closeTime: string;
  breaks: Break[];
}

export const DAYS_OF_WEEK = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;

export const defaultBusinessHours: Record<string, DaySchedule> = {
  Mon: { enabled: true, openTime: "09:00", closeTime: "18:00", breaks: [] },
  Tue: { enabled: true, openTime: "09:00", closeTime: "18:00", breaks: [] },
  Wed: { enabled: true, openTime: "09:00", closeTime: "18:00", breaks: [] },
  Thu: { enabled: true, openTime: "09:00", closeTime: "18:00", breaks: [] },
  Fri: { enabled: true, openTime: "09:00", closeTime: "18:00", breaks: [] },
  Sat: { enabled: true, openTime: "10:00", closeTime: "16:00", breaks: [] },
  Sun: { enabled: false, openTime: "10:00", closeTime: "14:00", breaks: [] },
};

/** Shape needed for calendar view and availability list. */
export interface TeamMemberSchedule {
  id: string;
  name: string;
  role: string;
  avatar?: string;
  workingDays: string[];
  workingHours: { start: string; end: string };
}
