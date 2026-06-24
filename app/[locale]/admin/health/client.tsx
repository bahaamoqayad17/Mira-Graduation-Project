"use client";

import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Clock, Server, Webhook } from "lucide-react";
import type { AdminHealthPageData } from "@/types/admin";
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

interface AdminHealthClientProps {
  data: AdminHealthPageData;
}

const serviceClasses = {
  healthy: "bg-success/10 text-success",
  degraded: "bg-warning/10 text-warning",
  unknown: "bg-muted text-muted-foreground",
};

export default function AdminHealthClient({ data }: AdminHealthClientProps) {
  const t = useTranslations("AdminHealth");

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
        className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"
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
                <p className="mt-1 text-xs text-muted-foreground">
                  Target: {metric.target}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <motion.div variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Server className="h-5 w-5 text-primary" />
                {t("serviceMatrix.title")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.services.map((service) => (
                <div
                  key={service.name}
                  className="flex items-center justify-between rounded-lg border border-border bg-background p-4"
                >
                  <div>
                    <p className="font-medium text-foreground">{service.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {service.latency} - {service.checked}
                    </p>
                  </div>
                  <Badge className={serviceClasses[service.status]}>
                    {service.status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div className="space-y-6" variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Jobs
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.jobs.map((job) => (
                <div
                  key={job.job}
                  className="rounded-lg border border-border bg-background p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-foreground">{job.job}</p>
                    <Badge
                      className={
                        job.status === "failed"
                          ? "bg-destructive/10 text-destructive"
                          : job.status === "running"
                            ? "bg-warning/10 text-warning"
                            : "bg-success/10 text-success"
                      }
                    >
                      {job.status}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Attempts: {job.attempts} - Last run: {job.lastRun}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Webhook className="h-5 w-5 text-primary" />
                Webhooks
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.webhooks.map((webhook) => (
                <div
                  key={`${webhook.provider}-${webhook.event}`}
                  className="rounded-lg border border-border bg-background p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-foreground">{webhook.provider}</p>
                      <p className="text-sm text-muted-foreground">{webhook.event}</p>
                    </div>
                    <Badge className="bg-secondary text-foreground">
                      {webhook.status}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Failure count: {webhook.count}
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
