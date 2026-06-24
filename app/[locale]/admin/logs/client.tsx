"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Download, Info, Shield, User, XCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AdminAuditLogRow } from "@/types/admin";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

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

interface AdminLogsClientProps {
  initialLogs: AdminAuditLogRow[];
}

const severityClasses = {
  info: "bg-primary/10 text-primary",
  warning: "bg-warning/10 text-warning",
  critical: "bg-destructive/10 text-destructive",
};

export default function AdminLogsClient({ initialLogs }: AdminLogsClientProps) {
  const t = useTranslations("AdminLogs");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLog, setSelectedLog] = useState<AdminAuditLogRow | null>(null);

  const filteredLogs = useMemo(() => {
    return initialLogs.filter((log) =>
      `${log.action} ${log.details} ${log.actor.name} ${log.resource}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase()),
    );
  }, [initialLogs, searchQuery]);

  return (
    <>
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
            <h1 className="text-2xl font-semibold text-foreground">{t("title")}</h1>
            <p className="text-muted-foreground">{t("subtitle")}</p>
          </div>
          <Button variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        </motion.div>

        <motion.div variants={fadeInUp}>
          <div className="relative max-w-md">
            <Input
              placeholder={t("filters.searchPlaceholder")}
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>
        </motion.div>

        <motion.div variants={fadeInUp}>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[980px]">
              <thead>
                <tr className="bg-gradient-to-r from-primary/5 to-transparent">
                  <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                    Timestamp
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                    {t("table.columns.actor")}
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                    Action
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                    Resource
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                    Severity
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredLogs.map((log, index) => (
                  <motion.tr
                    key={log.id}
                    className="cursor-pointer transition-colors hover:bg-muted/40"
                    onClick={() => setSelectedLog(log)}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <td className="px-5 py-4 text-sm text-muted-foreground">
                      {log.timestamp}
                    </td>
                    <td className="px-5 py-4">
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {log.actor.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {log.actor.email}
                        </p>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-foreground">{log.action}</td>
                    <td className="px-5 py-4 text-sm text-foreground">{log.resource}</td>
                    <td className="px-5 py-4">
                      <Badge className={severityClasses[log.severity]}>
                        {log.severity}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-right text-sm text-muted-foreground">
                      {log.details}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </motion.div>

      <Sheet open={Boolean(selectedLog)} onOpenChange={() => setSelectedLog(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          {selectedLog && (
            <>
              <SheetHeader>
                <SheetTitle>{selectedLog.action}</SheetTitle>
                <SheetDescription>{selectedLog.timestamp}</SheetDescription>
              </SheetHeader>
              <div className="mt-6 space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <InfoCard icon={User} label="Actor" value={selectedLog.actor.name} />
                  <InfoCard icon={Shield} label="Type" value={selectedLog.actor.type} />
                  <InfoCard icon={Info} label="Resource" value={selectedLog.resource} />
                  <InfoCard icon={XCircle} label="IP" value={selectedLog.ipAddress} />
                </div>

                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="text-sm font-medium text-foreground">Details</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {selectedLog.details}
                  </p>
                  {selectedLog.target?.href && (
                    <Link
                      href={selectedLog.target.href}
                      className="mt-3 inline-flex text-sm text-primary hover:underline"
                    >
                      {selectedLog.target.label}
                    </Link>
                  )}
                </div>

                {selectedLog.metadata && (
                  <JsonBlock title="Metadata" value={selectedLog.metadata} />
                )}
                {selectedLog.before && <JsonBlock title="Before" value={selectedLog.before} />}
                {selectedLog.after && <JsonBlock title="After" value={selectedLog.after} />}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

function InfoCard({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        <Icon className="h-4 w-4 text-primary" />
        {label}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{value}</p>
    </div>
  );
}

function JsonBlock({
  title,
  value,
}: {
  title: string;
  value: Record<string, unknown>;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <pre className="mt-3 overflow-x-auto rounded-lg bg-secondary/40 p-4 text-xs text-foreground">
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}
