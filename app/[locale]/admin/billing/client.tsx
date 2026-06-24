"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { AdminBillingPageData } from "@/types/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useTranslations } from "next-intl";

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

interface AdminBillingClientProps {
  data: AdminBillingPageData;
}

const statusClasses: Record<string, string> = {
  active: "bg-success/10 text-success",
  success: "bg-success/10 text-success",
  paid: "bg-success/10 text-success",
  pending: "bg-warning/10 text-warning",
  past_due: "bg-destructive/10 text-destructive",
  failed: "bg-destructive/10 text-destructive",
  paused: "bg-muted text-muted-foreground",
  trialing: "bg-primary/10 text-primary",
  open: "bg-primary/10 text-primary",
  draft: "bg-muted text-muted-foreground",
};

export default function AdminBillingClient({ data }: AdminBillingClientProps) {
  const t = useTranslations("AdminBilling");
  const [query, setQuery] = useState("");

  const filteredSubscriptions = useMemo(
    () =>
      data.subscriptions.filter((item) =>
        `${item.business} ${item.plan} ${item.status}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [data.subscriptions, query],
  );

  const filteredInvoices = useMemo(
    () =>
      data.invoices.filter((item) =>
        `${item.business} ${item.status} ${item.period}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [data.invoices, query],
  );

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      <motion.div variants={fadeInUp}>
        <h1 className="text-2xl font-medium text-foreground">{t("title")}</h1>
        <p className="mt-1 text-muted-foreground">{t("subtitle")}</p>
      </motion.div>

      <motion.div
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        variants={staggerContainer}
      >
        {data.stats.map((stat) => (
          <motion.div key={stat.name} variants={fadeInUp}>
            <Card>
              <CardContent className="p-5">
                <p className="text-sm text-muted-foreground">{stat.name}</p>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {stat.value}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">{stat.helper}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      <motion.div variants={fadeInUp}>
        <div className="max-w-md">
          <Input
            placeholder={t("searchPlaceholder")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </motion.div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <motion.div className="space-y-6" variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle>{t("tabs.subscriptions")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {filteredSubscriptions.map((subscription) => (
                <div
                  key={subscription.id}
                  className="rounded-lg border border-border bg-background p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-foreground">
                        {subscription.business}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {subscription.plan} - {subscription.providerSeats} seats
                      </p>
                    </div>
                    <Badge className={statusClasses[subscription.status]}>
                      {subscription.status}
                    </Badge>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3 text-sm">
                    <div>
                      <p className="text-muted-foreground">Base</p>
                      <p className="mt-1 text-foreground">{subscription.monthlyBase}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Usage</p>
                      <p className="mt-1 text-foreground">{subscription.usageEstimate}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Next billing</p>
                      <p className="mt-1 text-foreground">{subscription.nextBilling}</p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("tabs.invoices")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {filteredInvoices.map((invoice) => (
                <div
                  key={invoice.id}
                  className="rounded-lg border border-border bg-background p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-foreground">{invoice.business}</p>
                      <p className="text-sm text-muted-foreground">{invoice.period}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-foreground">{invoice.total}</p>
                      <Badge className={statusClasses[invoice.status]}>{invoice.status}</Badge>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {invoice.lineItems.map((item) => (
                      <Badge key={item} variant="outline">
                        {item}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div className="space-y-6" variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle>{t("tabs.failed")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.failedPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="rounded-lg border border-border bg-background p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-foreground">{payment.business}</p>
                      <p className="text-sm text-muted-foreground">{payment.method}</p>
                    </div>
                    <Badge className={statusClasses[payment.status]}>
                      {payment.status}
                    </Badge>
                  </div>
                  <p className="mt-3 text-sm text-foreground">{payment.amount}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{payment.createdAt}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("tabs.plans")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.plans.map((plan) => (
                <div
                  key={plan.id}
                  className="rounded-lg border border-border bg-background p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-foreground">{plan.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {plan.seatPrice} / {plan.usagePrice}
                      </p>
                    </div>
                    <Badge className={statusClasses[plan.status]}>{plan.status}</Badge>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">
                    {plan.businesses} businesses
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
