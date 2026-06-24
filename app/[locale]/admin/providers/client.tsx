"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CalendarCheck, Search, Star, UserRoundCheck, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import type {
  AdminProviderMetric as ProviderMetric,
  AdminProviderRow as ProviderRow,
  AdminProviderStatus as ProviderStatus,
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

interface AdminProvidersClientProps {
  metrics: ProviderMetric[];
  providers: ProviderRow[];
}

const metricIcons = [Users, UserRoundCheck, CalendarCheck, Star];

const statusClasses: Record<ProviderStatus, string> = {
  active: "bg-success/10 text-success",
  time_off: "bg-warning/10 text-warning",
  inactive: "bg-muted text-muted-foreground",
};

export default function AdminProvidersClient({
  metrics,
  providers,
}: AdminProvidersClientProps) {
  const t = useTranslations("AdminProviders");
  const [query, setQuery] = useState("");

  const filteredProviders = useMemo(() => {
    return providers.filter((provider) =>
      `${provider.name} ${provider.business} ${provider.services.join(" ")}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    );
  }, [providers, query]);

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
          <h1 className="text-2xl font-medium text-foreground">{t("title")}</h1>
          <p className="mt-1 text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button variant="outline">{t("actions.export")}</Button>
      </motion.div>

      <motion.div
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        variants={staggerContainer}
      >
        {metrics.map((metric, index) => {
          const Icon = metricIcons[index] ?? Users;

          return (
            <motion.div key={metric.labelKey} variants={fadeInUp}>
              <Card>
                <CardContent className="p-4">
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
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

      <motion.div
        className="rounded-xl border border-border bg-card"
        variants={fadeInUp}
      >
        <div className="border-b border-border p-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("search")}
              className="pl-9"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px]">
            <thead>
              <tr className="border-b border-border bg-secondary/30">
                {[
                  "provider",
                  "business",
                  "services",
                  "status",
                  "bookings",
                  "rating",
                  "utilization",
                  "nextAvailable",
                ].map((column) => (
                  <th
                    key={column}
                    className="px-4 py-3 text-left text-xs font-medium text-muted-foreground"
                  >
                    {t(`table.${column}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredProviders.map((provider) => (
                <tr
                  key={provider.id}
                  className="transition-colors hover:bg-secondary/30"
                >
                  <td className="px-4 py-4">
                    <Link
                      href={`/admin/providers/${provider.id}`}
                      className="font-medium text-foreground transition-colors hover:text-primary"
                    >
                      {provider.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{provider.id}</p>
                  </td>
                  <td className="px-4 py-4 text-sm">{provider.business}</td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-1">
                      {provider.services.map((service) => (
                        <Badge key={service} variant="outline">
                          {service}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <Badge className={statusClasses[provider.status]}>
                      {t(`status.${provider.status}`)}
                    </Badge>
                  </td>
                  <td className="px-4 py-4 text-sm">{provider.bookings}</td>
                  <td className="px-4 py-4 text-sm">{provider.rating}</td>
                  <td className="px-4 py-4 text-sm">{provider.utilization}</td>
                  <td className="px-4 py-4 text-sm text-muted-foreground">
                    {provider.nextAvailable}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  );
}
