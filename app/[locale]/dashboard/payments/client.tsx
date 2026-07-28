"use client";

import { useCallback, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle,
  Clock,
  ExternalLink,
  Info,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiPaymentsResponse } from "@/types/payment";
import { PaymentsCardsTab } from "./PaymentsCardsTab";
import { PaymentsCheckoutNotice } from "./PaymentsCheckoutNotice";
import { PaymentsPayoutsTab } from "./PaymentsPayoutsTab";
import { PaymentsStatsGrid } from "./PaymentsStatsGrid";
import { PaymentsTransactionsTab } from "./PaymentsTransactionsTab";
import type {
  ApiPayoutWithDates,
  BillingCheckoutState,
  CheckoutNotice,
  PaymentsCopy,
} from "./shared";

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

const formatDate = (dateStr: string, locale: string, t: PaymentsCopy) => {
  const date = new Date(dateStr);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const time = date.toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
  });

  if (dateOnly.getTime() === today.getTime()) {
    return t("date.today", { time });
  }

  if (dateOnly.getTime() === yesterday.getTime()) {
    return t("date.yesterday", { time });
  }

  const day = date.toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });

  return t("date.withTime", { date: day, time });
};

const formatPayoutDate = (dateStr: string, locale: string) =>
  new Date(dateStr).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export default function PaymentsClient({
  data,
  checkoutState,
  allowExternalActions = true,
}: {
  data: ApiPaymentsResponse;
  checkoutState: BillingCheckoutState;
  allowExternalActions?: boolean;
}) {
  const t = useTranslations("DashboardPayments");
  const locale = useLocale();
  const [activeTab, setActiveTab] = useState("transactions");
  const [filter, setFilter] = useState("all");
  const [dismissedCheckoutNotice, setDismissedCheckoutNotice] = useState(false);

  const formatCurrency = useCallback(
    (value: number) =>
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "USD",
      }).format(value),
    [locale],
  );

  const formatInvoiceCurrency = useCallback(
    (value: number, currency = "USD") =>
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currency.toUpperCase(),
        minimumFractionDigits: value % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
      }).format(value),
    [locale],
  );

  const formatShortDate = useCallback(
    (value: string | null | undefined) => {
      if (!value) return null;
      return new Date(value).toLocaleDateString(locale, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    },
    [locale],
  );

  const checkoutNotice = useMemo<CheckoutNotice | null>(() => {
    if (dismissedCheckoutNotice || !checkoutState.payment) return null;

    const invoice = checkoutState.invoiceDetail;
    const invoiceTotal = invoice?.totals?.totalUsd;
    const invoiceCurrency = invoice?.currency || "USD";
    const periodText =
      invoice?.periodStart && invoice?.periodEnd
        ? `${formatShortDate(invoice.periodStart)} - ${formatShortDate(invoice.periodEnd)}`
        : null;
    const totalText =
      typeof invoiceTotal === "number"
        ? formatInvoiceCurrency(invoiceTotal, invoiceCurrency)
        : null;

    if (checkoutState.payment === "success") {
      if (invoice?.status === "paid") {
        return {
          tone: "success",
          icon: CheckCircle,
          title: "Payment confirmed",
          description: totalText && periodText
            ? `Stripe checkout completed and ${totalText} has been recorded for ${periodText}.`
            : "Stripe checkout completed and the invoice is now marked as paid.",
        };
      }

      if (invoice?.status === "payment_pending") {
        return {
          tone: "pending",
          icon: RefreshCw,
          title: "Confirming payment",
          description:
            "Stripe redirected successfully. We are still waiting for the final payment confirmation from the backend.",
        };
      }

      return {
        tone: "success",
        icon: CheckCircle,
        title: "Stripe checkout completed",
        description:
          "The checkout returned successfully. Refresh again in a moment if the updated invoice state has not appeared yet.",
      };
    }

    if (checkoutState.payment === "cancelled") {
      return {
        tone: "cancelled",
        icon: Info,
        title: "Checkout cancelled",
        description:
          "The invoice is still unpaid. You can retry the payment whenever you're ready.",
      };
    }

    return null;
  }, [
    checkoutState.invoiceDetail,
    checkoutState.payment,
    dismissedCheckoutNotice,
    formatInvoiceCurrency,
    formatShortDate,
  ]);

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
      return paymentDate >= today && p.status === "completed" && p.type === "payment";
    });
    const todayRevenue = todayPayments.reduce((sum, p) => sum + p.amount, 0);

    const weekPayments = data.payments.filter((p) => {
      const paymentDate = new Date(p.date);
      return paymentDate >= weekAgo && p.status === "completed" && p.type === "payment";
    });
    const weekRevenue = weekPayments.reduce((sum, p) => sum + p.amount, 0);

    const monthPayments = data.payments.filter((p) => {
      const paymentDate = new Date(p.date);
      return paymentDate >= monthAgo && p.status === "completed" && p.type === "payment";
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

    return filtered.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  }, [data, filter]);

  const savedCards = useMemo(() => {
    const cardsMap = new Map();

    data?.payments?.forEach((payment) => {
      if (payment.method && payment.customer) {
        const key = `${payment.customer._id}-${payment.method}`;
        if (!cardsMap.has(key)) {
          const last4Match = payment.method.match(/(\d{4})/);
          const last4 = last4Match ? last4Match[1] : payment.method.slice(-4);
          cardsMap.set(key, {
            customer: payment.customer.name,
            last4,
            brand: t("cardFallback"),
            expiry: t("notAvailable"),
          });
        }
      }
    });

    return Array.from(cardsMap.values());
  }, [data, t]);

  const nextPayout = useMemo(() => {
    if (!data?.payouts || data.payouts.length === 0) return null;
    const scheduledPayout = data.payouts.find(
      (p) => p.status === "scheduled" || p.status === "pending",
    );
    if (!scheduledPayout) return null;

    const payoutDate =
      (scheduledPayout as ApiPayoutWithDates).date ||
      (scheduledPayout as ApiPayoutWithDates).createdAt;

    return {
      amount: scheduledPayout.amount,
      date: payoutDate ? formatPayoutDate(payoutDate, locale) : null,
    };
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
        return <CheckCircle className="h-4 w-4 text-success" />;
      case "pending":
        return <Clock className="h-4 w-4 text-warning" />;
      case "failed":
        return <XCircle className="h-4 w-4 text-destructive" />;
      default:
        return null;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "payment":
        return <ArrowDownLeft className="h-4 w-4 text-success" />;
      case "refund":
        return <ArrowUpRight className="h-4 w-4 text-warning" />;
      case "deposit":
        return <ArrowDownLeft className="h-4 w-4 text-primary" />;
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
      <motion.div
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
        variants={fadeInUp}
      >
        <div>
          <h1 className="text-2xl font-medium text-foreground">{t("heading")}</h1>
          <p className="mt-1 text-muted-foreground">{t("description")}</p>
        </div>
        <Button
          variant="outline"
          className="gap-2 transition-colors hover:border-primary/50"
          disabled={!allowExternalActions}
        >
          <ExternalLink size={16} />
          {t("actions.openStripe")}
        </Button>
      </motion.div>

      {checkoutNotice ? (
        <motion.div variants={fadeInUp}>
          <PaymentsCheckoutNotice
            checkoutNotice={checkoutNotice}
            checkoutState={checkoutState}
            onDismiss={() => setDismissedCheckoutNotice(true)}
          />
        </motion.div>
      ) : null}

      <motion.div
        className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/30"
        variants={fadeInUp}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-[#635BFF]/20 to-[#635BFF]/5">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="#635BFF">
                <path d="M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.591-7.305z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-foreground">{t("stripe.connected")}</h3>
                <span className="h-2 w-2 animate-pulse rounded-full bg-success" />
              </div>
              <p className="text-sm text-muted-foreground">{t("stripe.deposited")}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">{t("stripe.nextPayout")}</p>
            <p className="bg-gradient-to-r from-primary to-accent bg-clip-text font-medium text-transparent">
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

      <PaymentsStatsGrid
        fadeInUp={fadeInUp}
        paymentStats={paymentStats}
        staggerContainer={staggerContainer}
      />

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
              className={`border-b-2 pb-3 text-sm font-medium transition-colors ${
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

      {activeTab === "transactions" ? (
        <PaymentsTransactionsTab
          filter={filter}
          filteredTransactions={filteredTransactions}
          formatCurrency={formatCurrency}
          formatDate={formatDate}
          getFilterLabel={getFilterLabel}
          getStatusIcon={getStatusIcon}
          getStatusLabel={getStatusLabel}
          getTypeIcon={getTypeIcon}
          locale={locale}
          setFilter={setFilter}
          t={t}
        />
      ) : null}

      {activeTab === "payouts" ? (
        <PaymentsPayoutsTab
          dataPayouts={(data?.payouts as ApiPayoutWithDates[] | undefined) ?? []}
          formatCurrency={formatCurrency}
          formatPayoutDate={formatPayoutDate}
          getStatusLabel={getStatusLabel}
          locale={locale}
          t={t}
        />
      ) : null}

      {activeTab === "cards" ? <PaymentsCardsTab savedCards={savedCards} t={t} /> : null}
    </motion.div>
  );
}
