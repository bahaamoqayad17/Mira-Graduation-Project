"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Bot, Clock, Search, User } from "lucide-react";
import type { AdminConversationRow } from "@/types/admin";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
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

interface AdminConversationsClientProps {
  initialConversations: AdminConversationRow[];
}

const statusClasses: Record<AdminConversationRow["status"], string> = {
  resolved: "bg-success/10 text-success",
  escalated: "bg-warning/10 text-warning",
  failed: "bg-destructive/10 text-destructive",
  active: "bg-primary/10 text-primary",
};

const reviewClasses: Record<AdminConversationRow["reviewStatus"], string> = {
  unreviewed: "bg-muted text-muted-foreground",
  reviewed: "bg-success/10 text-success",
  needs_follow_up: "bg-warning/10 text-warning",
};

const getStatusLabel = (
  t: ReturnType<typeof useTranslations>,
  status: AdminConversationRow["status"],
) => {
  if (status === "failed") return "Failed";
  return t(`status.${status}`);
};

const getIntentLabel = (
  t: ReturnType<typeof useTranslations>,
  intent: string,
) => {
  try {
    return t(`intent.${intent}`);
  } catch {
    return intent;
  }
};

export default function AdminConversationsClient({
  initialConversations,
}: AdminConversationsClientProps) {
  const t = useTranslations("AdminConversations");
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState(initialConversations[0]?.id ?? "");

  const filteredConversations = useMemo(() => {
    return initialConversations.filter((conversation) => {
      const matchesSearch =
        conversation.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conversation.business.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conversation.lastMessage.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesFilter =
        filter === "all" ||
        (filter === "escalated" && conversation.escalated) ||
        (filter === "errors" && conversation.status === "failed") ||
        (filter === "active" && conversation.status === "active");

      return matchesSearch && matchesFilter;
    });
  }, [filter, initialConversations, searchQuery]);

  const selectedConversation =
    filteredConversations.find((conversation) => conversation.id === selectedId) ??
    filteredConversations[0] ??
    null;

  return (
    <motion.div
      className="space-y-6"
      initial="initial"
      animate="animate"
      variants={staggerContainer}
    >
      <motion.div variants={fadeInUp}>
        <h1 className="text-2xl font-medium text-foreground">{t("title")}</h1>
        <p className="mt-1 text-muted-foreground">{t("subtitle")}</p>
      </motion.div>

      <motion.div
        className="grid gap-4 md:grid-cols-4"
        variants={staggerContainer}
      >
        {[
          {
            label: t("list.filters.all"),
            value: initialConversations.length,
          },
          {
            label: t("list.filters.escalated"),
            value: initialConversations.filter((item) => item.escalated).length,
          },
          {
            label: t("list.filters.errors"),
            value: initialConversations.filter((item) => item.status === "failed").length,
          },
          {
            label: t("list.filters.active"),
            value: initialConversations.filter((item) => item.status === "active").length,
          },
        ].map((stat) => (
          <motion.div key={stat.label} variants={fadeInUp}>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {stat.value}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        className="flex h-[calc(100vh-14rem)] rounded-xl border border-border overflow-hidden bg-card"
        variants={fadeInUp}
      >
        <div className="flex w-96 flex-col border-r border-border">
          <div className="space-y-3 border-b border-border bg-gradient-to-b from-primary/5 to-transparent p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("list.search")}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="pl-9 h-9"
              />
            </div>
            <div className="flex gap-2">
              {[
                { key: "all", label: t("list.filters.all") },
                { key: "escalated", label: t("list.filters.escalated") },
                { key: "errors", label: t("list.filters.errors") },
                { key: "active", label: t("list.filters.active") },
              ].map((item) => (
                <button
                  key={item.key}
                  onClick={() => setFilter(item.key)}
                  className={`rounded-md px-3 py-1.5 text-xs transition-all ${
                    filter === item.key
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {filteredConversations.map((conversation, index) => (
              <motion.button
                key={conversation.id}
                onClick={() => setSelectedId(conversation.id)}
                className={`w-full border-b border-border px-4 py-4 text-left transition-all hover:bg-secondary/50 ${
                  selectedConversation?.id === conversation.id
                    ? "border-l-2 border-l-primary bg-gradient-to-r from-primary/10 to-transparent"
                    : ""
                }`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.04 }}
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {conversation.escalated && (
                      <AlertTriangle className="h-3 w-3 text-warning" />
                    )}
                    <span className="text-sm font-medium text-foreground">
                      {conversation.customer}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {conversation.time}
                  </span>
                </div>
                <p className="mb-2 text-xs text-primary">{conversation.business}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {conversation.lastMessage}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Badge className={statusClasses[conversation.status]}>
                    {getStatusLabel(t, conversation.status)}
                  </Badge>
                  <Badge className={reviewClasses[conversation.reviewStatus]}>
                            {t(`review.${conversation.reviewStatus}`)}
                          </Badge>
                  {conversation.aiHandled && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Bot size={12} />
                      {t("list.aiLabel")}
                    </span>
                  )}
                </div>
              </motion.button>
            ))}
          </div>
        </div>

        <div className="flex flex-1 flex-col">
          {selectedConversation ? (
            <>
              <div className="flex h-20 items-center justify-between border-b border-border bg-gradient-to-r from-primary/5 to-transparent px-6">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-medium text-foreground">
                      {selectedConversation.customer}
                    </h2>
                    {selectedConversation.escalated && (
                      <Badge className="bg-warning/10 text-warning">
                        {t("detail.escalatedBadge")}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {selectedConversation.business} - {selectedConversation.phone}
                  </p>
                </div>
                <Link
                  href={`/admin/conversations/${selectedConversation.id}`}
                  className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  {t("detail.openDetail")}
                </Link>
              </div>

              <div className="grid flex-1 gap-4 p-6 lg:grid-cols-2">
                <Card>
                  <CardContent className="space-y-4 p-5">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-primary" />
                      <h3 className="font-medium text-foreground">Summary</h3>
                    </div>
                    <div className="space-y-3 text-sm">
                      <div>
                        <p className="text-muted-foreground">Last message</p>
                        <p className="mt-1 text-foreground">
                          {selectedConversation.lastMessage}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-muted-foreground">Intent</p>
                          <p className="mt-1 text-foreground">
                            {getIntentLabel(t, selectedConversation.intent)}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">AI cost</p>
                          <p className="mt-1 text-foreground">
                            {selectedConversation.aiCost}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Status</p>
                          <p className="mt-1 text-foreground">
                            {getStatusLabel(t, selectedConversation.status)}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Review</p>
                          <p className="mt-1 text-foreground">
                            {t(`review.${selectedConversation.reviewStatus}`)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-4 p-5">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-primary" />
                      <h3 className="font-medium text-foreground">Investigation</h3>
                    </div>
                    <div className="space-y-3 text-sm">
                      <div className="rounded-lg border border-border bg-background p-4">
                        <p className="text-muted-foreground">Routing</p>
                        <p className="mt-1 text-foreground">
                          {selectedConversation.escalated
                            ? t("detail.escalatedBadge")
                            : t("detail.readonly")}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border bg-background p-4">
                        <p className="text-muted-foreground">Booking outcome</p>
                        <p className="mt-1 text-foreground">
                          {selectedConversation.bookingCreated ? "Created" : "Not created"}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border bg-background p-4">
                        <p className="text-muted-foreground">Phone</p>
                        <p className="mt-1 text-foreground">
                          {selectedConversation.phone || "-"}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
              No conversations found.
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
