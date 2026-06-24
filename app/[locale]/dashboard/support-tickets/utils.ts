import type {
  SupportTicketSeverity,
  SupportTicketStatus,
} from "@/types/support-ticket";

export const severityClasses: Record<SupportTicketSeverity, string> = {
  low: "border-border bg-muted text-muted-foreground",
  medium: "border-primary/20 bg-primary/10 text-primary",
  high: "border-warning/30 bg-warning/10 text-warning",
  critical: "border-destructive/30 bg-destructive/10 text-destructive",
};

export const statusClasses: Record<SupportTicketStatus, string> = {
  open: "border-primary/20 bg-primary/10 text-primary",
  reviewing: "border-warning/30 bg-warning/10 text-warning",
  resolved: "border-success/30 bg-success/10 text-success",
  closed: "border-border bg-muted text-muted-foreground",
};

export const formatRelativeDate = (value?: string, locale = "en") => {
  if (!value) return "-";

  try {
    const date = new Date(value);
    const diffInSeconds = Math.round((date.getTime() - Date.now()) / 1000);
    const units: [Intl.RelativeTimeFormatUnit, number][] = [
      ["year", 60 * 60 * 24 * 365],
      ["month", 60 * 60 * 24 * 30],
      ["week", 60 * 60 * 24 * 7],
      ["day", 60 * 60 * 24],
      ["hour", 60 * 60],
      ["minute", 60],
      ["second", 1],
    ];
    const [unit, seconds] =
      units.find(([, seconds]) => Math.abs(diffInSeconds) >= seconds) ??
      units[units.length - 1];

    return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
      Math.round(diffInSeconds / seconds),
      unit,
    );
  } catch {
    return "-";
  }
};

export const formatExactDate = (value?: string, locale = "en") => {
  if (!value) return "-";

  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return "-";
  }
};
