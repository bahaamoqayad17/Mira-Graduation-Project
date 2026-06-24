"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CalendarCheck, HeartHandshake, Search, UserRound, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import type {
  AdminGuestMetric as GuestMetric,
  AdminGuestRow as GuestRow,
  AdminGuestSentiment as GuestSentiment,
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

interface AdminGuestsClientProps {
  guests: GuestRow[];
  metrics: GuestMetric[];
}

const metricIcons = [UserRound, HeartHandshake, CalendarCheck, Wallet];

const sentimentClasses: Record<GuestSentiment, string> = {
  positive: "bg-success/10 text-success",
  neutral: "bg-primary/10 text-primary",
  at_risk: "bg-warning/10 text-warning",
};

export default function AdminGuestsClient({
  guests,
  metrics,
}: AdminGuestsClientProps) {
  const t = useTranslations("AdminGuests");
  const [query, setQuery] = useState("");

  const filteredGuests = useMemo(() => {
    return guests.filter((guest) =>
      `${guest.name} ${guest.phone} ${guest.email} ${guest.lastBusiness}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    );
  }, [guests, query]);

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
          const Icon = metricIcons[index] ?? UserRound;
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
          <table className="w-full min-w-[1120px]">
            <thead>
              <tr className="border-b border-border bg-secondary/30">
                {[
                  "guest",
                  "contact",
                  "lastBusiness",
                  "bookings",
                  "actualRevenue",
                  "expectedRevenue",
                  "sentiment",
                  "lastSeen",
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
              {filteredGuests.map((guest) => (
                <tr
                  key={guest.id}
                  className="transition-colors hover:bg-secondary/30"
                >
                  <td className="px-4 py-4">
                    <Link
                      href={`/admin/guests/${guest.id}`}
                      className="font-medium transition-colors hover:text-primary"
                    >
                      {guest.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{guest.id}</p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-sm">{guest.phone}</p>
                    <p className="text-xs text-muted-foreground">{guest.email}</p>
                  </td>
                  <td className="px-4 py-4 text-sm">{guest.lastBusiness}</td>
                  <td className="px-4 py-4 text-sm">{guest.bookings}</td>
                  <td className="px-4 py-4 text-sm">{guest.actualRevenue}</td>
                  <td className="px-4 py-4 text-sm">{guest.expectedRevenue}</td>
                  <td className="px-4 py-4">
                    <Badge className={sentimentClasses[guest.sentiment]}>
                      {t(`sentiment.${guest.sentiment}`)}
                    </Badge>
                  </td>
                  <td className="px-4 py-4 text-sm text-muted-foreground">
                    {guest.lastSeen}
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
