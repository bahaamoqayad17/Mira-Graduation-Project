"use client";

import { useState, useTransition } from "react";
import type { KeyboardEvent } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Bot,
  Clock3,
  Cpu,
  Database,
  Send,
  Sparkles,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import {
  sendAdminMiraCentralConversationMessage,
  updateAdminMiraCentralConversationFlow,
  updateAdminMiraCentralConversationStatus,
} from "@/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  AdminMiraCentralConversationDetail,
  MiraCentralConversationStatus,
  MiraCentralFlow,
} from "@/types/admin";

const fadeInUp = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] },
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

interface AdminMiraCentralConversationDetailClientProps {
  conversation: AdminMiraCentralConversationDetail;
}

export default function AdminMiraCentralConversationDetailClient({
  conversation: initialConversation,
}: AdminMiraCentralConversationDetailClientProps) {
  const t = useTranslations("AdminMiraCentral");
  const [conversation, setConversation] = useState(initialConversation);
  const [draftMessage, setDraftMessage] = useState("");
  const [selectedStatus, setSelectedStatus] =
    useState<MiraCentralConversationStatus>(initialConversation.status);
  const [selectedFlow, setSelectedFlow] =
    useState<MiraCentralFlow>(initialConversation.flow);
  const [isPending, startTransition] = useTransition();

  const applyConversation = (next: AdminMiraCentralConversationDetail) => {
    setConversation(next);
    setSelectedStatus(next.status);
    setSelectedFlow(next.flow);
  };

  const handleSendMessage = () => {
    const trimmedMessage = draftMessage.trim();
    if (!trimmedMessage) return;

    startTransition(async () => {
      const result = await sendAdminMiraCentralConversationMessage(
        conversation.id,
        trimmedMessage,
      );

      if (!("success" in result) || !result.success) {
        toast.error("error" in result ? result.error : t("errors.sendFailed"));
        return;
      }

      setConversation((current) => ({
        ...current,
        messages: [
          ...current.messages,
          {
            id: `${Date.now()}-admin`,
            direction: "inbound",
            senderKind: "admin",
            senderLabel: "Admin",
            content: trimmedMessage,
            responseKey: "",
            meta: null,
            aiUsage: null,
            toolCalls: [],
            createdAt: new Date().toLocaleString(),
          },
          {
            id: `${Date.now()}-mira`,
            direction: "outbound",
            senderKind: "mira",
            senderLabel: "MIRA Central",
            content: result.data.message,
            responseKey: result.data.responseKey,
            meta: result.data.trace,
            aiUsage: null,
            toolCalls: [],
            createdAt: new Date().toLocaleString(),
          },
        ],
        flow: (result.data.flow as MiraCentralFlow) || current.flow,
        currentAgent: result.data.trace.agent || current.currentAgent,
        lastMessagePreview: result.data.message,
        updatedAt: new Date().toLocaleString(),
      }));
      setDraftMessage("");
      toast.success(t("actions.sent"));
    });
  };

  const handleComposerKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    if (!isPending && draftMessage.trim()) {
      handleSendMessage();
    }
  };

  const handleStatusUpdate = () => {
    startTransition(async () => {
      const result = await updateAdminMiraCentralConversationStatus(
        conversation.id,
        selectedStatus,
      );

      if (!("success" in result) || !result.success) {
        toast.error("error" in result ? result.error : t("errors.statusFailed"));
        return;
      }

      applyConversation(result.data);
      toast.success(t("actions.statusUpdated"));
    });
  };

  const handleFlowUpdate = () => {
    startTransition(async () => {
      const result = await updateAdminMiraCentralConversationFlow(
        conversation.id,
        selectedFlow,
      );

      if (!("success" in result) || !result.success) {
        toast.error("error" in result ? result.error : t("errors.flowFailed"));
        return;
      }

      applyConversation(result.data);
      toast.success(t("actions.flowUpdated"));
    });
  };

  return (
    <motion.div className="space-y-6" initial="initial" animate="animate">
      <motion.div variants={fadeInUp}>
        <div className="mb-3">
          <Link
            href="/admin/mira-central"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("detail.back")}
          </Link>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-medium text-foreground">
              {conversation.displayName}
            </h1>
            <p className="mt-1 text-muted-foreground">
              {conversation.phoneNumber} - {conversation.currentAgent}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge className={statusBadgeClasses[conversation.status]}>
              {t(`status.${conversation.status}`)}
            </Badge>
            <Badge className={flowBadgeClasses[conversation.flow]}>
              {t(`flow.${conversation.flow}`)}
            </Badge>
            <Badge variant="outline">{t(`channel.${conversation.channel}`)}</Badge>
          </div>
        </div>
      </motion.div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <motion.div variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("detail.transcript")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="max-h-[560px] space-y-3 overflow-y-auto pr-1">
                {conversation.messages.map((message) => {
                  const isInbound = message.direction === "inbound";
                  return (
                    <div
                      key={message.id}
                      className={`flex ${isInbound ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm ${
                          isInbound
                            ? "rounded-br-md bg-primary text-primary-foreground"
                            : "rounded-bl-md border border-border bg-secondary/20 text-foreground"
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-3 text-[11px] opacity-70">
                          <span>{message.senderLabel}</span>
                          <span>{message.createdAt}</span>
                        </div>
                        <p className="whitespace-pre-line">{message.content}</p>
                        {message.responseKey ? (
                          <p className="mt-2 text-[11px] opacity-70">
                            {message.responseKey}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3 border-t border-border pt-4">
                <Textarea
                  value={draftMessage}
                  onChange={(event) => setDraftMessage(event.target.value)}
                  onKeyDown={handleComposerKeyDown}
                  placeholder={t("detail.replyPlaceholder")}
                  className="min-h-[120px] resize-none"
                />
                <div className="flex justify-end">
                  <Button
                    onClick={handleSendMessage}
                    disabled={isPending || !draftMessage.trim()}
                    className="gap-2"
                  >
                    <Send className="h-4 w-4" />
                    {isPending ? t("actions.sending") : t("actions.send")}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div className="space-y-6" variants={fadeInUp}>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("detail.controls")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">
                  {t("filters.status")}
                </label>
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
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  disabled={isPending}
                  onClick={handleStatusUpdate}
                >
                  <Clock3 className="h-4 w-4" />
                  {t("actions.updateStatus")}
                </Button>
              </div>

              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">
                  {t("filters.flow")}
                </label>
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
                <Button
                  className="w-full gap-2"
                  disabled={isPending}
                  onClick={handleFlowUpdate}
                >
                  <Wand2 className="h-4 w-4" />
                  {t("actions.overrideFlow")}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("detail.debugSummary")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-secondary/30 p-4">
                  <div className="mb-2 flex items-center gap-2 text-muted-foreground">
                    <Bot className="h-4 w-4" />
                    <span className="text-xs">{t("detail.aiResponses")}</span>
                  </div>
                  <p className="text-xl font-semibold text-foreground">
                    {conversation.debugSummary.aiResponses}
                  </p>
                </div>
                <div className="rounded-lg bg-secondary/30 p-4">
                  <div className="mb-2 flex items-center gap-2 text-muted-foreground">
                    <Cpu className="h-4 w-4" />
                    <span className="text-xs">{t("detail.totalTokens")}</span>
                  </div>
                  <p className="text-xl font-semibold text-foreground">
                    {conversation.debugSummary.totalTokens.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg bg-secondary/30 p-4">
                  <div className="mb-2 flex items-center gap-2 text-muted-foreground">
                    <Sparkles className="h-4 w-4" />
                    <span className="text-xs">{t("detail.estimatedCost")}</span>
                  </div>
                  <p className="text-xl font-semibold text-foreground">
                    ${conversation.debugSummary.estimatedCostUsd.toFixed(3)}
                  </p>
                </div>
                <div className="rounded-lg bg-secondary/30 p-4">
                  <div className="mb-2 flex items-center gap-2 text-muted-foreground">
                    <Clock3 className="h-4 w-4" />
                    <span className="text-xs">{t("detail.averageLatency")}</span>
                  </div>
                  <p className="text-xl font-semibold text-foreground">
                    {conversation.debugSummary.averageDurationMs.toLocaleString()} ms
                  </p>
                </div>
              </div>

              <div className="space-y-3 rounded-lg border border-border p-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {t("detail.models")}
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    {conversation.debugSummary.modelsUsed.join(", ") || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {t("detail.agents")}
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    {conversation.debugSummary.agentsUsed.join(", ") || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {t("detail.aiState")}
                  </p>
                  <div className="mt-2 rounded-md bg-secondary/40 p-3 text-xs text-foreground">
                    <pre className="overflow-x-auto whitespace-pre-wrap">
                      {JSON.stringify(conversation.aiState ?? {}, null, 2)}
                    </pre>
                  </div>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {t("detail.lastAiStatus")}
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    {conversation.debugSummary.lastAiStatus || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {t("detail.lastAiFinishedAt")}
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    {conversation.debugSummary.lastAiFinishedAt || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {t("detail.routing")}
                  </p>
                  <div className="mt-1 space-y-1 text-sm text-foreground">
                    <p>
                      {t("detail.selectedBusinessId")}:{" "}
                      {conversation.selectedBusinessId || "-"}
                    </p>
                    <p>
                      {t("detail.selectedProviderId")}:{" "}
                      {conversation.selectedProviderId || "-"}
                    </p>
                    <p>
                      {t("detail.handoffTarget")}: {conversation.handoffTarget || "-"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Database className="h-3.5 w-3.5" />
                  <span>
                    {conversation.createdAt} - {conversation.updatedAt}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
