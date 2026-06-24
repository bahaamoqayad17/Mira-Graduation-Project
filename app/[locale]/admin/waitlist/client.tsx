"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Clock, DollarSign, Search, Sparkles, TicketCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import type {
  AdminWaitlistMetric as WaitlistMetric,
  AdminWaitlistRow as WaitlistRow,
  AdminWaitlistStatus as WaitlistStatus,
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

interface AdminWaitlistClientProps {
  entries: WaitlistRow[];
  metrics: WaitlistMetric[];
}

const metricIcons = [Clock, Sparkles, TicketCheck, DollarSign];

const statusClasses: Record<WaitlistStatus, string> = {
  active: "bg-primary/10 text-primary",
  matched: "bg-success/10 text-success",
  expired: "bg-muted text-muted-foreground",
};

export default function AdminWaitlistClient({
  entries,
  metrics,
}: AdminWaitlistClientProps) {
  const t = useTranslations("AdminWaitlist");
  const [query, setQuery] = useState("");

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) =>
      `${entry.guest} ${entry.business} ${entry.service}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    );
  }, [entries, query]);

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
          const Icon = metricIcons[index] ?? Clock;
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
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="border-b border-border bg-secondary/30">
                {[
                  "entry",
                  "business",
                  "service",
                  "preferredTime",
                  "status",
                  "value",
                  "age",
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
              {filteredEntries.map((entry) => (
                <tr key={entry.id} className="hover:bg-secondary/30">
                  <td className="px-4 py-4">
                    <Link
                      href={`/admin/waitlist/${entry.id}`}
                      className="font-medium hover:text-primary"
                    >
                      {entry.guest}
                    </Link>
                    <p className="text-xs text-muted-foreground">{entry.id}</p>
                  </td>
                  <td className="px-4 py-4 text-sm">{entry.business}</td>
                  <td className="px-4 py-4 text-sm">{entry.service}</td>
                  <td className="px-4 py-4 text-sm">{entry.preferredTime}</td>
                  <td className="px-4 py-4">
                    <Badge className={statusClasses[entry.status]}>
                      {t(`status.${entry.status}`)}
                    </Badge>
                  </td>
                  <td className="px-4 py-4 text-sm">{entry.value}</td>
                  <td className="px-4 py-4 text-sm text-muted-foreground">
                    {entry.age}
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
