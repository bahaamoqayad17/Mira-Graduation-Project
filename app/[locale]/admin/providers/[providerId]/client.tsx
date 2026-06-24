"use client";

import { motion } from "framer-motion";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  DollarSign,
  Repeat2,
  UserRoundX,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type {
  AdminProviderDetail as ProviderDetail,
  AdminProviderTimelineItem as ProviderTimelineItem,
} from "@/types/admin";
import { useTranslations } from "next-intl";

interface AdminProviderDetailClientProps {
  provider: ProviderDetail;
  timeline: ProviderTimelineItem[];
}

const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
};

export default function AdminProviderDetailClient({
  provider,
  timeline,
}: AdminProviderDetailClientProps) {
  const t = useTranslations("AdminProviderDetail");

  const metrics = [
    {
      label: t("metrics.totalBookings"),
      value: provider.totalBookings,
      icon: CalendarCheck,
    },
    {
      label: t("metrics.completedBookings"),
      value: provider.completedBookings,
      icon: CheckCircle2,
    },
    {
      label: t("metrics.cancelledBookings"),
      value: provider.cancelledBookings,
      icon: XCircle,
    },
    {
      label: t("metrics.noShowBookings"),
      value: provider.noShowBookings,
      icon: UserRoundX,
    },
    {
      label: t("metrics.repeatCustomers"),
      value: provider.repeatCustomers,
      icon: Repeat2,
    },
    {
      label: t("metrics.expectedRevenue"),
      value: provider.expectedRevenue,
      icon: DollarSign,
    },
    {
      label: t("metrics.actualRevenue"),
      value: provider.revenue,
      icon: DollarSign,
    },
  ];

  return (
    <motion.div className="space-y-6" initial="initial" animate="animate">
      <motion.div
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        variants={fadeInUp}
      >
        <div>
          <Link
            href="/admin/providers"
            className="mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("back")}
          </Link>
          <h1 className="text-2xl font-medium">{provider.name}</h1>
          <p className="mt-1 text-muted-foreground">{provider.business}</p>
        </div>
        <Button variant="outline">{t("actions.openBusiness")}</Button>
      </motion.div>

      <motion.div
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        variants={fadeInUp}
      >
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.label}>
              <CardContent className="p-4">
                <Icon className="mb-3 h-4 w-4 text-primary" />
                <p className="text-2xl font-semibold">{metric.value}</p>
                <p className="text-xs text-muted-foreground">{metric.label}</p>
              </CardContent>
            </Card>
          );
        })}
      </motion.div>

      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <Card>
          <CardHeader>
            <CardTitle>{t("profile.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs text-muted-foreground">{t("profile.status")}</p>
              <Badge className="mt-1 bg-success/10 text-success">
                {t(`status.${provider.status}`)}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("profile.services")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {provider.services.map((service) => (
                  <Badge key={service} variant="outline">
                    {service}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                {t("profile.nextAvailable")}
              </p>
              <p className="mt-1 text-sm">{provider.nextAvailable}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                {t("profile.lastBooking")}
              </p>
              <p className="mt-1 text-sm">{provider.lastBooking}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("metrics.rating")}</p>
              <p className="mt-1 text-sm">{provider.rating}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                {t("metrics.utilization")}
              </p>
              <p className="mt-1 text-sm">{provider.utilization}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("timeline.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {timeline.length > 0 ? (
              timeline.map((item) => {
                const cardContent = (
                  <div
                    className={`rounded-lg border border-border p-3 ${
                      item.href ? "transition-colors hover:bg-accent/40" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{item.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                      <Badge variant="outline">{item.status}</Badge>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">{item.meta}</p>
                  </div>
                );

                return item.href ? (
                  <Link
                    key={`${item.title}-${item.meta}`}
                    href={item.href}
                    className="block"
                  >
                    {cardContent}
                  </Link>
                ) : (
                  <div key={`${item.title}-${item.meta}`}>{cardContent}</div>
                );
              })
            ) : (
              <div className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                No recent activity yet.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
