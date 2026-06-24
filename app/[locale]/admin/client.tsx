"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  TrendingUp,
  TrendingDown,
  Building2,
  MessageSquare,
  DollarSign,
  AlertTriangle,
  Activity,
  Sparkles,
  Bot,
  Calendar,
  CreditCard,
  Send,
  ShieldCheck,
} from "lucide-react";
import type { AdminOverviewPageData } from "@/types/admin";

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

interface AdminOverviewClientProps extends AdminOverviewPageData {}

export default function AdminOverview({
  stats,
  alerts,
  recentBusinesses,
  systemMetrics,
  miraHealth,
  failedPayments,
  riskBusinesses,
  integrationHealth,
}: AdminOverviewClientProps) {
  const t = useTranslations("AdminOverview");

  return (
    <motion.div
      className="space-y-8"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      {/* Header */}
      <motion.div variants={fadeInUp} transition={{ duration: 0.4 }}>
        <h1 className="text-2xl font-medium text-foreground">{t("title")}</h1>
        <p className="text-muted-foreground mt-1">
          {t("subtitle")}
        </p>
      </motion.div>

      {/* Stats grid */}
      <motion.div
        className="grid sm:grid-cols-2 xl:grid-cols-6 gap-4"
        variants={fadeInUp}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        {stats.map((stat) => (
          <motion.div
            key={stat.key}
            className="bg-card rounded-xl border border-border p-5 hover:border-primary/30 transition-colors group"
            whileHover={{ y: -2 }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center group-hover:from-primary/20 group-hover:to-accent/20 transition-colors">
                {stat.key === "totalBusinesses" && (
                  <Building2 className="w-5 h-5 text-primary" strokeWidth={1.5} />
                )}
                {stat.key === "activeSms" && (
                  <MessageSquare className="w-5 h-5 text-primary" strokeWidth={1.5} />
                )}
                {stat.key === "aiResolution" && (
                  <Activity className="w-5 h-5 text-primary" strokeWidth={1.5} />
                )}
                {stat.key === "mrr" && (
                  <DollarSign className="w-5 h-5 text-primary" strokeWidth={1.5} />
                )}
                {stat.key === "bookings" && (
                  <Calendar className="w-5 h-5 text-primary" strokeWidth={1.5} />
                )}
                {stat.key === "aiCost" && (
                  <Bot className="w-5 h-5 text-primary" strokeWidth={1.5} />
                )}
              </div>
              <div
                className={`flex items-center gap-1 text-xs ${
                  stat.trend === "up" ? "text-primary" : "text-destructive"
                }`}
              >
                {stat.trend === "up" ? (
                  <TrendingUp size={14} />
                ) : (
                  <TrendingDown size={14} />
                )}
                {stat.change}
              </div>
            </div>
            <div className="text-2xl font-medium text-foreground mb-1">
              {stat.value}
            </div>
            <div className="text-xs text-muted-foreground">
              {t(`stats.${stat.key}`)}
            </div>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        <motion.div
          className="bg-card rounded-xl border border-border overflow-hidden"
          variants={fadeInUp}
          transition={{ duration: 0.4, delay: 0.15 }}
        >
          <div className="px-5 py-4 border-b border-border flex items-center gap-2 bg-gradient-to-r from-primary/5 to-transparent">
            <Bot className="w-4 h-4 text-primary" />
            <h2 className="font-medium text-foreground">{t("miraHealth.title")}</h2>
          </div>
          <div className="grid grid-cols-2 gap-4 p-5">
            {miraHealth.map((item) => (
              <div key={item.labelKey} className="rounded-lg bg-secondary/40 p-3">
                <p className="text-xs text-muted-foreground">
                  {t(`miraHealth.${item.labelKey}`)}
                </p>
                <p className="mt-1 text-xl font-medium text-foreground">{item.value}</p>
                <p className="text-xs text-primary">{item.detail}</p>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          className="bg-card rounded-xl border border-border overflow-hidden"
          variants={fadeInUp}
          transition={{ duration: 0.4, delay: 0.18 }}
        >
          <div className="px-5 py-4 border-b border-border flex items-center justify-between bg-gradient-to-r from-destructive/10 to-transparent">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-destructive" />
              <h2 className="font-medium text-foreground">{t("failedPayments.title")}</h2>
            </div>
            <span className="text-xs text-destructive">{failedPayments.length}</span>
          </div>
          <div className="divide-y divide-border">
            {failedPayments.map((payment) => (
              <div key={payment.business} className="px-5 py-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-foreground">{payment.business}</p>
                    <p className="text-xs text-muted-foreground">
                      {t("failedPayments.attempts", { count: payment.attempts })} - {payment.time}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-destructive">{payment.amount}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          className="bg-card rounded-xl border border-border overflow-hidden"
          variants={fadeInUp}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <div className="px-5 py-4 border-b border-border flex items-center gap-2 bg-gradient-to-r from-warning/10 to-transparent">
            <AlertTriangle className="w-4 h-4 text-warning" />
            <h2 className="font-medium text-foreground">{t("businessRisk.title")}</h2>
          </div>
          <div className="divide-y divide-border">
            {riskBusinesses.map((item) => (
              <div key={item.business} className="px-5 py-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-foreground">{item.business}</p>
                    <p className="text-xs text-muted-foreground">
                      {t(`businessRisk.${item.issueKey}`)}
                    </p>
                  </div>
                  <span className="rounded-full bg-warning/10 px-2 py-0.5 text-xs text-warning">
                    {item.score}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Alerts */}
        <motion.div
          className="bg-card rounded-xl border border-border overflow-hidden"
          variants={fadeInUp}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-warning" />
              <h2 className="font-medium text-foreground">{t("alerts.title")}</h2>
            </div>
            <span className="text-xs px-2 py-0.5 rounded-full bg-warning/10 text-warning">
              {t("alerts.activeCount", { count: alerts.length })}
            </span>
          </div>
          <div className="divide-y divide-border">
            {alerts.map((alert, index) => (
              <motion.div
                key={index}
                className="px-5 py-4 hover:bg-secondary/30 transition-colors"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.3 + index * 0.05 }}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                      alert.type === "error" ? "bg-destructive" : "bg-warning"
                    }`}
                  />
                  <div>
                    <p className="text-sm text-foreground">{alert.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {alert.time}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Recent businesses */}
        <motion.div
          className="lg:col-span-2 bg-card rounded-xl border border-border overflow-hidden"
          variants={fadeInUp}
          transition={{ duration: 0.4, delay: 0.3 }}
        >
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-medium text-foreground flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-gradient-to-r from-primary to-accent" />
              {t("recentBusinesses.title")}
            </h2>
            <button className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              {t("recentBusinesses.viewAll")}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3">
                    {t("recentBusinesses.columns.business")}
                  </th>
                  <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3">
                    {t("recentBusinesses.columns.status")}
                  </th>
                  <th className="text-left text-xs font-medium text-muted-foreground px-5 py-3">
                    {t("recentBusinesses.columns.plan")}
                  </th>
                  <th className="text-right text-xs font-medium text-muted-foreground px-5 py-3">
                    {t("recentBusinesses.columns.smsToday")}
                  </th>
                  <th className="text-right text-xs font-medium text-muted-foreground px-5 py-3">
                    {t("recentBusinesses.columns.mrr")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recentBusinesses.map((business, index) => (
                  <motion.tr
                    key={index}
                    className="hover:bg-secondary/30 transition-colors"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.4 + index * 0.05 }}
                  >
                    <td className="px-5 py-3">
                      <span className="text-sm text-foreground">
                        {business.name}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                          business.status === "active"
                            ? "bg-gradient-to-r from-primary/10 to-accent/10 text-primary border border-primary/20"
                            : business.status === "trial"
                            ? "bg-accent/10 text-accent border border-accent/20"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                    {t(`recentBusinesses.status.${business.status}`)}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-sm text-muted-foreground">
                        {business.plan}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="text-sm text-foreground">
                        {business.smsToday}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="text-sm text-foreground">
                        {business.revenue}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>

      {/* System metrics */}
      <motion.div
        className="bg-gradient-to-r from-card via-card to-card rounded-xl border border-border p-5 relative overflow-hidden"
        variants={fadeInUp}
        transition={{ duration: 0.4, delay: 0.5 }}
      >
        {/* Subtle gradient accent */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/5 to-transparent rounded-full pointer-events-none" />

        <div className="flex items-center gap-3 mb-6 relative">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <h2 className="font-medium text-foreground">{t("systemMetrics.title")}</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 relative">
          {systemMetrics.map((metric, index) => (
            <motion.div
              key={metric.name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.6 + index * 0.1 }}
            >
              <div className="flex items-center gap-2 mb-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    metric.status === "good"
                      ? "bg-gradient-to-r from-primary to-accent"
                      : "bg-warning"
                  }`}
                />
                <span className="text-xs text-muted-foreground">
                  {metric.name}
                </span>
              </div>
              <p className="text-2xl font-medium text-foreground">
                {metric.value}
              </p>
            </motion.div>
          ))}
        </div>
      </motion.div>

      <motion.div
        className="bg-card rounded-xl border border-border p-5"
        variants={fadeInUp}
        transition={{ duration: 0.4, delay: 0.55 }}
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-primary" />
          </div>
          <h2 className="font-medium text-foreground">{t("integrations.title")}</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {integrationHealth.map((item) => (
            <div
              key={item.nameKey}
              className="rounded-lg border border-border bg-background/60 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                {item.nameKey === "api" && <ShieldCheck className="h-4 w-4 text-primary" />}
                {item.nameKey === "database" && <Activity className="h-4 w-4 text-primary" />}
                {item.nameKey === "mira" && <Bot className="h-4 w-4 text-primary" />}
                {item.nameKey === "sms" && <Send className="h-4 w-4 text-primary" />}
                {item.nameKey === "billing" && <CreditCard className="h-4 w-4 text-primary" />}
                {item.nameKey === "square" && <Calendar className="h-4 w-4 text-primary" />}
                <span
                  className={`h-2 w-2 rounded-full ${
                    item.status === "healthy"
                      ? "bg-success"
                      : item.status === "degraded"
                      ? "bg-warning"
                      : "bg-muted-foreground"
                  }`}
                />
              </div>
              <p className="mt-3 text-sm font-medium text-foreground">
                {t(`integrations.${item.nameKey}`)}
              </p>
              <p className="text-xs text-muted-foreground">
                {t(`integrations.status.${item.status}`)}
              </p>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
