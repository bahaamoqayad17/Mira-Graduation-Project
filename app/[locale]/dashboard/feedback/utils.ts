export const sentimentClasses = {
  great: "border-success/30 bg-success/10 text-success",
  okay: "border-warning/30 bg-warning/10 text-warning",
  confusing: "border-destructive/30 bg-destructive/10 text-destructive",
  definitely_use: "border-success/30 bg-success/10 text-success",
  like_needs_small_improvements: "border-primary/20 bg-primary/10 text-primary",
  interested_not_convinced: "border-warning/30 bg-warning/10 text-warning",
  unsure: "border-muted bg-muted text-muted-foreground",
  would_not_use: "border-destructive/30 bg-destructive/10 text-destructive",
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

export const getPersonName = (
  firstName?: string,
  lastName?: string,
  fallback = "Anonymous",
) => [firstName, lastName].filter(Boolean).join(" ") || fallback;

export const getRecordLabel = (value?: string | Record<string, unknown>) => {
  if (!value) return "-";
  if (typeof value === "string") return value;

  const name = typeof value.name === "string" ? value.name : "";
  const email = typeof value.email === "string" ? value.email : "";
  const phone =
    typeof value.mobile_number === "string" ? value.mobile_number : "";

  return [name, email || phone].filter(Boolean).join(" - ") || "-";
};
