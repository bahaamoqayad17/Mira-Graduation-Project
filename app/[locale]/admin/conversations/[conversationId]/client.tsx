"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Bot,
  Building2,
  Calendar,
  CheckCircle2,
  MessageSquare,
  Send,
  Ticket,
  UserRound,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import type { AdminConversationDetail } from "@/types/admin";

const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
};

interface AdminConversationDetailClientProps {
  conversation: AdminConversationDetail;
}

const statusClasses = {
  resolved: "bg-success/10 text-success",
  escalated: "bg-warning/10 text-warning",
  failed: "bg-destructive/10 text-destructive",
  active: "bg-primary/10 text-primary",
};

const senderClasses = {
  customer: "bg-secondary text-foreground",
  mira: "bg-primary/10 text-primary",
  system: "bg-muted text-muted-foreground",
};

const getStatusLabel = (
  t: ReturnType<typeof useTranslations>,
  status: AdminConversationDetail["status"],
) => {
  if (status === "failed") return "Failed";
  return t(`status.${status}`);
};

export default function AdminConversationDetailClient({
  conversation,
}: AdminConversationDetailClientProps) {
  const t = useTranslations("AdminConversationDetail");
  const [reviewStatus, setReviewStatus] = useState("unreviewed");
  const [note, setNote] = useState("");

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={{ animate: { transition: { staggerChildren: 0.05 } } }}
    >
      <motion.div variants={fadeInUp}>
        <Button asChild variant="ghost" className="-ml-3 mb-2">
          <Link href="/admin/conversations">{t("actions.back")}</Link>
        </Button>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold text-foreground">
                {conversation.id}
              </h1>
              <Badge className={statusClasses[conversation.status]}>
                {getStatusLabel(t, conversation.status)}
              </Badge>
              {conversation.aiResolved && (
                <Badge className="bg-success/10 text-success">
                  {t("badges.aiResolved")}
                </Badge>
              )}
              {conversation.escalated && (
                <Badge className="bg-warning/10 text-warning">
                  {t("badges.escalated")}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-muted-foreground">
              {conversation.business} - {conversation.customer} -{" "}
              {conversation.lastActivity}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {["unreviewed", "reviewed", "needs_follow_up"].map((status) => (
              <button
                key={status}
                onClick={() => setReviewStatus(status)}
                className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                  reviewStatus === status
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:text-foreground"
                }`}
              >
                {t(`review.${status}`)}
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
                <MessageSquare className="h-5 w-5 text-primary" />
                {t("thread.title")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {conversation.messages.map((message) => (
                <div
                  key={message.id}
                  className={`rounded-xl border border-border p-4 ${
                    message.sender === "customer"
                      ? "bg-secondary/50"
                      : "bg-background"
                  }`}
                >
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Badge className={senderClasses[message.sender]}>
                      {t(`sender.${message.sender}`)}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {message.time}
                    </span>
                    {message.aiCost && (
                      <span className="text-xs text-muted-foreground">
                        {message.aiCost}
                      </span>
                    )}
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-foreground">
                    {message.body}
                  </p>
                  {message.toolCalls && message.toolCalls.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {message.toolCalls.map((tool) => (
                        <Badge key={tool} variant="outline" className="gap-1">
                          <Wrench className="h-3 w-3" />
                          {tool}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("notes.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder={t("notes.placeholder")}
              />
              <Button>
                <Send className="mr-2 h-4 w-4" />
                {t("notes.add")}
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        <motion.aside className="space-y-4" variants={fadeInUp}>
          <SideCard
            icon={Building2}
            title={t("context.business")}
            lines={[conversation.business, conversation.channel]}
          />
          <SideCard
            icon={UserRound}
            title={t("context.customer")}
            lines={[conversation.customer, conversation.phone]}
          />
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-primary" />
                {t("ai.title")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Metric label={t("ai.cost")} value={conversation.ai.totalCost} />
              <Metric label={t("ai.tokens")} value={conversation.ai.totalTokens} />
              <Metric label={t("ai.modelCalls")} value={String(conversation.ai.modelCalls)} />
              <Metric label={t("ai.toolCalls")} value={String(conversation.ai.toolCalls)} />
              <Metric label={t("ai.responseTime")} value={conversation.ai.averageResponseTime} />
              <div className="flex flex-wrap gap-2">
                {conversation.ai.models.map((model) => (
                  <Badge key={model} variant="outline">
                    {model}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
          {conversation.booking && (
            <SideCard
              icon={Calendar}
              title={t("context.booking")}
              lines={[
                conversation.booking.id,
                conversation.booking.service,
                conversation.booking.time,
                conversation.booking.status,
              ]}
              href={`/admin/bookings/${conversation.booking.id}`}
            />
          )}
          {conversation.supportTicket && (
            <SideCard
              icon={Ticket}
              title={t("context.support")}
              lines={[
                conversation.supportTicket.id,
                conversation.supportTicket.title,
                conversation.supportTicket.severity,
              ]}
              href={`/admin/support/${conversation.supportTicket.id}`}
            />
          )}
          <SideCard
            icon={conversation.ai.fallbackUsed ? AlertTriangle : CheckCircle2}
            title={t("context.quality")}
            lines={[
              t("fields.intent", { intent: conversation.intent }),
              conversation.ai.fallbackUsed
                ? t("fields.fallbackUsed")
                : t("fields.noFallback"),
            ]}
          />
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

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value}</span>
    </div>
  );
}
