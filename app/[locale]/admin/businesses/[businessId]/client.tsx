"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Bot,
  Building2,
  Calendar,
  CreditCard,
  DollarSign,
  MessageSquare,
  Pause,
  Play,
  Settings,
  ShieldCheck,
  Ticket,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import type {
  AdminBusinessDetail,
  AdminBusinessUsageData,
  BusinessListItem,
  BusinessMetric,
  BusinessStatus,
  MiraStatus,
} from "@/types/admin";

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

interface AdminBusinessDetailClientProps {
  business: AdminBusinessDetail;
  metrics: BusinessMetric[];
  usage: AdminBusinessUsageData;
  conversations: BusinessListItem[];
  bookings: BusinessListItem[];
  supportTickets: BusinessListItem[];
  auditLogs: BusinessListItem[];
}

const metricIcons = {
  messages: MessageSquare,
  bookings: Calendar,
  resolution: Bot,
  tickets: Ticket,
};

const businessStatusClasses: Record<BusinessStatus, string> = {
  active: "bg-success/10 text-success",
  trial: "bg-primary/10 text-primary",
  paused: "bg-warning/10 text-warning",
  churned: "bg-destructive/10 text-destructive",
};

const miraStatusClasses: Record<MiraStatus, string> = {
  active: "bg-success/10 text-success",
  paused: "bg-warning/10 text-warning",
  degraded: "bg-destructive/10 text-destructive",
  inactive: "bg-muted text-muted-foreground",
};

const riskClasses = {
  low: "bg-success/10 text-success",
  medium: "bg-warning/10 text-warning",
  high: "bg-destructive/10 text-destructive",
};

export default function AdminBusinessDetailClient({
  business,
  metrics,
  usage,
  conversations,
  bookings,
  supportTickets,
  auditLogs,
}: AdminBusinessDetailClientProps) {
  const t = useTranslations("AdminBusinessDetail");
  const [activeTab, setActiveTab] = useState("overview");

  const tabs = [
    "overview",
    "usage",
    "conversations",
    "bookings",
    "billing",
    "support",
    "settings",
    "audit",
  ];

  const usageOperationalItems = [
    {
      icon: Calendar,
      label: t("usage.fields.bookingsThisMonth"),
      value: usage.bookingsThisMonth || "0",
    },
    {
      icon: Calendar,
      label: t("usage.fields.confirmedBookingsThisMonth"),
      value: usage.confirmedBookingsThisMonth || "0",
    },
    {
      icon: MessageSquare,
      label: t("usage.fields.conversationsThisMonth"),
      value: usage.conversationsThisMonth || "0",
    },
    {
      icon: MessageSquare,
      label: t("usage.fields.messagesThisMonth"),
      value: usage.messagesThisMonth || "0",
    },
    {
      icon: Bot,
      label: t("usage.fields.aiTokensThisMonth"),
      value: usage.aiTokensThisMonth || "0",
    },
    {
      icon: Bot,
      label: t("usage.fields.aiResolutionRate"),
      value: usage.aiResolutionRate || "0%",
    },
  ];

  const usageRevenueItems = [
    {
      icon: Bot,
      label: t("usage.fields.aiCostThisMonth"),
      value: usage.aiCostThisMonth || "$0",
    },
    {
      icon: CreditCard,
      label: t("usage.fields.providerSeatCharge"),
      value: usage.providerSeatCharge || "$0",
    },
    {
      icon: DollarSign,
      label: t("usage.fields.usageRevenueEstimate"),
      value: usage.usageRevenueEstimate || "$0",
    },
    {
      icon: DollarSign,
      label: t("usage.fields.totalEstimatedMonthlyRevenue"),
      value: usage.totalEstimatedMonthlyRevenue || "$0",
    },
  ];

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      <motion.div variants={fadeInUp}>
        <Button asChild variant="ghost" className="-ml-3 mb-2">
          <Link href="/admin/businesses">{t("actions.back")}</Link>
        </Button>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold text-foreground">
                {business.name}
              </h1>
              <Badge className={businessStatusClasses[business.status]}>
                {t(`status.${business.status}`)}
              </Badge>
              <Badge className={miraStatusClasses[business.miraStatus]}>
                {t(`miraStatus.${business.miraStatus}`)}
              </Badge>
            </div>
            <p className="mt-1 text-muted-foreground">
              {t("subtitle", {
                plan: business.plan,
                mrr: business.mrr,
                lastActivity: business.lastActivity,
              })}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline">
              {business.miraStatus === "active" ? (
                <Pause className="mr-2 h-4 w-4" />
              ) : (
                <Play className="mr-2 h-4 w-4" />
              )}
              {business.miraStatus === "active"
                ? t("actions.pauseMira")
                : t("actions.resumeMira")}
            </Button>
            <Button>
              <Settings className="mr-2 h-4 w-4" />
              {t("actions.manage")}
            </Button>
          </div>
        </div>
      </motion.div>

      <motion.div className="grid gap-4 md:grid-cols-4" variants={staggerContainer}>
        {metrics.map((metric) => {
          const Icon = metricIcons[metric.icon];
          return (
            <motion.div key={metric.labelKey} variants={fadeInUp}>
              <Card>
                <CardContent className="p-4">
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-accent/10">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <p className="text-2xl font-semibold text-foreground">
                    {metric.value}
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="text-xs text-muted-foreground">
                      {t(`metrics.${metric.labelKey}`)}
                    </p>
                    <span className="text-xs text-primary">{metric.change}</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>

      <motion.div className="border-b border-border" variants={fadeInUp}>
        <nav className="flex gap-5 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`whitespace-nowrap border-b-2 pb-3 text-sm font-medium transition-colors ${
                activeTab === tab
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {t(`tabs.${tab}`)}
            </button>
          ))}
        </nav>
      </motion.div>

      {activeTab === "overview" && (
        <motion.div
          className="grid gap-6 lg:grid-cols-[1fr_22rem]"
          variants={fadeInUp}
          initial="initial"
          animate="animate"
        >
          <Card>
            <CardHeader>
              <CardTitle>{t("overview.healthTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <Info
                icon={Activity}
                label={t("overview.healthScore")}
                value={`${business.healthScore}/100`}
              />
              <Info
                icon={AlertTriangle}
                label={t("overview.risk")}
                value={
                  <Badge className={riskClasses[business.risk]}>
                    {t(`risk.${business.risk}`)}
                  </Badge>
                }
              />
              <Info
                icon={Bot}
                label={t("overview.mira")}
                value={t(`miraStatus.${business.miraStatus}`)}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("overview.ownerTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Info icon={UserRound} label={t("fields.owner")} value={business.owner.name} />
              <Info icon={ShieldCheck} label={t("fields.email")} value={business.owner.email} />
              <Info icon={Building2} label={t("fields.phone")} value={business.owner.phone} />
            </CardContent>
          </Card>
        </motion.div>
      )}

      {activeTab === "usage" && (
        <motion.div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]" variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle>{t("usage.title")}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {usageOperationalItems.map((item) => (
                <Info
                  key={item.label}
                  icon={item.icon}
                  label={item.label}
                  value={item.value}
                />
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("usage.revenueTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {usageRevenueItems.map((item) => (
                <Info
                  key={item.label}
                  icon={item.icon}
                  label={item.label}
                  value={item.value}
                />
              ))}
              <div className="rounded-lg border border-border bg-background/60 p-4 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{t("usage.periodLabel")}:</span>{" "}
                {usage.periodLabel || t("usage.period")}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {activeTab === "conversations" && (
        <DetailPanel title={t("tabs.conversations")} items={conversations} />
      )}

      {activeTab === "bookings" && (
        <DetailPanel title={t("tabs.bookings")} items={bookings} />
      )}

      {activeTab === "billing" && (
        <Card>
          <CardHeader>
            <CardTitle>{t("billing.title")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <Info icon={CreditCard} label={t("billing.plan")} value={business.plan} />
            <Info icon={CreditCard} label={t("billing.mrr")} value={business.mrr} />
            <Info icon={CreditCard} label={t("billing.status")} value={t("billing.current")} />
          </CardContent>
        </Card>
      )}

      {activeTab === "support" && (
        <DetailPanel title={t("tabs.support")} items={supportTickets} />
      )}

      {activeTab === "settings" && (
        <Card>
          <CardHeader>
            <CardTitle>{t("settings.title")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Info icon={Settings} label={t("settings.defaultLanguage")} value="English, Arabic, Spanish" />
            <Info icon={Bot} label={t("settings.miraTone")} value="Professional and warm" />
            <Info icon={Calendar} label={t("settings.bookingMode")} value="Auto-confirm eligible slots" />
            <Info icon={MessageSquare} label={t("settings.channels")} value="SMS, WhatsApp planned" />
          </CardContent>
        </Card>
      )}

      {activeTab === "audit" && (
        <DetailPanel title={t("tabs.audit")} items={auditLogs} />
      )}
    </motion.div>
  );
}

function Info({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-background/60 p-4">
      <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <div className="font-medium text-foreground">{value}</div>
    </div>
  );
}

function DetailPanel({
  title,
  items,
}: {
  title: string;
  items: BusinessListItem[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="divide-y divide-border p-0">
        {items.map((item) => (
          <div
            key={item.id}
            className="grid gap-2 px-5 py-4 sm:grid-cols-[1fr_auto]"
          >
            <div>
              <p className="font-medium text-foreground">{item.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{item.subtitle}</p>
            </div>
            <div className="text-sm text-muted-foreground sm:text-right">
              <Badge variant="secondary">{item.status}</Badge>
              <p className="mt-1">{item.meta}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
