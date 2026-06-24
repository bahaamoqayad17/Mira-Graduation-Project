"use client";

import { motion } from "framer-motion";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { AdminRevenuePageData } from "@/types/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

interface AdminRevenueClientProps {
  data: AdminRevenuePageData;
}

export default function AdminRevenueClient({ data }: AdminRevenueClientProps) {
  const t = useTranslations("AdminRevenue");

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      <motion.div variants={fadeInUp}>
        <h1 className="text-2xl font-semibold text-foreground">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </motion.div>

      <motion.div
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
        variants={staggerContainer}
      >
        {data.metrics.map((metric) => (
          <motion.div key={metric.label} variants={fadeInUp}>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">{metric.label}</p>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {metric.value}
                </p>
                <p
                  className={`mt-2 text-sm ${
                    metric.trend === "down" ? "text-destructive" : "text-success"
                  }`}
                >
                  {metric.change}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <motion.div variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle>{t("mrr.title")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.mrrTrend}>
                    <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" />
                    <YAxis stroke="hsl(var(--muted-foreground))" />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="mrr"
                      stroke="hsl(var(--primary))"
                      fill="hsl(var(--primary) / 0.18)"
                    />
                    <Area
                      type="monotone"
                      dataKey="newMrr"
                      stroke="hsl(var(--chart-2))"
                      fill="hsl(var(--chart-2) / 0.14)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div className="space-y-6" variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle>{t("plans.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.planRevenue.map((plan) => (
                <div
                  key={plan.name}
                  className="flex items-center justify-between rounded-lg border border-border bg-background p-4"
                >
                  <p className="font-medium text-foreground">{plan.name}</p>
                  <p className="text-sm text-muted-foreground">
                    ${plan.value.toLocaleString()}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("topGrowth.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.topGrowth.map((business) => (
                <div
                  key={business.business}
                  className="rounded-lg border border-border bg-background p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-foreground">{business.business}</p>
                      <p className="text-sm text-muted-foreground">{business.reason}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-foreground">{business.mrr}</p>
                      <Badge className="mt-2 bg-success/10 text-success">
                        {business.growth}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
