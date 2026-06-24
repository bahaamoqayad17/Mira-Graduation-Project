"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  MessageSquare,
  Clock,
  DollarSign,
  TrendingUp,
  Sparkles,
  Activity,
  AlertCircle,
  CreditCard,
} from "lucide-react";
import { ApiDashboardOverview } from "@/types/dashboard";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type {
  ApiBusinessBillingSummary,
  ApiBusinessSetupStatus,
} from "@/types/business";

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const formatCurrency = (amount: number, locale: string) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);

const formatCurrencyFromCents = (
  amountCents: number | undefined,
  locale: string,
  currency = "USD",
) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format((amountCents || 0) / 100);

const formatDelta = (delta: number | undefined, noComparisonLabel: string) => {
  if (delta == null || Number.isNaN(delta)) return noComparisonLabel;
  const percent = Math.abs(delta * 100).toFixed(0);
  if (delta > 0) return `+${percent}%`;
  if (delta < 0) return `-${percent}%`;
  return "0%";
};

const formatRelativeTime = (
  isoDate: string,
  t: ReturnType<typeof useTranslations>,
) => {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMins = Math.max(1, Math.floor(diffMs / 60000));
  if (diffMins < 60) return t("time.minutesAgo", { count: diffMins });
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return t("time.hoursAgo", { count: diffHours });
  const diffDays = Math.floor(diffHours / 24);
  return t("time.daysAgo", { count: diffDays });
};

const formatTime = (isoDate: string, locale: string) =>
  new Date(isoDate).toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
  });

const getInitials = (name?: string) => {
  if (!name) return "NA";
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
};

const getStatusDotClass = (status?: string) => {
  switch (status) {
    case "success":
      return "bg-primary";
    case "pending":
      return "bg-warning";
    case "failed":
      return "bg-destructive";
    default:
      return "bg-accent";
  }
};

export default function Overview({
  data,
  setupStatus,
  billingSummary,
}: {
  data: ApiDashboardOverview;
  setupStatus: ApiBusinessSetupStatus | null;
  billingSummary: ApiBusinessBillingSummary | null;
}) {
  const t = useTranslations("DashboardOverview");
  const locale = useLocale();

  const billableBookingCount =
    billingSummary?.currentPeriod.completedBookings ??
    billingSummary?.currentPeriod.confirmedBookings ??
    0;

  const stats = [
    {
      name: t("stats.todaysBookings"),
      value: data.stats.todaysBookingsCount.toLocaleString(locale),
      change: t("stats.fromYesterday", {
        value: formatDelta(
          data.stats.todaysBookingsDeltaVsYesterday,
          t("stats.noComparison"),
        ),
      }),
      icon: Calendar,
      trend:
        (data.stats.todaysBookingsDeltaVsYesterday || 0) > 0 ? "up" : "neutral",
    },
    {
      name: t("stats.activeConversations"),
      value: data.stats.activeConversationsCount.toLocaleString(locale),
      change: t("stats.activeRightNow", {
        count: data.stats.activeConversationsCount,
      }),
      icon: MessageSquare,
      trend: "neutral",
    },
    {
      name: t("stats.pendingConfirmations"),
      value: data.stats.pendingConfirmationsCount.toLocaleString(locale),
      change: t("stats.awaitingConfirmation"),
      icon: Clock,
      trend: "neutral",
    },
    {
      name: t("stats.todaysRevenue"),
      value: formatCurrency(data.stats.todaysRevenue, locale),
      change: t("stats.fromLastWeek", {
        value: formatDelta(
          data.stats.todaysRevenueDeltaVsLastWeek,
          t("stats.noComparison"),
        ),
      }),
      icon: DollarSign,
      trend:
        (data.stats.todaysRevenueDeltaVsLastWeek || 0) > 0 ? "up" : "neutral",
    },
  ];

  return (
    <motion.div
      className="space-y-8"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      <motion.div variants={fadeInUp} transition={{ duration: 0.4 }}>
        <h1 className="text-2xl font-medium text-foreground">
          {t("heading")}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {t("description")}
        </p>
      </motion.div>

      {setupStatus && !setupStatus.liveBookingReady ? (
        <motion.div
          variants={fadeInUp}
          transition={{ duration: 0.4, delay: 0.05 }}
          className="rounded-xl border border-warning/25 bg-warning/10 p-5"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-2 flex items-center gap-2 text-foreground">
                <AlertCircle className="h-4 w-4 text-warning" />
                <p className="font-medium">{t("setup.title")}</p>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t("setup.description")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {!setupStatus.tasks.services ? (
                <Link
                  href="/dashboard/services"
                  className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/30"
                >
                  {t("setup.actions.services")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : null}
              {!setupStatus.tasks.providers ? (
                <Link
                  href="/dashboard/team"
                  className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/30"
                >
                  {t("setup.actions.providers")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : null}
              {!setupStatus.tasks.calendar ? (
                <Link
                  href="/dashboard/settings"
                  className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/30"
                >
                  {t("setup.actions.settings")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : null}
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {(
              [
                "billing",
                "availability",
                "services",
                "providers",
                "calendar",
                "phoneNumber",
              ] as const
            ).map((taskKey) => {
              const complete = setupStatus.tasks[taskKey];

              return (
                <div
                  key={taskKey}
                  className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/70 px-4 py-3"
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full ${
                      complete
                        ? "bg-primary/10 text-primary"
                        : "bg-warning/15 text-warning"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {t(`setup.tasks.${taskKey}.label`)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {complete
                        ? t("setup.status.complete")
                        : t(`setup.tasks.${taskKey}.pending`)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      ) : null}

      {billingSummary ? (
        <motion.div
          className="grid gap-4 lg:grid-cols-3"
          variants={fadeInUp}
          transition={{ duration: 0.4, delay: 0.08 }}
        >
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="mb-3 flex items-center gap-2 text-foreground">
              <CreditCard className="h-4 w-4 text-primary" />
              <h2 className="font-medium">{t("billing.title")}</h2>
            </div>
            <p className="text-sm text-muted-foreground">
              {billingSummary.plan.name}
            </p>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">
                  {t("billing.seats")}
                </span>
                <span className="font-medium text-foreground">
                  {billingSummary.currentPeriod.billableProvidersCount ??
                    t("billing.notAvailable")}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">
                  {t("billing.usage")}
                </span>
                <span className="font-medium text-foreground">
                  {billableBookingCount.toLocaleString(locale)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">
                  {t("billing.status")}
                </span>
                <span className="font-medium capitalize text-foreground">
                  {billingSummary.billingStatus}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">
              {t("billing.estimatedInvoice")}
            </p>
            <p className="mt-2 text-3xl font-medium text-foreground">
              {formatCurrencyFromCents(
                billingSummary.currentPeriod.estimatedTotalCents,
                locale,
                billingSummary.plan.currency,
              )}
            </p>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">
                  {t("billing.providerCharge")}
                </span>
                <span className="font-medium text-foreground">
                  {formatCurrencyFromCents(
                    billingSummary.currentPeriod.providerSeatAmountCents ??
                      billingSummary.plan.providerSeatAmountCents,
                    locale,
                    billingSummary.plan.currency,
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">
                  {t("billing.usageCharge")}
                </span>
                <span className="font-medium text-foreground">
                  {formatCurrencyFromCents(
                    billingSummary.currentPeriod.usageAmountCents,
                    locale,
                    billingSummary.plan.currency,
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">
              {t("billing.paymentMethod")}
            </p>
            <p className="mt-2 text-lg font-medium text-foreground">
              {billingSummary.paymentMethod?.brand && billingSummary.paymentMethod?.last4
                ? `${billingSummary.paymentMethod.brand.toUpperCase()} •••• ${billingSummary.paymentMethod.last4}`
                : t("billing.noPaymentMethod")}
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              {billingSummary.nextBillingAt
                ? t("billing.nextBilling", {
                    date: new Date(
                      billingSummary.nextBillingAt,
                    ).toLocaleDateString(locale),
                  })
                : t("billing.nextBillingUnavailable")}
            </p>
            <Link
              href="/dashboard/payments"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary"
            >
              {t("billing.openPayments")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>
      ) : null}

      <motion.div
        className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4"
        variants={fadeInUp}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        {stats.map((stat) => (
          <motion.div
            key={stat.name}
            className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-colors group"
            whileHover={{ y: -2 }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center group-hover:from-primary/20 group-hover:to-accent/20 transition-colors">
                <stat.icon className="w-5 h-5 text-primary" strokeWidth={1.5} />
              </div>
              {stat.trend === "up" && (
                <div className="flex items-center gap-1 text-primary text-xs">
                  <TrendingUp size={14} />
                </div>
              )}
            </div>
            <div className="text-2xl font-medium text-foreground mb-1">
              {stat.value}
            </div>
            <div className="text-xs text-muted-foreground">{stat.change}</div>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div
          className="bg-card rounded-xl border border-border overflow-hidden"
          variants={fadeInUp}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-medium text-foreground flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-gradient-to-r from-primary to-accent" />
              {t("recent.title")}
            </h2>
          </div>

          {data.recentActivity.length === 0 ? (
            <div className="px-8 py-12 text-center">
              <div className="w-14 h-14 mx-auto mb-4 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
                <Activity className="w-6 h-6 text-primary" />
              </div>
              <p className="text-sm font-medium text-foreground mb-1">
                {t("recent.emptyTitle")}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("recent.emptyDescription")}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {data.recentActivity.map((activity, index) => (
                <motion.div
                  key={activity.id}
                  className="px-5 py-4 flex items-center gap-4 hover:bg-secondary/30 transition-colors"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.3 + index * 0.05 }}
                >
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center text-sm text-foreground flex-shrink-0">
                    {getInitials(activity.customer?.name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground truncate">
                      {activity.customer?.name || t("recent.fallbackActivity")}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {t.has(`recent.types.${activity.type}`) 
                        ? t(`recent.types.${activity.type}`) 
                        : (activity.label || t("recent.fallbackActivity"))}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div
                      className={`w-2 h-2 rounded-full mb-1 ml-auto ${getStatusDotClass(
                        activity.status,
                      )}`}
                    />
                    <p className="text-xs text-muted-foreground">
                      {formatRelativeTime(activity.occurredAt, t)}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div
          className="bg-card rounded-xl border border-border overflow-hidden"
          variants={fadeInUp}
          transition={{ duration: 0.4, delay: 0.3 }}
        >
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-medium text-foreground flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-gradient-to-r from-primary to-accent" />
              {t("upcoming.title")}
            </h2>
          </div>

          {data.upcomingToday.length === 0 ? (
            <div className="px-8 py-12 text-center">
              <div className="w-14 h-14 mx-auto mb-4 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
                <Calendar className="w-6 h-6 text-primary" />
              </div>
              <p className="text-sm font-medium text-foreground mb-1">
                {t("upcoming.emptyTitle")}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("upcoming.emptyDescription")}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {data.upcomingToday.map((booking, index) => (
                <motion.div
                  key={booking.bookingId}
                  className="px-5 py-4 flex items-center gap-4 hover:bg-secondary/30 transition-colors"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.4 + index * 0.05 }}
                >
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center text-sm text-foreground flex-shrink-0">
                    {getInitials(booking.customerName)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground truncate">
                      {booking.customerName}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {booking.serviceName}
                      {booking.providerName ? ` • ${booking.providerName}` : ""}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-medium text-foreground">
                      {formatTime(booking.startAt, locale)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t("upcoming.duration", { count: booking.durationMins })}
                      {typeof booking.amount === "number"
                        ? ` • ${formatCurrency(booking.amount, locale)}`
                        : ""}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      <motion.div
        className="bg-gradient-to-r from-card via-card to-card rounded-xl border border-border p-5 relative overflow-hidden"
        variants={fadeInUp}
        transition={{ duration: 0.4, delay: 0.4 }}
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/5 to-transparent rounded-full pointer-events-none" />

        <div className="flex items-center gap-3 mb-4 relative">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <h2 className="font-medium text-foreground">{t("week.title")}</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 relative">
          {[
            {
              value: data.weekSummary.appointmentsThisWeek.toLocaleString(locale),
              label: t("week.bookings"),
            },
            {
              value: data.weekSummary.messagesHandledThisWeek.toLocaleString(locale),
              label: t("week.messagesHandled"),
            },
            {
              value: `${(data.weekSummary.aiResolutionRateThisWeek * 100).toFixed(0)}%`,
              label: t("week.aiResolutionRate"),
            },
            {
              value: formatCurrency(data.weekSummary.revenueThisWeek, locale),
              label: t("week.revenue"),
            },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.5 + index * 0.1 }}
            >
              <p className="text-2xl font-medium bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
                {stat.value}
              </p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
