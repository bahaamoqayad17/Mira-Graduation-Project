"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  MessageSquare,
  Clock,
  DollarSign,
  TrendingUp,
  Sparkles,
  Activity,
  CreditCard,
} from "lucide-react";
import { ApiDashboardOverview } from "@/types/dashboard";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { ApiBusinessBillingSummary } from "@/types/business";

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
  billingSummary,
  routeBase = "/dashboard",
}: {
  data: ApiDashboardOverview;
  billingSummary: ApiBusinessBillingSummary | null;
  routeBase?: string;
}) {
  const t = useTranslations("DashboardOverview");
  const locale = useLocale();
  const currentPeriod = billingSummary?.currentPeriod;
  const plan = billingSummary?.plan;

  const billableBookingCount =
    currentPeriod?.completedBookings ??
    currentPeriod?.confirmedBookings ??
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
              {plan?.name || t("billing.notAvailable")}
            </p>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">
                  {t("billing.seats")}
                </span>
                <span className="font-medium text-foreground">
                  {currentPeriod?.billableProvidersCount ??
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
                  {billingSummary.billingStatus || t("billing.notAvailable")}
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
                currentPeriod?.estimatedTotalCents,
                locale,
                plan?.currency,
              )}
            </p>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">
                  {t("billing.providerCharge")}
                </span>
                <span className="font-medium text-foreground">
                  {formatCurrencyFromCents(
                    currentPeriod?.providerSeatAmountCents ??
                      plan?.providerSeatAmountCents,
                    locale,
                    plan?.currency,
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">
                  {t("billing.usageCharge")}
                </span>
                <span className="font-medium text-foreground">
                  {formatCurrencyFromCents(
                    currentPeriod?.usageAmountCents,
                    locale,
                    plan?.currency,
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
              href={`${routeBase}/payments`}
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
