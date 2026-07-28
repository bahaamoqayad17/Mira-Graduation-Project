"use client";

import { useMemo, useState, useTransition } from "react";
import type { KeyboardEvent } from "react";
import { motion } from "framer-motion";
import {
  Bot,
  BrainCircuit,
  Clock3,
  MessageSquare,
  Phone,
  Search,
  Send,
  TestTube2,
  UserRound,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import {
  sendAdminMiraCentralConversationMessage,
  sendAdminMiraCentralTestMessage,
  updateAdminMiraCentralConversationFlow,
  updateAdminMiraCentralConversationStatus,
} from "@/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useTranslations } from "next-intl";
import type {
  AdminMiraCentralAnalytics,
  AdminMiraCentralConversationRow,
  AdminMiraCentralPageData,
  MiraCentralFlow,
  MiraCentralConversationStatus,
} from "@/types/admin";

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

const flowBadgeClasses: Record<MiraCentralFlow, string> = {
  guest_marketplace: "bg-primary/10 text-primary",
  business_setup: "bg-success/10 text-success",
  support: "bg-warning/10 text-warning",
  provider_help: "bg-secondary text-secondary-foreground",
  unknown: "bg-muted text-muted-foreground",
};

const statusBadgeClasses: Record<MiraCentralConversationStatus, string> = {
  active: "bg-primary/10 text-primary",
  resolved: "bg-success/10 text-success",
  archived: "bg-muted text-muted-foreground",
};

const getFlowLabel = (
  t: ReturnType<typeof useTranslations>,
  flow: MiraCentralFlow,
) => t(`flow.${flow}`);

const summaryCards = (
  t: ReturnType<typeof useTranslations>,
  data: AdminMiraCentralPageData["summary"],
) => [
  {
    key: "conversations",
    label: t("metrics.totalConversations"),
    value: data.totalConversations.toLocaleString(),
    sublabel: t("metrics.activeConversations", {
      count: data.activeConversations,
    }),
    icon: MessageSquare,
  },
  {
    key: "messages",
    label: t("metrics.totalMessages"),
    value: data.totalMessages.toLocaleString(),
    sublabel: t("metrics.generatedAt", { time: data.generatedAt || "-" }),
    icon: Bot,
  },
  {
    key: "leads",
    label: t("metrics.totalLeads"),
    value: data.totalLeads.toLocaleString(),
    sublabel: t("metrics.qualifiedLeads", { count: data.qualifiedLeads }),
    icon: UserRound,
  },
  {
    key: "support",
    label: t("metrics.supportIntakes"),
    value: data.totalSupportIntakes.toLocaleString(),
    sublabel: t("metrics.recommendations", {
      count: data.recommendationReadyConversations,
    }),
    icon: BrainCircuit,
  },
];

type AdminMiraCentralClientProps = AdminMiraCentralPageData;

interface TestTurn {
  id: string;
  role: "admin" | "mira";
  message: string;
  meta?: string;
}

export default function AdminMiraCentralClient({
  summary,
  analytics,
  conversations,
}: AdminMiraCentralClientProps) {
  const t = useTranslations("AdminMiraCentral");
  const [searchQuery, setSearchQuery] = useState("");
  const [conversationRows, setConversationRows] = useState(conversations);
  const [statusFilter, setStatusFilter] =
    useState<MiraCentralConversationStatus | "all">("all");
  const [flowFilter, setFlowFilter] = useState<MiraCentralFlow | "all">("all");
  const [channelFilter, setChannelFilter] = useState<"all" | "sms" | "admin_test">("all");
  const [selectedConversationId, setSelectedConversationId] = useState(
    conversations[0]?.id ?? "",
  );
  const [phoneNumber, setPhoneNumber] = useState("+15551234567");
  const [displayName, setDisplayName] = useState("QA Tester");
  const [message, setMessage] = useState("");
  const [testSessionId, setTestSessionId] = useState("");
  const [testTurns, setTestTurns] = useState<TestTurn[]>([]);
  const [selectedStatus, setSelectedStatus] =
    useState<MiraCentralConversationStatus>("active");
  const [selectedFlow, setSelectedFlow] =
    useState<MiraCentralFlow>("guest_marketplace");
  const [isSending, startSending] = useTransition();
  const [isUpdating, startUpdating] = useTransition();

  const filteredConversations = useMemo(() => {
    return conversationRows.filter((conversation) => {
      const matchesSearch =
        !searchQuery ||
        conversation.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conversation.phoneNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conversation.lastMessagePreview
          .toLowerCase()
          .includes(searchQuery.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || conversation.status === statusFilter;
      const matchesFlow = flowFilter === "all" || conversation.flow === flowFilter;
      const matchesChannel =
        channelFilter === "all" || conversation.channel === channelFilter;

      return matchesSearch && matchesStatus && matchesFlow && matchesChannel;
    });
  }, [channelFilter, conversationRows, flowFilter, searchQuery, statusFilter]);

  const selectedConversation =
    filteredConversations.find((item) => item.id === selectedConversationId) ??
    conversationRows.find((item) => item.id === selectedConversationId) ??
    filteredConversations[0] ??
    conversationRows[0] ??
    null;

  const flowMax = Math.max(
    ...analytics.flowDistribution.map((item) => item.conversations),
    1,
  );

  const updateConversationRow = (
    conversationId: string,
    updates: Partial<AdminMiraCentralConversationRow>,
  ) => {
    setSelectedConversationId(conversationId);
    setConversationRows((current) =>
      current.map((item) =>
        item.id === conversationId ? { ...item, ...updates } : item,
      ),
    );
  };

  const handleSendTest = () => {
    const trimmedMessage = message.trim();
    if (!trimmedMessage) return;

    startSending(async () => {
      setTestTurns((prev) => [
        ...prev,
        {
          id: `${Date.now()}-admin`,
          role: "admin",
          message: trimmedMessage,
        },
      ]);

      setMessage("");

      const result = testSessionId
        ? await sendAdminMiraCentralConversationMessage(testSessionId, trimmedMessage)
        : await sendAdminMiraCentralTestMessage({
            message: trimmedMessage,
            phoneNumber: phoneNumber.trim() || undefined,
            displayName: displayName.trim() || undefined,
          });

      if (!("success" in result) || !result.success) {
        toast.error("error" in result ? result.error : t("errors.sendFailed"));
        return;
      }

      setTestSessionId(result.data.sessionId);
      setTestTurns((prev) => [
        ...prev,
        {
          id: `${Date.now()}-mira`,
          role: "mira",
          message: result.data.message,
          meta: `${result.data.flow} - ${result.data.trace.agent}`,
        },
      ]);
      setConversationRows((current) => {
        const nextRow: AdminMiraCentralConversationRow = {
          id: result.data.sessionId,
          phoneNumber: phoneNumber.trim() || "No phone",
          displayName: displayName.trim() || "Admin tester",
          channel: result.data.channel,
          status: "active",
          flow: (result.data.flow as MiraCentralFlow) || "unknown",
          currentAgent: result.data.trace.agent || "central_manager",
          source: "admin_dashboard",
          messageCount: testSessionId ? 0 : 2,
          lastMessageAt: new Date().toLocaleString(),
          lastMessagePreview: result.data.message,
          createdAt: new Date().toLocaleString(),
          updatedAt: new Date().toLocaleString(),
        };

        const existingIndex = current.findIndex(
          (item) => item.id === result.data.sessionId,
        );

        if (existingIndex === -1) {
          return [nextRow, ...current];
        }

        return current.map((item) =>
          item.id === result.data.sessionId
            ? {
                ...item,
                ...nextRow,
                messageCount: item.messageCount + 2,
              }
            : item,
        );
      });
      setSelectedConversationId(result.data.sessionId);
      setSelectedStatus("active");
      setSelectedFlow(
        (result.data.flow as MiraCentralFlow) || "unknown",
      );
      toast.success(t("actions.sent"));
    });
  };

  const handleComposerKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    if (!isSending && message.trim()) {
      handleSendTest();
    }
  };

  const handleStatusUpdate = () => {
    if (!selectedConversation) return;

    startUpdating(async () => {
      const result = await updateAdminMiraCentralConversationStatus(
        selectedConversation.id,
        selectedStatus,
      );

      if (!("success" in result) || !result.success) {
        toast.error("error" in result ? result.error : t("errors.statusFailed"));
        return;
      }

      updateConversationRow(selectedConversation.id, {
        status: result.data.status,
        flow: result.data.flow,
        currentAgent: result.data.currentAgent,
        updatedAt: result.data.updatedAt,
        lastMessageAt: result.data.lastMessageAt,
        lastMessagePreview: result.data.lastMessagePreview,
      });
      toast.success(t("actions.statusUpdated"));
    });
  };

  const handleFlowUpdate = () => {
    if (!selectedConversation) return;

    startUpdating(async () => {
      const result = await updateAdminMiraCentralConversationFlow(
        selectedConversation.id,
        selectedFlow,
      );

      if (!("success" in result) || !result.success) {
        toast.error("error" in result ? result.error : t("errors.flowFailed"));
        return;
      }

      updateConversationRow(selectedConversation.id, {
        status: result.data.status,
        flow: result.data.flow,
        currentAgent: result.data.currentAgent,
        updatedAt: result.data.updatedAt,
        lastMessageAt: result.data.lastMessageAt,
        lastMessagePreview: result.data.lastMessagePreview,
      });
      toast.success(t("actions.flowUpdated"));
    });
  };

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
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        variants={staggerContainer}
      >
        {summaryCards(t, summary).map((card) => (
          <motion.div key={card.key} variants={fadeInUp}>
            <Card className="transition-colors hover:border-primary/30">
              <CardContent className="p-4">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-accent/10">
                  <card.icon className="h-4 w-4 text-primary" />
                </div>
                <p className="text-2xl font-semibold text-foreground">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {card.label}
                </p>
                <p className="mt-2 text-xs text-primary">{card.sublabel}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <motion.div variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("test.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm text-muted-foreground">
                    {t("test.phoneNumber")}
                  </label>
                  <Input
                    value={phoneNumber}
                    onChange={(event) => setPhoneNumber(event.target.value)}
                    placeholder="+15551234567"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm text-muted-foreground">
                    {t("test.displayName")}
                  </label>
                  <Input
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    placeholder="QA Tester"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-border bg-secondary/20">
                <div className="border-b border-border px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {t("test.consoleTitle")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {testSessionId
                          ? t("test.sessionId", { id: testSessionId })
                          : t("test.newSession")}
                      </p>
                    </div>
                    <Badge className="bg-primary/10 text-primary">
                      <TestTube2 className="mr-1 h-3 w-3" />
                      {t("test.badge")}
                    </Badge>
                  </div>
                </div>

                <div className="max-h-[360px] space-y-3 overflow-y-auto px-4 py-4">
                  {testTurns.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
                      <p className="text-sm text-muted-foreground">
                        {t("test.empty")}
                      </p>
                    </div>
                  ) : (
                    testTurns.map((turn) => (
                      <div
                        key={turn.id}
                        className={`flex ${
                          turn.role === "admin" ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                            turn.role === "admin"
                              ? "rounded-br-md bg-primary text-primary-foreground"
                              : "rounded-bl-md border border-border bg-background text-foreground"
                          }`}
                        >
                          <p>{turn.message}</p>
                          {turn.meta ? (
                            <p className="mt-2 text-[11px] opacity-70">{turn.meta}</p>
                          ) : null}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="border-t border-border px-4 py-4">
                  <div className="space-y-3">
                    <Textarea
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      onKeyDown={handleComposerKeyDown}
                      placeholder={t("test.placeholder")}
                      className="min-h-[110px] resize-none"
                    />
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs text-muted-foreground">
                        {t("test.helper")}
                      </p>
                      <Button
                        onClick={handleSendTest}
                        disabled={isSending || !message.trim()}
                        className="gap-2"
                      >
                        <Send className="h-4 w-4" />
                        {isSending ? t("actions.sending") : t("actions.send")}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div className="space-y-6" variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("analytics.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-secondary/40 p-4">
                  <p className="text-xs text-muted-foreground">
                    {t("analytics.leadCaptureRate")}
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-foreground">
                    {analytics.leadCaptureRate.toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-lg bg-secondary/40 p-4">
                  <p className="text-xs text-muted-foreground">
                    {t("analytics.recommendationRate")}
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-foreground">
                    {analytics.recommendationRate.toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-lg bg-secondary/40 p-4">
                  <p className="text-xs text-muted-foreground">
                    {t("analytics.averageLatency")}
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-foreground">
                    {analytics.averageLatencyMs.toLocaleString()} ms
                  </p>
                </div>
                <div className="rounded-lg bg-secondary/40 p-4">
                  <p className="text-xs text-muted-foreground">
                    {t("analytics.averageCost")}
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-foreground">
                    ${analytics.averageCostUsd.toFixed(3)}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {analytics.flowDistribution.map((item) => (
                  <div key={item.flow}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-foreground">
                        {getFlowLabel(t, item.flow)}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {item.conversations.toLocaleString()}
                      </span>
                    </div>
                    <Progress
                      value={(item.conversations / flowMax) * 100}
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("review.title")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder={t("review.search")}
                    className="pl-9"
                  />
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                  <Select
                    value={statusFilter}
                    onValueChange={(value) =>
                      setStatusFilter(value as MiraCentralConversationStatus | "all")
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("filters.status")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("filters.allStatuses")}</SelectItem>
                      <SelectItem value="active">{t("status.active")}</SelectItem>
                      <SelectItem value="resolved">{t("status.resolved")}</SelectItem>
                      <SelectItem value="archived">{t("status.archived")}</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select
                    value={flowFilter}
                    onValueChange={(value) =>
                      setFlowFilter(value as MiraCentralFlow | "all")
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("filters.flow")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("filters.allFlows")}</SelectItem>
                      <SelectItem value="guest_marketplace">
                        {t("flow.guest_marketplace")}
                      </SelectItem>
                      <SelectItem value="business_setup">
                        {t("flow.business_setup")}
                      </SelectItem>
                      <SelectItem value="support">{t("flow.support")}</SelectItem>
                      <SelectItem value="provider_help">
                        {t("flow.provider_help")}
                      </SelectItem>
                      <SelectItem value="unknown">{t("flow.unknown")}</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select
                    value={channelFilter}
                    onValueChange={(value) =>
                      setChannelFilter(value as "all" | "sms" | "admin_test")
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("filters.channel")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("filters.allChannels")}</SelectItem>
                      <SelectItem value="admin_test">{t("channel.admin_test")}</SelectItem>
                      <SelectItem value="sms">{t("channel.sms")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="max-h-[380px] space-y-3 overflow-y-auto">
                {filteredConversations.map((conversation) => (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => {
                      setSelectedConversationId(conversation.id);
                      setSelectedStatus(conversation.status);
                      setSelectedFlow(conversation.flow);
                    }}
                    className={`w-full rounded-xl border p-4 text-left transition-all ${
                      selectedConversation?.id === conversation.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/30 hover:bg-secondary/20"
                    }`}
                  >
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {conversation.displayName}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {conversation.phoneNumber}
                        </p>
                      </div>
                      <Badge className={statusBadgeClasses[conversation.status]}>
                        {t(`status.${conversation.status}`)}
                      </Badge>
                    </div>

                    <div className="mb-3 flex flex-wrap gap-2">
                      <Badge className={flowBadgeClasses[conversation.flow]}>
                        {getFlowLabel(t, conversation.flow)}
                      </Badge>
                      <Badge variant="outline">{t(`channel.${conversation.channel}`)}</Badge>
                    </div>

                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {conversation.lastMessagePreview}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                      <span>{conversation.currentAgent}</span>
                      <span>{conversation.lastMessageAt}</span>
                    </div>
                  </button>
                ))}
              </div>

              {selectedConversation ? (
                <div className="rounded-xl border border-border bg-secondary/20 p-4">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {selectedConversation.displayName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {selectedConversation.id}
                      </p>
                    </div>
                    <Link
                      href={`/admin/mira-central/${selectedConversation.id}`}
                      className="text-sm text-primary hover:underline"
                    >
                      {t("review.openDetail")}
                    </Link>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <Select
                      value={selectedStatus}
                      onValueChange={(value) =>
                        setSelectedStatus(value as MiraCentralConversationStatus)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">{t("status.active")}</SelectItem>
                        <SelectItem value="resolved">{t("status.resolved")}</SelectItem>
                        <SelectItem value="archived">{t("status.archived")}</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select
                      value={selectedFlow}
                      onValueChange={(value) =>
                        setSelectedFlow(value as MiraCentralFlow)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="guest_marketplace">
                          {t("flow.guest_marketplace")}
                        </SelectItem>
                        <SelectItem value="business_setup">
                          {t("flow.business_setup")}
                        </SelectItem>
                        <SelectItem value="support">{t("flow.support")}</SelectItem>
                        <SelectItem value="provider_help">
                          {t("flow.provider_help")}
                        </SelectItem>
                        <SelectItem value="unknown">{t("flow.unknown")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="mt-3 flex gap-3">
                    <Button
                      variant="outline"
                      className="gap-2"
                      disabled={isUpdating}
                      onClick={handleStatusUpdate}
                    >
                      <Clock3 className="h-4 w-4" />
                      {t("actions.updateStatus")}
                    </Button>
                    <Button
                      className="gap-2"
                      disabled={isUpdating}
                      onClick={handleFlowUpdate}
                    >
                      <Wand2 className="h-4 w-4" />
                      {t("actions.overrideFlow")}
                    </Button>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
