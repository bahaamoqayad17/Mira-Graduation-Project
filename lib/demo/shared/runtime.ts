export const DEMO_NOW = "2026-07-22T14:00:00.000Z";
export const DEMO_TODAY = "2026-07-22";
export const DEMO_YESTERDAY = "2026-07-21";

export const formatDemoDate = (value: string) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

export const formatDemoCurrency = (amount: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);

export const formatDemoTime = (value: string) =>
  new Date(value).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
