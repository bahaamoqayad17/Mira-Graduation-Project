"use client";

import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, DollarSign, Send, Signal } from "lucide-react";
import type {
  AdminMessagingMetric,
  AdminMessagingProvider,
  AdminMessagingUsage,
} from "@/types/admin";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

interface AdminMessagingClientProps {
  metrics: AdminMessagingMetric[];
  providers: AdminMessagingProvider[];
  usage: AdminMessagingUsage[];
}

const metricIcons = [Send, CheckCircle2, AlertTriangle, DollarSign];

const statusClasses: Record<AdminMessagingProvider["status"], string> = {
  healthy: "bg-success/10 text-success",
  degraded: "bg-warning/10 text-warning",
  failed: "bg-destructive/10 text-destructive",
};

export default function AdminMessagingClient({
  metrics,
  providers,
  usage,
}: AdminMessagingClientProps) {
  const t = useTranslations("AdminMessaging");

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      <motion.div variants={fadeInUp}>
        <h1 className="text-2xl font-medium">{t("title")}</h1>
        <p className="mt-1 text-muted-foreground">{t("subtitle")}</p>
      </motion.div>

      <motion.div
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        variants={staggerContainer}
      >
        {metrics.map((metric, index) => {
          const Icon = metricIcons[index] ?? Signal;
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

      <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <motion.div variants={fadeInUp}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle>{t("providers.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {providers.map((provider) => (
                <div
                  key={provider.name}
                  className="rounded-lg border border-border p-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{provider.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {t("providers.volume", { volume: provider.volume })}
                      </p>
                    </div>
                    <Badge className={statusClasses[provider.status]}>
                      {t(`status.${provider.status}`)}
                    </Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    <div className="rounded-md bg-secondary/40 p-2">
                      <p className="text-xs text-muted-foreground">
                        {t("providers.failureRate")}
                      </p>
                      <p className="font-medium">{provider.failureRate}</p>
                    </div>
                    <div className="rounded-md bg-secondary/40 p-2">
                      <p className="text-xs text-muted-foreground">
                        {t("providers.cost")}
                      </p>
                      <p className="font-medium">{provider.cost}</p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={fadeInUp}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle>{t("usage.title")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px]">
                  <thead>
                    <tr className="border-b border-border">
                      {["business", "sent", "failed", "cost"].map((column) => (
                        <th
                          key={column}
                          className="px-3 py-2 text-left text-xs font-medium text-muted-foreground"
                        >
                          {t(`usage.table.${column}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {usage.map((row) => (
                      <tr key={row.business}>
                        <td className="px-3 py-3 text-sm font-medium">
                          {row.business}
                        </td>
                        <td className="px-3 py-3 text-sm">{row.sent}</td>
                        <td className="px-3 py-3 text-sm">{row.failed}</td>
                        <td className="px-3 py-3 text-sm">{row.cost}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
