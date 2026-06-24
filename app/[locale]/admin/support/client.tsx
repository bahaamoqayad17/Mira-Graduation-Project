"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Filter,
  Search,
  Ticket,
  XCircle,
} from "lucide-react";
import type { AdminSupportTicketRow, AdminSupportPageData } from "@/types/admin";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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

interface AdminSupportClientProps {
  initialTickets: AdminSupportTicketRow[];
  summary: AdminSupportPageData["summary"];
}

const priorityClasses: Record<AdminSupportTicketRow["priority"], string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-warning/10 text-warning",
  high: "bg-destructive/10 text-destructive",
  urgent: "bg-destructive text-destructive-foreground",
  critical: "bg-destructive text-destructive-foreground",
};

const statusClasses: Record<string, string> = {
  open: "bg-primary/10 text-primary",
  in_progress: "bg-warning/10 text-warning",
  waiting: "bg-muted text-muted-foreground",
  reviewing: "bg-warning/10 text-warning",
  resolved: "bg-success/10 text-success",
  closed: "bg-muted text-muted-foreground",
};

const getPriorityLabel = (
  t: ReturnType<typeof useTranslations>,
  priority: AdminSupportTicketRow["priority"],
) => {
  if (priority === "critical") return t("priority.urgent");
  return t(`priority.${priority}`);
};

export default function AdminSupportClient({
  initialTickets,
  summary,
}: AdminSupportClientProps) {
  const t = useTranslations("AdminSupport");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(initialTickets[0]?.id ?? "");

  const filteredTickets = useMemo(() => {
    return initialTickets.filter((ticket) => {
      const matchesSearch =
        ticket.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ticket.business.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus =
        statusFilter === "all" || ticket.status === statusFilter;
      const matchesPriority =
        priorityFilter === "all" || ticket.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [initialTickets, priorityFilter, searchQuery, statusFilter]);

  const selectedTicket =
    filteredTickets.find((ticket) => ticket.id === selectedId) ??
    filteredTickets[0] ??
    null;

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
        {[
          { label: t("stats.open"), value: summary.open, icon: Ticket, tone: "text-primary" },
          {
            label: t("stats.inProgress"),
            value: summary.inProgress,
            icon: Clock,
            tone: "text-warning",
          },
          {
            label: t("stats.urgent"),
            value: summary.urgent,
            icon: AlertCircle,
            tone: "text-destructive",
          },
          {
            label: t("stats.resolved"),
            value: summary.resolved,
            icon: CheckCircle2,
            tone: "text-success",
          },
        ].map((stat) => (
          <motion.div key={stat.label} variants={fadeInUp}>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className={`text-2xl font-semibold ${stat.tone}`}>{stat.value}</p>
                  </div>
                  <div className="rounded-lg bg-secondary/60 p-2">
                    <stat.icon size={20} className={stat.tone} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      <motion.div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]" variants={fadeInUp}>
        <Card>
          <CardContent className="space-y-4 p-4">
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_180px_180px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={t("filters.searchPlaceholder")}
                  className="pl-9"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <Filter size={14} className="mr-2" />
                  <SelectValue placeholder={t("filters.status")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("filters.allStatus")}</SelectItem>
                  <SelectItem value="open">{t("status.open")}</SelectItem>
                  <SelectItem value="in_progress">{t("status.in_progress")}</SelectItem>
                  <SelectItem value="waiting">{t("status.waiting")}</SelectItem>
                  <SelectItem value="resolved">{t("status.resolved")}</SelectItem>
                  <SelectItem value="closed">{t("status.closed")}</SelectItem>
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger>
                  <SelectValue placeholder={t("filters.priority")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("filters.allPriority")}</SelectItem>
                  <SelectItem value="low">{t("priority.low")}</SelectItem>
                  <SelectItem value="medium">{t("priority.medium")}</SelectItem>
                  <SelectItem value="high">{t("priority.high")}</SelectItem>
                  <SelectItem value="urgent">{t("priority.urgent")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr className="bg-gradient-to-r from-primary/5 to-transparent">
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                      {t("table.columns.ticket")}
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                      {t("table.columns.business")}
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                      {t("table.columns.priority")}
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                      {t("table.columns.status")}
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                      {t("table.columns.assignee")}
                    </th>
                    <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">
                      {t("table.columns.updated")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredTickets.map((ticket, index) => (
                    <motion.tr
                      key={ticket.id}
                      className={`cursor-pointer transition-colors hover:bg-muted/40 ${
                        selectedTicket?.id === ticket.id ? "bg-muted/30" : ""
                      }`}
                      onClick={() => setSelectedId(ticket.id)}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.04 }}
                    >
                      <td className="px-5 py-4">
                        <div>
                          <p className="font-medium text-foreground">{ticket.id}</p>
                          <p className="max-w-[240px] truncate text-sm text-muted-foreground">
                            {ticket.subject}
                          </p>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-foreground">
                        {ticket.business}
                      </td>
                      <td className="px-5 py-4">
                        <Badge className={priorityClasses[ticket.priority]}>
                          {getPriorityLabel(t, ticket.priority)}
                        </Badge>
                      </td>
                      <td className="px-5 py-4">
                        <Badge className={statusClasses[ticket.status] ?? "bg-muted text-muted-foreground"}>
                          {t(`status.${ticket.status}`)}
                        </Badge>
                      </td>
                      <td className="px-5 py-4 text-sm text-muted-foreground">
                        {ticket.assignee ?? "Unassigned"}
                      </td>
                      <td className="px-5 py-4 text-right text-sm text-muted-foreground">
                        {ticket.updatedAt}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-5">
            {selectedTicket ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">
                      {selectedTicket.subject}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {selectedTicket.business}
                    </p>
                  </div>
                  <Link
                    href={`/admin/support/${selectedTicket.id}`}
                    className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    Open detail
                  </Link>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-border bg-background p-4">
                    <p className="text-xs text-muted-foreground">Status</p>
                    <p className="mt-1 text-sm text-foreground">
                      {t(`status.${selectedTicket.status}`)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background p-4">
                    <p className="text-xs text-muted-foreground">Priority</p>
                      <p className="mt-1 text-sm text-foreground">
                        {getPriorityLabel(t, selectedTicket.priority)}
                      </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background p-4">
                    <p className="text-xs text-muted-foreground">Category</p>
                    <p className="mt-1 text-sm text-foreground">
                      {selectedTicket.category}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background p-4">
                    <p className="text-xs text-muted-foreground">Assignee</p>
                    <p className="mt-1 text-sm text-foreground">
                      {selectedTicket.assignee ?? "Unassigned"}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-border bg-background p-4">
                  <p className="text-xs text-muted-foreground">Internal notes</p>
                  <div className="mt-3 space-y-2">
                    {selectedTicket.internalNotes.length > 0 ? (
                      selectedTicket.internalNotes.map((note) => (
                        <div
                          key={note}
                          className="rounded-md bg-secondary/40 px-3 py-2 text-sm text-foreground"
                        >
                          {note}
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No notes yet.</p>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex min-h-[320px] items-center justify-center text-sm text-muted-foreground">
                No tickets found.
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
