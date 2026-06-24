"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Brain, DollarSign, HeartPulse, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  AdminIntelligenceMetric as IntelligenceMetric,
  AdminIntelligenceRecommendationItem as RecommendationItem,
  AdminIntelligenceRiskItem as RiskItem,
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

interface AdminIntelligenceClientProps {
  metrics: IntelligenceMetric[];
  risks: RiskItem[];
  recommendations: RecommendationItem[];
}

const metricIcons = [HeartPulse, Brain, DollarSign, AlertTriangle];

const riskClasses: Record<RiskItem["type"], string> = {
  churn: "bg-destructive/10 text-destructive",
  support: "bg-warning/10 text-warning",
  noshow: "bg-primary/10 text-primary",
};

export default function AdminIntelligenceClient({
  metrics,
  risks,
  recommendations,
}: AdminIntelligenceClientProps) {
  const t = useTranslations("AdminIntelligence");

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      <motion.div
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        variants={fadeInUp}
      >
        <div>
          <h1 className="text-2xl font-medium">{t("title")}</h1>
          <p className="mt-1 text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button variant="outline">{t("actions.reviewQueue")}</Button>
      </motion.div>

      <motion.div
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        variants={staggerContainer}
      >
        {metrics.map((metric, index) => {
          const Icon = metricIcons[index] ?? Brain;
          return (
            <motion.div key={metric.labelKey} variants={fadeInUp}>
              <Card>
                <CardContent className="p-4">
                  <Icon className="mb-3 h-4 w-4 text-primary" />
                  <p className="text-2xl font-semibold">{metric.value}</p>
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

      <div className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <motion.div variants={fadeInUp}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle>{t("risks.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {risks.map((risk) => (
                <div
                  key={`${risk.business}-${risk.type}`}
                  className="rounded-lg border border-border p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{risk.business}</p>
                      <p className="text-sm text-muted-foreground">
                        {risk.reason}
                      </p>
                    </div>
                    <Badge className={riskClasses[risk.type]}>
                      {t(`risks.type.${risk.type}`)} {risk.score}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={fadeInUp}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle>{t("recommendations.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {recommendations.map((recommendation) => (
                <div
                  key={recommendation.title}
                  className="rounded-lg border border-border p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{recommendation.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {t("recommendations.owner", {
                          owner: recommendation.owner,
                        })}
                      </p>
                    </div>
                    <Badge className="bg-primary/10 text-primary">
                      <Sparkles className="mr-1 h-3 w-3" />
                      {recommendation.confidence}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {t("recommendations.impact", {
                      impact: recommendation.impact,
                    })}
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
