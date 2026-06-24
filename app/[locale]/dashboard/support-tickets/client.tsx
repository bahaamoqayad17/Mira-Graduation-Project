"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { motion } from "framer-motion";
import { LifeBuoy, MessageSquareText, Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ApiSupportTicket } from "@/types/support-ticket";
import {
  formatRelativeDate,
  severityClasses,
  statusClasses,
} from "./utils";

const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
};

export default function SupportTicketsClient({
  tickets,
}: {
  tickets: ApiSupportTicket[];
}) {
  const t = useTranslations("DashboardSupportTickets");
  const locale = useLocale();
  const [searchQuery, setSearchQuery] = useState("");
  const labels = {
    reportedByType: {
      business: t("labels.reportedByType.business"),
      provider: t("labels.reportedByType.provider"),
      internal: t("labels.reportedByType.internal"),
      unknown: t("labels.reportedByType.unknown"),
    },
    issueType: {
      wrong_service: t("labels.issueType.wrong_service"),
      wrong_time: t("labels.issueType.wrong_time"),
      wrong_provider: t("labels.issueType.wrong_provider"),
      bad_response: t("labels.issueType.bad_response"),
      booking_failed: t("labels.issueType.booking_failed"),
      payment_issue: t("labels.issueType.payment_issue"),
      calendar_sync: t("labels.issueType.calendar_sync"),
      dashboard_issue: t("labels.issueType.dashboard_issue"),
      other: t("labels.issueType.other"),
    },
    severity: {
      low: t("labels.severity.low"),
      medium: t("labels.severity.medium"),
      high: t("labels.severity.high"),
      critical: t("labels.severity.critical"),
    },
    status: {
      open: t("labels.status.open"),
      reviewing: t("labels.status.reviewing"),
      resolved: t("labels.status.resolved"),
      closed: t("labels.status.closed"),
    },
  };

  const filteredTickets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return tickets;

    return tickets.filter((ticket) => {
      const values = [
        ticket.title,
        ticket.description,
        ticket.reportedByType,
        ticket.issueType,
        ticket.severity,
        ticket.status,
        ticket.sourcePage,
        ...(ticket.tags ?? []),
      ];

      return values.some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(query),
      );
    });
  }, [tickets, searchQuery]);

  const stats = {
    total: tickets.length,
    open: tickets.filter((ticket) => ticket.status === "open").length,
    reviewing: tickets.filter((ticket) => ticket.status === "reviewing").length,
    critical: tickets.filter((ticket) => ticket.severity === "critical").length,
  };

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={{
        animate: {
          transition: {
            staggerChildren: 0.05,
          },
        },
      }}
    >
      <motion.div
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        variants={fadeInUp}
      >
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            {t("heading")}
          </h1>
          <p className="text-muted-foreground">
            {t("description")}
          </p>
        </div>
        <Button
          asChild
          className="bg-gradient-to-r from-primary to-accent hover:opacity-90"
        >
          <Link href="/dashboard/support-tickets/new">
            <Plus className="h-4 w-4" />
            {t("actions.newTicket")}
          </Link>
        </Button>
      </motion.div>

      <motion.div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" variants={fadeInUp}>
        {[
          [t("stats.total"), stats.total],
          [t("stats.open"), stats.open],
          [t("stats.reviewing"), stats.reviewing],
          [t("stats.critical"), stats.critical],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/30"
          >
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold text-foreground">
              {value}
            </p>
          </div>
        ))}
      </motion.div>

      <motion.div
        className="rounded-xl border border-border bg-card"
        variants={fadeInUp}
      >
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <LifeBuoy className="h-5 w-5 text-primary" />
            <h2 className="font-medium text-foreground">{t("table.title")}</h2>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t("searchPlaceholder")}
              className="pl-9"
            />
          </div>
        </div>

        {filteredTickets.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("table.columns.title")}</TableHead>
                <TableHead>{t("table.columns.reporter")}</TableHead>
                <TableHead>{t("table.columns.issue")}</TableHead>
                <TableHead>{t("table.columns.severity")}</TableHead>
                <TableHead>{t("table.columns.status")}</TableHead>
                <TableHead>{t("table.columns.tags")}</TableHead>
                <TableHead>{t("table.columns.source")}</TableHead>
                <TableHead>{t("table.columns.created")}</TableHead>
                <TableHead>{t("table.columns.updated")}</TableHead>
                <TableHead className="text-right">{t("table.columns.action")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTickets.map((ticket) => {
                const severity = ticket.severity ?? "medium";
                const status = ticket.status ?? "open";
                const reportedByType = ticket.reportedByType ?? "unknown";
                const issueType = ticket.issueType ?? "other";

                return (
                  <TableRow key={ticket._id}>
                    <TableCell className="min-w-[260px]">
                      <Link
                        href={`/dashboard/support-tickets/${ticket._id}`}
                        className="font-medium text-foreground transition-colors hover:text-primary"
                      >
                        {ticket.title}
                      </Link>
                      <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                        {ticket.description}
                      </p>
                    </TableCell>
                    <TableCell>{labels.reportedByType[reportedByType]}</TableCell>
                    <TableCell>{labels.issueType[issueType]}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={severityClasses[severity]}>
                        {labels.severity[severity]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={statusClasses[status]}>
                        {labels.status[status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[220px]">
                      {ticket.tags?.length ? (
                        <div className="flex flex-wrap gap-1.5">
                          {ticket.tags.slice(0, 3).map((tag) => (
                            <Badge
                              key={tag}
                              variant="outline"
                              className="border-primary/20 bg-primary/10 text-primary"
                            >
                              {tag}
                            </Badge>
                          ))}
                          {ticket.tags.length > 3 ? (
                            <span className="text-xs text-muted-foreground">
                              +{ticket.tags.length - 3}
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>{ticket.sourcePage || "-"}</TableCell>
                    <TableCell>{formatRelativeDate(ticket.createdAt, locale)}</TableCell>
                    <TableCell>
                      {formatRelativeDate(ticket.updatedAt || ticket.lastMessageAt, locale)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/dashboard/support-tickets/${ticket._id}`}>
                          <MessageSquareText className="h-4 w-4" />
                          {t("actions.openThread")}
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <div className="p-10 text-center">
            <p className="text-sm text-muted-foreground">
              {t("empty")}
            </p>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
