"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Building2,
  Calendar,
  FileText,
  MessageSquare,
  Paperclip,
  Send,
  Ticket,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import type { AdminSupportTicketDetail } from "@/types/admin";

const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
};

interface AdminSupportDetailClientProps {
  ticket: AdminSupportTicketDetail;
}

const statusClasses = {
  open: "bg-primary/10 text-primary",
  reviewing: "bg-warning/10 text-warning",
  resolved: "bg-success/10 text-success",
  closed: "bg-muted text-muted-foreground",
};

const severityClasses = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-primary/10 text-primary",
  high: "bg-warning/10 text-warning",
  critical: "bg-destructive/10 text-destructive",
};

const senderClasses = {
  business: "bg-secondary text-foreground",
  support: "bg-primary/10 text-primary",
  system: "bg-muted text-muted-foreground",
};

export default function AdminSupportDetailClient({
  ticket,
}: AdminSupportDetailClientProps) {
  const t = useTranslations("AdminSupportDetail");
  const [status, setStatus] = useState(ticket.status);
  const [severity, setSeverity] = useState(ticket.severity);
  const [reply, setReply] = useState("");
  const [internalNote, setInternalNote] = useState("");

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={{ animate: { transition: { staggerChildren: 0.05 } } }}
    >
      <motion.div variants={fadeInUp}>
        <Button asChild variant="ghost" className="-ml-3 mb-2">
          <Link href="/admin/support">{t("actions.back")}</Link>
        </Button>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold text-foreground">
                {ticket.title}
              </h1>
              <Badge className={statusClasses[status]}>
                {t(`status.${status}`)}
              </Badge>
              <Badge className={severityClasses[severity]}>
                {t(`severity.${severity}`)}
              </Badge>
            </div>
            <p className="mt-1 text-muted-foreground">
              {ticket.id} - {ticket.business} - {ticket.updatedAt}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["open", "reviewing", "resolved", "closed"] as const).map((item) => (
              <button
                key={item}
                onClick={() => setStatus(item)}
                className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                  status === item
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:text-foreground"
                }`}
              >
                {t(`status.${item}`)}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <motion.div className="space-y-4" variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Ticket className="h-5 w-5 text-primary" />
                {t("thread.title")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {ticket.messages.map((message) => (
                <div
                  key={message.id}
                  className="rounded-xl border border-border bg-background p-4"
                >
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Badge className={senderClasses[message.sender]}>
                      {t(`sender.${message.sender}`)}
                    </Badge>
                    <span className="font-medium text-foreground">
                      {message.author}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {message.time}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-foreground">
                    {message.body}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t("reply.title")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  placeholder={t("reply.placeholder")}
                />
                <Button>
                  <Send className="mr-2 h-4 w-4" />
                  {t("reply.send")}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("notes.title")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={internalNote}
                  onChange={(event) => setInternalNote(event.target.value)}
                  placeholder={t("notes.placeholder")}
                />
                <Button variant="outline">
                  <FileText className="mr-2 h-4 w-4" />
                  {t("notes.add")}
                </Button>
              </CardContent>
            </Card>
          </div>
        </motion.div>

        <motion.aside className="space-y-4" variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("controls.severity")}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {(["low", "medium", "high", "critical"] as const).map((item) => (
                <button
                  key={item}
                  onClick={() => setSeverity(item)}
                  className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                    severity === item
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t(`severity.${item}`)}
                </button>
              ))}
            </CardContent>
          </Card>

          <SideCard
            icon={Building2}
            title={t("linked.business")}
            lines={[ticket.business, ticket.issueType]}
            href="/admin/businesses/business_123"
          />
          <SideCard
            icon={UserRound}
            title={t("linked.customer")}
            lines={[ticket.customer, ticket.reporter]}
          />
          <SideCard
            icon={MessageSquare}
            title={t("linked.conversation")}
            lines={[ticket.linkedConversation]}
            href={`/admin/conversations/${ticket.linkedConversation}`}
          />
          <SideCard
            icon={Calendar}
            title={t("linked.booking")}
            lines={[ticket.linkedBooking]}
            href={`/admin/bookings/${ticket.linkedBooking}`}
          />
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Paperclip className="h-4 w-4 text-primary" />
                {t("attachments.title")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {ticket.attachments.map((attachment) => (
                <div
                  key={attachment}
                  className="rounded-md border border-border px-3 py-2 text-sm text-muted-foreground"
                >
                  {attachment}
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.aside>
      </div>
    </motion.div>
  );
}

function SideCard({
  icon: Icon,
  title,
  lines,
  href,
}: {
  icon: LucideIcon;
  title: string;
  lines: string[];
  href?: string;
}) {
  const content = (
    <Card className={href ? "transition-colors hover:border-primary/40" : ""}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="h-4 w-4 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {lines.map((line) => (
          <p key={line} className="break-words text-sm text-muted-foreground">
            {line}
          </p>
        ))}
      </CardContent>
    </Card>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}
