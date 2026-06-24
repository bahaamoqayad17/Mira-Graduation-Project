"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Filter,
  Search,
  UserRound,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import type { AdminBooking, BookingMetric, BookingMetricIcon, BookingSource, BookingStatus } from "@/types/admin";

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

interface AdminBookingsClientProps {
  bookings: AdminBooking[];
  metrics: BookingMetric[];
}

const metricIcons: Record<BookingMetricIcon, typeof Calendar> = {
  calendar: Calendar,
  check: CheckCircle2,
  failed: XCircle,
  user: UserRound,
  warning: AlertTriangle,
  revenue: DollarSign,
};

const statusClasses: Record<BookingStatus, string> = {
  confirmed: "bg-primary/10 text-primary",
  completed: "bg-success/10 text-success",
  failed: "bg-destructive/10 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
  no_show: "bg-warning/10 text-warning",
};

const sourceClasses: Record<BookingSource, string> = {
  mira: "bg-accent/10 text-accent",
  dashboard: "bg-primary/10 text-primary",
  manual: "bg-muted text-muted-foreground",
  walk_in: "bg-success/10 text-success",
};

export default function AdminBookingsClient({
  bookings,
  metrics,
}: AdminBookingsClientProps) {
  const t = useTranslations("AdminBookings");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const matchesSearch = `${booking.business} ${booking.customer} ${booking.service} ${booking.provider}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      const matchesStatus =
        statusFilter === "all" || booking.status === statusFilter;
      const matchesSource =
        sourceFilter === "all" || booking.source === sourceFilter;
      return matchesSearch && matchesStatus && matchesSource;
    });
  }, [bookings, searchQuery, statusFilter, sourceFilter]);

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
        <Button variant="outline" className="w-fit">
          <Filter className="mr-2 h-4 w-4" />
          {t("actions.savedViews")}
        </Button>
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
        <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t("filters.search")}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full lg:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("filters.allStatuses")}</SelectItem>
              <SelectItem value="confirmed">{t("status.confirmed")}</SelectItem>
              <SelectItem value="completed">{t("status.completed")}</SelectItem>
              <SelectItem value="failed">{t("status.failed")}</SelectItem>
              <SelectItem value="cancelled">{t("status.cancelled")}</SelectItem>
              <SelectItem value="no_show">{t("status.no_show")}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sourceFilter} onValueChange={setSourceFilter}>
            <SelectTrigger className="w-full lg:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("filters.allSources")}</SelectItem>
              <SelectItem value="mira">{t("source.mira")}</SelectItem>
              <SelectItem value="dashboard">{t("source.dashboard")}</SelectItem>
              <SelectItem value="manual">{t("source.manual")}</SelectItem>
              <SelectItem value="walk_in">{t("source.walk_in")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px]">
            <thead>
              <tr className="border-b border-border bg-secondary/30">
                {[
                  "booking",
                  "business",
                  "customer",
                  "service",
                  "provider",
                  "status",
                  "source",
                  "amount",
                  "created",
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
              {filteredBookings.map((booking) => (
                <tr
                  key={booking.id}
                  className="transition-colors hover:bg-secondary/30"
                >
                  <td className="px-4 py-4">
                    <Link
                      href={`/admin/bookings/${booking.id}`}
                      className="font-medium text-foreground transition-colors hover:text-primary"
                    >
                      {booking.id}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      <Clock className="mr-1 inline h-3 w-3" />
                      {booking.dateTime}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-sm text-foreground">
                    {booking.business}
                  </td>
                  <td className="px-4 py-4 text-sm text-foreground">
                    {booking.customer}
                  </td>
                  <td className="px-4 py-4 text-sm text-muted-foreground">
                    {booking.service}
                  </td>
                  <td className="px-4 py-4 text-sm text-muted-foreground">
                    {booking.provider}
                  </td>
                  <td className="px-4 py-4">
                    <Badge className={statusClasses[booking.status]}>
                      {t(`status.${booking.status}`)}
                    </Badge>
                    {booking.issue && (
                      <p className="mt-1 max-w-[220px] text-xs text-destructive">
                        {booking.issue}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <Badge className={sourceClasses[booking.source]}>
                      {t(`source.${booking.source}`)}
                    </Badge>
                  </td>
                  <td className="px-4 py-4 text-sm font-medium text-foreground">
                    {booking.amount}
                  </td>
                  <td className="px-4 py-4 text-sm text-muted-foreground">
                    {booking.createdAt}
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
