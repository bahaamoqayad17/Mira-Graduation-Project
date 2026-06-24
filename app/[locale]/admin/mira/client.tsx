"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Bot,
  Brain,
  Languages,
  MessageSquare,
  Sparkles,
  Timer,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useTranslations } from "next-intl";
import type {
  AdminMiraSummaryPageData,
  MiraConversationCost,
  MiraFailure,
  MiraLanguageUsage,
  MiraMetric,
  MiraMetricIcon,
  MiraModelUsage,
  MiraToolUsage,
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

interface AdminMiraOpsClientProps extends AdminMiraSummaryPageData {}

const metricIcons: Record<MiraMetricIcon, typeof MessageSquare> = {
  messages: MessageSquare,
  conversations: Bot,
  tokens: Brain,
  cost: Sparkles,
  tools: Wrench,
  failures: AlertTriangle,
};

const severityClasses = {
  warning: "bg-warning/10 text-warning",
  critical: "bg-destructive/10 text-destructive",
};

const outcomeClasses = {
  resolved: "bg-success/10 text-success",
  escalated: "bg-warning/10 text-warning",
  failed: "bg-destructive/10 text-destructive",
};

export default function AdminMiraOpsClient({
  metrics,
  modelUsage,
  failures,
  expensiveConversations,
  toolUsage,
  languageUsage,
}: AdminMiraOpsClientProps) {
  const t = useTranslations("AdminMiraOps");
  const [activeTab, setActiveTab] = useState("models");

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
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6"
        variants={staggerContainer}
      >
        {metrics.map((metric) => {
          const Icon = metricIcons[metric.icon];

          return (
            <motion.div key={metric.labelKey} variants={fadeInUp}>
              <Card className="transition-colors hover:border-primary/30">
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

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <motion.div variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("costTrend.title")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-7">
                {[
                  "$9.20",
                  "$11.40",
                  "$12.10",
                  "$10.85",
                  "$14.60",
                  "$13.75",
                  "$15.22",
                ].map((cost, index) => (
                  <div
                    key={`${cost}-${index}`}
                    className="rounded-lg bg-secondary/50 p-3"
                  >
                    <div
                      className="mb-3 rounded bg-gradient-to-t from-primary/40 to-accent/60"
                      style={{ height: `${54 + index * 9}px` }}
                    />
                    <p className="text-sm font-medium text-foreground">{cost}</p>
                    <p className="text-xs text-muted-foreground">
                      {t("costTrend.day", { day: index + 1 })}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("languages.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {languageUsage.map((item) => (
                <div key={item.language}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Languages className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium text-foreground">
                        {item.language}
                      </span>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {item.cost}
                    </span>
                  </div>
                  <Progress value={item.share} />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("languages.conversations", {
                      count: item.conversations,
                    })}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <motion.div className="rounded-xl border border-border bg-card" variants={fadeInUp}>
        <div className="border-b border-border p-4">
          <div className="flex flex-wrap gap-2">
            {["models", "tools", "expensive", "failures"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                  activeTab === tab
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:text-foreground"
                }`}
              >
                {t(`tabs.${tab}`)}
              </button>
            ))}
          </div>
        </div>

        {activeTab === "models" && (
          <div className="divide-y divide-border">
            {modelUsage.map((model) => (
              <div key={model.model} className="grid gap-4 px-5 py-4 md:grid-cols-5">
                <div className="md:col-span-2">
                  <p className="font-medium text-foreground">{model.model}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("models.calls", { count: model.calls })}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t("models.cost")}</p>
                  <p className="font-medium text-foreground">{model.cost}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    {t("models.latency")}
                  </p>
                  <p className="font-medium text-foreground">{model.latency}</p>
                </div>
                <div>
                  <p className="mb-2 text-sm text-muted-foreground">
                    {t("models.share")}
                  </p>
                  <Progress value={model.share} />
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "tools" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead>
                <tr className="border-b border-border bg-secondary/30">
                  {["tool", "calls", "failureRate", "latency"].map((column) => (
                    <th
                      key={column}
                      className="px-5 py-3 text-left text-xs font-medium text-muted-foreground"
                    >
                      {t(`tools.${column}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {toolUsage.map((tool) => (
                  <tr key={tool.tool}>
                    <td className="px-5 py-4 font-medium text-foreground">
                      {tool.tool}
                    </td>
                    <td className="px-5 py-4 text-sm text-muted-foreground">
                      {tool.calls.toLocaleString()}
                    </td>
                    <td className="px-5 py-4 text-sm text-muted-foreground">
                      {tool.failureRate}
                    </td>
                    <td className="px-5 py-4 text-sm text-muted-foreground">
                      {tool.avgLatency}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "expensive" && (
          <div className="divide-y divide-border">
            {expensiveConversations.map((conversation) => (
              <div
                key={conversation.id}
                className="grid gap-4 px-5 py-4 md:grid-cols-6"
              >
                <div className="md:col-span-2">
                  <p className="font-medium text-foreground">
                    {conversation.id}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {conversation.business}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    {t("expensive.turns")}
                  </p>
                  <p className="font-medium text-foreground">
                    {conversation.turns}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    {t("expensive.tokens")}
                  </p>
                  <p className="font-medium text-foreground">
                    {conversation.tokens}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    {t("expensive.cost")}
                  </p>
                  <p className="font-medium text-foreground">
                    {conversation.cost}
                  </p>
                </div>
                <div>
                  <Badge className={outcomeClasses[conversation.outcome]}>
                    {t(`outcome.${conversation.outcome}`)}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "failures" && (
          <div className="divide-y divide-border">
            {failures.map((failure) => (
              <div key={failure.id} className="flex items-start gap-4 px-5 py-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-foreground">
                      {failure.conversation}
                    </p>
                    <Badge className={severityClasses[failure.severity]}>
                      {t(`severity.${failure.severity}`)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {failure.business} - {failure.reason}
                  </p>
                </div>
                <div className="flex items-center gap-1 whitespace-nowrap text-xs text-muted-foreground">
                  <Timer className="h-3 w-3" />
                  {failure.time}
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
