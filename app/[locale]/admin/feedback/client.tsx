"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  HeartHandshake,
  MessageSquare,
  Search,
  Sparkles,
  Star,
  ThumbsUp,
  UserRound,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type {
  AdminFeedbackItem as AdminFeedback,
  AdminFeedbackMetric as FeedbackMetric,
  AdminFeedbackMetricIcon as FeedbackMetricIcon,
  AdminFeedbackSentiment as FeedbackSentiment,
  AdminFeedbackType as FeedbackType,
} from "@/types/admin";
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

interface AdminFeedbackClientProps {
  metrics: FeedbackMetric[];
  feedback: AdminFeedback[];
}

const metricIcons: Record<FeedbackMetricIcon, typeof HeartHandshake> = {
  total: HeartHandshake,
  positive: ThumbsUp,
  negative: AlertCircle,
  wouldUseAgain: Star,
  confusing: MessageSquare,
  satisfaction: Sparkles,
};

const sentimentClasses: Record<FeedbackSentiment, string> = {
  positive: "bg-success/10 text-success",
  neutral: "bg-warning/10 text-warning",
  negative: "bg-destructive/10 text-destructive",
};

export default function AdminFeedbackClient({
  metrics,
  feedback,
}: AdminFeedbackClientProps) {
  const t = useTranslations("AdminFeedback");
  const [activeTab, setActiveTab] = useState<FeedbackType>("customer");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredFeedback = useMemo(() => {
    return feedback.filter((item) => {
      const matchesTab = item.type === activeTab;
      const matchesSearch = `${item.business} ${item.person} ${item.summary}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      return matchesTab && matchesSearch;
    });
  }, [activeTab, feedback, searchQuery]);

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

      <motion.div
        className="rounded-xl border border-border bg-card"
        variants={fadeInUp}
      >
        <div className="flex flex-col gap-4 border-b border-border p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {(["customer", "provider", "ai"] as FeedbackType[]).map((tab) => (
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
          <div className="relative w-full lg:w-80">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t("filters.search")}
              className="pl-9"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px]">
            <thead>
              <tr className="border-b border-border bg-secondary/30">
                {[
                  "person",
                  "business",
                  "source",
                  "sentiment",
                  "rating",
                  "wouldUseAgain",
                  "summary",
                  "submitted",
                ].map((column) => (
                  <th
                    key={column}
                    className="px-5 py-3 text-left text-xs font-medium text-muted-foreground"
                  >
                    {t(`table.${column}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredFeedback.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-10 text-center text-muted-foreground"
                  >
                    {t("empty")}
                  </td>
                </tr>
              ) : (
                filteredFeedback.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-secondary/30">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary/10 to-accent/10">
                          <UserRound className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">
                            {item.person}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {item.id}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-foreground">
                      {item.business}
                    </td>
                    <td className="px-5 py-4 text-sm text-muted-foreground">
                      {item.source}
                    </td>
                    <td className="px-5 py-4">
                      <Badge className={sentimentClasses[item.sentiment]}>
                        {t(`sentiment.${item.sentiment}`)}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-sm font-medium text-foreground">
                      {item.rating}
                    </td>
                    <td className="px-5 py-4 text-sm text-muted-foreground">
                      {item.wouldUseAgain}
                    </td>
                    <td className="max-w-[280px] px-5 py-4 text-sm text-muted-foreground">
                      {item.summary}
                    </td>
                    <td className="px-5 py-4 text-sm text-muted-foreground">
                      {item.submittedAt}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  );
}
