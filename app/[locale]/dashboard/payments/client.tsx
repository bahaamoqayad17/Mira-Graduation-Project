"use client";

import { useState, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import {
  CreditCard,
  TrendingUp,
  ExternalLink,
  CheckCircle,
  XCircle,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiPaymentsResponse, ApiPayout } from "@/types/payment";

type ApiPayoutWithDates = ApiPayout & {
  date?: string;
  createdAt?: string;
};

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

const formatDate = (dateStr: string, locale: string, t: ReturnType<typeof useTranslations>) => {
  const date = new Date(dateStr);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const dateOnly = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  const time = date.toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
  });

  if (dateOnly.getTime() === today.getTime()) {
    return t("date.today", { time });
  } else if (dateOnly.getTime() === yesterday.getTime()) {
    return t("date.yesterday", { time });
  } else {
    const day = date.toLocaleDateString(locale, {
        month: "short",
        day: "numeric",
        year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
      });
    return t("date.withTime", { date: day, time });
  }
};

const formatPayoutDate = (dateStr: string, locale: string) => {
  return new Date(dateStr).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export default function PaymentsClient({
  data,
}: {
  data: ApiPaymentsResponse;
}) {
  const t = useTranslations("DashboardPayments");
  const locale = useLocale();
  const [activeTab, setActiveTab] = useState("transactions");
  const [filter, setFilter] = useState("all");

  const formatCurrency = useCallback((value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
    }).format(value), [locale]);

  // Calculate stats from API data
  const paymentStats = useMemo(() => {
    if (!data?.payments) return [];

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const monthAgo = new Date(today);
    monthAgo.setMonth(monthAgo.getMonth() - 1);

    const todayPayments = data.payments.filter((p) => {
      const paymentDate = new Date(p.date);
      return (
        paymentDate >= today && p.status === "completed" && p.type === "payment"
      );
    });
    const todayRevenue = todayPayments.reduce((sum, p) => sum + p.amount, 0);

    const weekPayments = data.payments.filter((p) => {
      const paymentDate = new Date(p.date);
      return (
        paymentDate >= weekAgo &&
        p.status === "completed" &&
        p.type === "payment"
      );
    });
    const weekRevenue = weekPayments.reduce((sum, p) => sum + p.amount, 0);

    const monthPayments = data.payments.filter((p) => {
      const paymentDate = new Date(p.date);
      return (
        paymentDate >= monthAgo &&
        p.status === "completed" &&
        p.type === "payment"
      );
    });
    const monthRevenue = monthPayments.reduce((sum, p) => sum + p.amount, 0);

    const pendingPayments = data.payments.filter((p) => p.status === "pending");
    const pendingAmount = pendingPayments.reduce((sum, p) => sum + p.amount, 0);

    return [
      {
        name: t("stats.todaysRevenue"),
        value: formatCurrency(todayRevenue),
        change: "",
        trend: "up" as const,
      },
      {
        name: t("stats.thisWeek"),
        value: formatCurrency(weekRevenue),
        change: "",
        trend: "up" as const,
      },
      {
        name: t("stats.thisMonth"),
        value: formatCurrency(monthRevenue),
        change: "",
        trend: "up" as const,
      },
      {
        name: t("stats.pending"),
        value: formatCurrency(pendingAmount),
        change: t("stats.pendingPayments", { count: pendingPayments.length }),
        trend: "neutral" as const,
      },
    ];
  }, [data, formatCurrency, t]);

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    if (!data?.payments) return [];

    let filtered = data.payments;

    if (filter === "payments") {
      filtered = filtered.filter((p) => p.type === "payment");
    } else if (filter === "refunds") {
      filtered = filtered.filter((p) => p.type === "refund");
    } else if (filter === "failed") {
      filtered = filtered.filter((p) => p.status === "failed");
    }

    // Sort by date (newest first)
    return filtered.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  }, [data, filter]);

  // Get saved cards from customers (if available in data)
  const savedCards = useMemo(() => {
    // This would ideally come from a separate API call or be included in the payments response
    // For now, we'll extract from payment methods if available
    const cardsMap = new Map();
    data?.payments?.forEach((payment) => {
      if (payment.method && payment.customer) {
        const key = `${payment.customer._id}-${payment.method}`;
        if (!cardsMap.has(key)) {
          // Extract last4 from method if it's in format "•••• 1234"
          const last4Match = payment.method.match(/(\d{4})/);
          const last4 = last4Match ? last4Match[1] : payment.method.slice(-4);
          cardsMap.set(key, {
            customer: payment.customer.name,
            last4: last4,
            brand: t("cardFallback"), // Default, would need to get from API
            expiry: t("notAvailable"),
          });
        }
      }
    });
    return Array.from(cardsMap.values());
  }, [data, t]);

  // Get next scheduled payout
  const nextPayout = useMemo(() => {
    if (!data?.payouts || data.payouts.length === 0) return null;
    const scheduledPayout = data.payouts.find(
      (p) => p.status === "scheduled" || p.status === "pending",
    );
    if (scheduledPayout) {
      const payoutDate =
        (scheduledPayout as ApiPayoutWithDates).date ||
        (scheduledPayout as ApiPayoutWithDates).createdAt;
      return {
        amount: scheduledPayout.amount,
        date: payoutDate ? formatPayoutDate(payoutDate, locale) : null,
      };
    }
    return null;
  }, [data, locale]);

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "completed":
      case "pending":
      case "failed":
      case "paid":
      case "in_transit":
        return t(`status.${status}`);
      default:
        return status.replace("_", " ");
    }
  };

  const getFilterLabel = (value: string) => {
    switch (value) {
      case "all":
      case "payments":
      case "refunds":
      case "failed":
        return t(`filters.${value}`);
      default:
        return value;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-4 h-4 text-success" />;
      case "pending":
        return <Clock className="w-4 h-4 text-warning" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-destructive" />;
      default:
        return null;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "payment":
        return <ArrowDownLeft className="w-4 h-4 text-success" />;
      case "refund":
        return <ArrowUpRight className="w-4 h-4 text-warning" />;
      case "deposit":
        return <ArrowDownLeft className="w-4 h-4 text-primary" />;
      default:
        return null;
    }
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
          <h1 className="text-2xl font-medium text-foreground">{t("heading")}</h1>
          <p className="text-muted-foreground mt-1">
            {t("description")}
          </p>
        </div>
        <Button
          variant="outline"
          className="gap-2 hover:border-primary/50 transition-colors"
        >
          <ExternalLink size={16} />
          {t("actions.openStripe")}
        </Button>
      </motion.div>

      {/* Stripe Status */}
      <motion.div
        className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-colors"
        variants={fadeInUp}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#635BFF]/20 to-[#635BFF]/5 flex items-center justify-center">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="#635BFF">
                <path d="M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.591-7.305z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-foreground">
                  {t("stripe.connected")}
                </h3>
                <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              </div>
              <p className="text-sm text-muted-foreground">
                {t("stripe.deposited")}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">{t("stripe.nextPayout")}</p>
            <p className="font-medium bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              {nextPayout
                ? nextPayout.date
                  ? t("stripe.nextPayoutValue", {
                      amount: formatCurrency(nextPayout.amount),
                      date: nextPayout.date,
                    })
                  : formatCurrency(nextPayout.amount)
                : t("notAvailable")}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div
        className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4"
        variants={staggerContainer}
      >
        {paymentStats.map((stat) => (
          <motion.div
            key={stat.name}
            className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-all hover:shadow-lg hover:shadow-primary/5"
            variants={fadeInUp}
            whileHover={{ y: -2 }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-muted-foreground">{stat.name}</span>
              {stat.trend === "up" && (
                <span className="flex items-center gap-1 text-xs text-success">
                  <TrendingUp size={12} />
                  {stat.change}
                </span>
              )}
              {stat.trend === "neutral" && (
                <span className="text-xs text-muted-foreground">
                  {stat.change}
                </span>
              )}
            </div>
            <div className="text-2xl font-medium bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              {stat.value}
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Tabs */}
      <motion.div className="border-b border-border" variants={fadeInUp}>
        <nav className="flex gap-6">
          {[
            { id: "transactions", label: t("tabs.transactions") },
            { id: "payouts", label: t("tabs.payouts") },
            { id: "cards", label: t("tabs.cards") },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </motion.div>

      {/* Transactions */}
      {activeTab === "transactions" && (
        <motion.div
          className="bg-card rounded-xl border border-border overflow-hidden"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-medium text-foreground">{t("transactions.title")}</h2>
            <div className="flex gap-2">
              {["all", "payments", "refunds", "failed"].map((filterOption) => (
                <button
                  key={filterOption}
                  onClick={() => setFilter(filterOption)}
                  className={`px-3 py-1.5 text-xs rounded-md capitalize transition-colors ${
                    filter === filterOption
                      ? "text-foreground bg-secondary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  {getFilterLabel(filterOption)}
                </button>
              ))}
            </div>
          </div>
          <div className="divide-y divide-border">
            {filteredTransactions.length > 0 ? (
              filteredTransactions.map((tx, index) => {
                const serviceName =
                  typeof tx.booking?.service === "string"
                    ? tx.booking.service
                    : tx.booking?.service?.name || t("fallback.service");
                const customerName =
                  tx.customer?.name || tx.booking?.customer?.name || t("fallback.customer");
                const displayAmount =
                  tx.type === "refund" ? -tx.amount : tx.amount;

                return (
                  <motion.div
                    key={tx._id}
                    className="px-5 py-4 flex items-center gap-4 hover:bg-secondary/30 transition-colors"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    {/* Type icon */}
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-secondary to-secondary/50 flex items-center justify-center">
                      {getTypeIcon(tx.type)}
                    </div>

                    {/* Customer & service */}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground">
                        {customerName}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {serviceName}
                      </p>
                    </div>

                    {/* Payment method */}
                    <div className="text-sm text-muted-foreground">
                      {tx.method || t("notAvailable")}
                    </div>

                    {/* Amount */}
                    <div
                      className={`text-right w-20 font-medium ${
                        displayAmount < 0 ? "text-warning" : "text-foreground"
                      }`}
                    >
                      {formatCurrency(displayAmount)}
                    </div>

                    {/* Status */}
                    <div className="flex items-center gap-2 w-28">
                      {getStatusIcon(tx.status)}
                      <span
                        className={`text-sm capitalize ${
                          tx.status === "completed"
                            ? "text-success"
                            : tx.status === "pending"
                              ? "text-warning"
                              : "text-destructive"
                        }`}
                      >
                        {getStatusLabel(tx.status)}
                      </span>
                    </div>

                    {/* Date */}
                    <div className="text-sm text-muted-foreground w-36 text-right">
                      {formatDate(tx.date, locale, t)}
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <div className="px-5 py-12 text-center">
                <p className="text-muted-foreground">{t("transactions.empty")}</p>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Payouts */}
      {activeTab === "payouts" && (
        <motion.div
          className="space-y-4"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="bg-card rounded-xl border border-border p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-medium text-foreground">{t("payouts.scheduleTitle")}</h3>
                <p className="text-sm text-muted-foreground">
                  {t("payouts.scheduleDescription")}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="hover:border-primary/50"
              >
                <RefreshCw size={14} className="mr-2" />
                {t("actions.refresh")}
              </Button>
            </div>

            <div className="space-y-4">
              {data?.payouts && data.payouts.length > 0 ? (
                data.payouts
                  .sort((a, b) => {
                    const dateA =
                      (a as ApiPayoutWithDates).date ||
                      (a as ApiPayoutWithDates).createdAt ||
                      a._id;
                    const dateB =
                      (b as ApiPayoutWithDates).date ||
                      (b as ApiPayoutWithDates).createdAt ||
                      b._id;
                    return (
                      new Date(dateB).getTime() - new Date(dateA).getTime()
                    );
                  })
                  .map((payout, index) => {
                    const payoutDate =
                      (payout as ApiPayoutWithDates).date ||
                      (payout as ApiPayoutWithDates).createdAt;
                    return (
                      <motion.div
                        key={payout._id}
                        className="flex items-center justify-between p-4 rounded-lg bg-secondary/30 border border-border hover:border-primary/30 transition-colors"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <div>
                          <p className="font-medium text-foreground">
                            {formatCurrency(payout.amount)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {payoutDate ? formatPayoutDate(payoutDate, locale) : t("notAvailable")}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${
                            payout.status === "paid"
                              ? "bg-success/10 text-success"
                              : payout.status === "in_transit" ||
                                  payout.status === "in_transit"
                                ? "bg-primary/10 text-primary"
                                : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {getStatusLabel(payout.status)}
                        </span>
                      </motion.div>
                    );
                  })
              ) : (
                <div className="px-5 py-12 text-center">
                  <p className="text-muted-foreground">{t("payouts.empty")}</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-card rounded-xl border border-border p-6">
            <h3 className="font-medium text-foreground mb-4">{t("bank.title")}</h3>
            <div className="flex items-center gap-4 p-4 rounded-lg bg-gradient-to-br from-secondary/50 to-secondary/20 border border-border">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/20 to-accent/10 flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-foreground">
                  {t("bank.defaultName")}
                </p>
                <p className="text-sm text-muted-foreground">
                  •••• •••• •••• 4567
                </p>
              </div>
              <Button variant="ghost" size="sm">
                {t("actions.update")}
              </Button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Saved Cards */}
      {activeTab === "cards" && (
        <motion.div
          className="bg-card rounded-xl border border-border overflow-hidden"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="px-5 py-4 border-b border-border">
            <h2 className="font-medium text-foreground">
              {t("cards.title")}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {t("cards.description")}
            </p>
          </div>
          <div className="divide-y divide-border">
            {savedCards.map((card, index) => (
              <motion.div
                key={index}
                className="px-5 py-4 flex items-center gap-4 hover:bg-secondary/30 transition-colors"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/20 to-accent/10 flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">{card.customer}</p>
                  <p className="text-sm text-muted-foreground">
                    {card.brand} •••• {card.last4}
                  </p>
                </div>
                <div className="text-sm text-muted-foreground">
                  {t("cards.expires", { expiry: card.expiry })}
                </div>
              </motion.div>
            ))}
          </div>
          <div className="px-5 py-4 bg-gradient-to-r from-success/5 to-transparent border-t border-border">
            <p className="text-xs text-muted-foreground flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-success" />
              {t("cards.tokenized")}
            </p>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
