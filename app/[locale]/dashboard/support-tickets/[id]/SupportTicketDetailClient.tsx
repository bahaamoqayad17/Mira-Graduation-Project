"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import {
  ArrowLeft,
  Bot,
  Building2,
  FileText,
  Headphones,
  Loader2,
  Lock,
  Paperclip,
  Send,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { replyToSupportTicket } from "@/actions/support-ticket-actions";
import {
  getAttachmentHref,
  getAttachmentName,
} from "@/lib/backend-assets";
import type {
  ApiSupportTicket,
  ApiSupportTicketMessage,
  SupportTicketSenderType,
} from "@/types/support-ticket";
import {
  formatExactDate,
  formatRelativeDate,
  severityClasses,
  statusClasses,
} from "../utils";

const getPersonLabel = (value?: string | Record<string, unknown>) => {
  if (!value) return "-";
  if (typeof value === "string") return value;

  const name = typeof value.name === "string" ? value.name : "";
  const email = typeof value.email === "string" ? value.email : "";
  const phone =
    typeof value.mobile_number === "string" ? value.mobile_number : "";

  return [name, email || phone].filter(Boolean).join(" - ") || "-";
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const hasContextValue = (value: unknown): boolean => {
  if (value == null || value === "") return false;
  if (Array.isArray(value)) return value.some(hasContextValue);
  if (isRecord(value)) return Object.values(value).some(hasContextValue);
  return true;
};

const formatLabel = (value: string) =>
  value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (char) => char.toUpperCase());

const formatContextValue = (value: unknown): string => {
  if (value == null || value === "") return "-";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) return value.map(formatContextValue).join(", ");
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, item]) => `${key}: ${formatContextValue(item)}`)
      .join(" | ");
  }
  return "-";
};

const isOutgoingMessage = (senderType?: SupportTicketSenderType) =>
  senderType === "business" || senderType === "provider";

function SenderIcon({ senderType }: { senderType?: SupportTicketSenderType }) {
  if (senderType === "support") return <Headphones className="h-4 w-4" />;
  if (senderType === "system") return <Bot className="h-4 w-4" />;
  if (senderType === "provider") return <ShieldCheck className="h-4 w-4" />;
  return <Building2 className="h-4 w-4" />;
}

function ContextValue({ value }: { value: unknown }) {
  if (Array.isArray(value)) {
    return (
      <div className="flex flex-wrap gap-2">
        {value.length > 0 ? (
          value.map((item, index) => (
            <Badge
              key={`${formatContextValue(item)}-${index}`}
              variant="outline"
            >
              {formatContextValue(item)}
            </Badge>
          ))
        ) : (
          <span className="text-sm text-muted-foreground">-</span>
        )}
      </div>
    );
  }

  if (isRecord(value)) {
    const entries = Object.entries(value).filter(([, item]) => {
      if (item == null || item === "") return false;
      if (Array.isArray(item)) return item.length > 0;
      if (isRecord(item)) return Object.keys(item).length > 0;
      return true;
    });

    if (entries.length === 0) {
      return <span className="text-sm text-muted-foreground">-</span>;
    }

    return (
      <div className="grid gap-2">
        {entries.map(([key, item]) => (
          <div
            key={key}
            className="grid gap-1 rounded-md border border-border bg-background/70 px-3 py-2 sm:grid-cols-[140px_1fr]"
          >
            <span className="text-xs font-medium text-muted-foreground">
              {formatLabel(key)}
            </span>
            <div className="break-words text-sm text-foreground">
              <ContextValue value={item} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <span className="break-words text-sm text-foreground">
      {formatContextValue(value)}
    </span>
  );
}

function TicketContextPanel({
  context,
  title,
}: {
  context?: Record<string, unknown>;
  title: string;
}) {
  const entries = Object.entries(context ?? {}).filter(([, value]) =>
    hasContextValue(value),
  );

  if (entries.length === 0) return null;

  return (
    <div>
      <p className="text-muted-foreground">{title}</p>
      <div className="mt-2 space-y-3">
        {entries.map(([key, value]) => (
          <div
            key={key}
            className="rounded-lg border border-border bg-background/70 p-3"
          >
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {formatLabel(key)}
            </p>
            <ContextValue value={value} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SupportTicketDetailClient({
  ticket,
  initialMessages,
  messagesError,
  imageBaseUrl,
}: {
  ticket: ApiSupportTicket;
  initialMessages: ApiSupportTicketMessage[];
  messagesError?: string;
  imageBaseUrl?: string;
}) {
  const t = useTranslations("DashboardSupportTickets");
  const locale = useLocale();
  const [messages, setMessages] =
    useState<ApiSupportTicketMessage[]>(initialMessages);
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [fileNames, setFileNames] = useState<string[]>([]);

  const reporterType = ticket.reportedByType ?? "unknown";
  const status = ticket.status ?? "open";
  const severity = ticket.severity ?? "medium";
  const issueType = ticket.issueType ?? "other";
  const isClosed = status === "closed";
  const customerLabel = getPersonLabel(ticket.customer);
  const conversationLabel = getPersonLabel(ticket.conversation);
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
    sender: {
      business: t("labels.sender.business"),
      provider: t("labels.sender.provider"),
      support: t("labels.sender.support"),
      system: t("labels.sender.system"),
      unknown: t("labels.sender.unknown"),
    },
  };

  const sortedMessages = useMemo(
    () =>
      [...messages].sort((a, b) => {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return aTime - bTime;
      }),
    [messages],
  );

  const handleReply = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isClosed) {
      toast.error(t("detail.toasts.closedReply"));
      return;
    }

    setReplyError(null);
    setIsSendingReply(true);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const result = await replyToSupportTicket(ticket._id, formData);
    setIsSendingReply(false);

    if ("error" in result) {
      setReplyError(result.error);
      return;
    }

    setMessages((prev) => [...prev, result.data]);
    form.reset();
    setFileNames([]);
    toast.success(t("detail.toasts.replySent"));
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 overflow-x-hidden">
      <div className="flex w-full max-w-full min-w-0 flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <Button asChild variant="ghost" className="-ml-3 mb-2">
            <Link href="/dashboard/support-tickets">
              <ArrowLeft className="h-4 w-4" />
              {t("actions.back")}
            </Link>
          </Button>
          <h1 className="break-words text-2xl font-semibold text-foreground">
            {ticket.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("detail.created", {
              date: formatRelativeDate(ticket.createdAt, locale),
            })}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className={severityClasses[severity]}>
            {labels.severity[severity]}
          </Badge>
          <Badge variant="outline" className={statusClasses[status]}>
            {labels.status[status]}
          </Badge>
        </div>
      </div>

      <div className="grid w-full max-w-full min-w-0 grid-cols-1 gap-6 xl:grid-cols-5">
        <aside className="min-w-0 space-y-6 xl:col-span-2">
          <section className="min-w-0 rounded-xl border border-border bg-card p-5">
            <h2 className="font-medium text-foreground">
              {t("detail.sections.ticketDetails")}
            </h2>
            <div className="mt-4 space-y-4 text-sm">
              <div className="min-w-0">
                <p className="text-muted-foreground">
                  {t("detail.fields.description")}
                </p>
                <p className="mt-1 break-words whitespace-pre-wrap text-foreground">
                  {ticket.description}
                </p>
              </div>
              <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-1">
                <div className="flex min-w-0 flex-wrap gap-4">
                  <div className="min-w-0">
                    <p className="text-muted-foreground">
                      {t("detail.fields.reporterType")}
                    </p>
                    <p className="font-medium text-foreground">
                      {labels.reportedByType[reporterType]}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-muted-foreground">
                      {t("detail.fields.issueType")}
                    </p>
                    <p className="break-words font-medium text-foreground">
                      {labels.issueType[issueType]}
                    </p>
                  </div>
                </div>

                {customerLabel !== "-" ? (
                  <div className="min-w-0">
                    <p className="text-muted-foreground">
                      {t("detail.fields.customerContext")}
                    </p>
                    <p className="break-words font-medium text-foreground">
                      {customerLabel}
                    </p>
                  </div>
                ) : null}
                {conversationLabel !== "-" ? (
                  <div className="min-w-0">
                    <p className="text-muted-foreground">
                      {t("detail.fields.conversation")}
                    </p>
                    <p className="break-words font-medium text-foreground">
                      {conversationLabel}
                    </p>
                  </div>
                ) : null}
                <div className="flex min-w-0 flex-wrap gap-4">
                  <div className="min-w-0">
                    <p className="text-muted-foreground">
                      {t("detail.fields.created")}
                    </p>
                    <p className="break-words font-medium text-foreground">
                      {formatExactDate(ticket.createdAt, locale)}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-muted-foreground">
                      {t("detail.fields.updated")}
                    </p>
                    <p className="break-words font-medium text-foreground">
                      {formatExactDate(ticket.updatedAt, locale)}
                    </p>
                  </div>
                </div>
              </div>
              {ticket.tags?.length ? (
                <div>
                  <p className="text-muted-foreground">
                    {t("detail.fields.tags")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ticket.tags.map((tag) => (
                      <Badge
                        key={tag}
                        variant="outline"
                        className="border-primary/20 bg-primary/10 text-primary"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}
              {ticket.attachments?.length ? (
                <div>
                  <p className="text-muted-foreground">
                    {t("detail.fields.ticketAttachments")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ticket.attachments.map((attachment, index) => {
                      const href = getAttachmentHref(attachment, imageBaseUrl);
                      const label = getAttachmentName(attachment, index);

                      return href ? (
                        <a
                          key={`${label}-${index}`}
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                        >
                          <FileText className="h-3 w-3" />
                          {label}
                        </a>
                      ) : (
                        <span
                          key={`${label}-${index}`}
                          className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground"
                        >
                          <FileText className="h-3 w-3" />
                          {label}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ) : null}
              <TicketContextPanel
                context={ticket.context}
                title={t("detail.fields.context")}
              />
            </div>
          </section>
        </aside>

        <section className="flex min-h-[680px] w-full max-w-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card xl:col-span-3">
          <div className="border-b border-border p-5">
            <h2 className="font-medium text-foreground">
              {t("detail.sections.messageThread")}
            </h2>
            {messagesError ? (
              <p className="mt-1 text-sm text-destructive">{messagesError}</p>
            ) : null}
          </div>

          <div className="min-w-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden bg-muted/20 p-5">
            {sortedMessages.length > 0 ? (
              sortedMessages.map((message) => {
                const outgoing = isOutgoingMessage(message.senderType);
                const senderLabel =
                  labels.sender[message.senderType ?? "unknown"];

                return (
                  <div
                    key={message._id}
                    className={`flex w-full min-w-0 gap-3 ${outgoing ? "justify-end" : "justify-start"}`}
                  >
                    {!outgoing ? (
                      <div className="mt-6 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm">
                        <SenderIcon senderType={message.senderType} />
                      </div>
                    ) : null}

                    <div
                      className={`flex min-w-0 max-w-[calc(100%-3rem)] flex-col gap-1 sm:max-w-[74%] ${
                        outgoing ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted-foreground ${
                          outgoing ? "justify-end text-right" : ""
                        }`}
                      >
                        <span className="break-words font-medium text-foreground">
                          {senderLabel}
                        </span>
                        {message.isInternal ? (
                          <Badge
                            variant="outline"
                            className="border-warning/30 bg-warning/10 text-warning"
                          >
                            {t("detail.internal")}
                          </Badge>
                        ) : null}
                        <span>{formatExactDate(message.createdAt, locale)}</span>
                      </div>

                      <div
                        className={`min-w-0 max-w-full rounded-2xl px-4 py-3 shadow-sm ${
                          outgoing
                            ? "rounded-tr-sm bg-primary text-primary-foreground"
                            : "rounded-tl-sm border border-border bg-background text-foreground"
                        }`}
                      >
                        <p className="break-words whitespace-pre-wrap text-sm leading-6">
                          {message.message}
                        </p>

                        {message.attachments?.length ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {message.attachments.map((attachment, index) => {
                              const href = getAttachmentHref(
                                attachment,
                                imageBaseUrl,
                              );
                              const label = getAttachmentName(
                                attachment,
                                index,
                              );

                              const attachmentClass = outgoing
                                ? "border-primary-foreground/25 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/15"
                                : "border-border bg-muted/40 text-muted-foreground hover:text-foreground";

                              return href ? (
                                <a
                                  key={`${label}-${index}`}
                                  href={href}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`inline-flex max-w-full items-center gap-1 rounded-md border px-2 py-1 text-xs transition-colors ${attachmentClass}`}
                                >
                                  <FileText className="h-3 w-3 shrink-0" />
                                  <span className="truncate">{label}</span>
                                </a>
                              ) : (
                                <span
                                  key={`${label}-${index}`}
                                  className={`inline-flex max-w-full items-center gap-1 rounded-md border px-2 py-1 text-xs ${attachmentClass}`}
                                >
                                  <FileText className="h-3 w-3 shrink-0" />
                                  <span className="truncate">{label}</span>
                                </span>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {outgoing ? (
                      <div className="mt-6 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
                        <SenderIcon senderType={message.senderType} />
                      </div>
                    ) : null}
                  </div>
                );
              })
            ) : (
              <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                {t("detail.noMessages")}
              </div>
            )}
          </div>

          {isClosed ? (
            <div className="mt-auto border-t border-border bg-card p-4">
              <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-background text-muted-foreground">
                  <Lock className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-foreground">
                    {t("detail.closed.title")}
                  </p>
                  <p>
                    {t("detail.closed.description")}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleReply}
              className="mt-auto min-w-0 space-y-3 border-t border-border bg-card p-4"
            >
              <input type="hidden" name="senderType" value="business" />
              <input type="hidden" name="isInternal" value="false" />
              <div className="flex min-w-0 items-center gap-2 overflow-hidden rounded-xl border border-border bg-background px-3 py-2 shadow-sm">
                <Input
                  id="message-attachments"
                  name="attachments"
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  className="sr-only"
                  onChange={(event) =>
                    setFileNames(
                      Array.from(event.target.files ?? []).map(
                        (file) => file.name,
                      ),
                    )
                  }
                />
                <Textarea
                  id="message"
                  name="message"
                  required
                  className="max-h-42 min-h-10 min-w-0 flex-1 resize-none border-0 bg-transparent px-0 py-2 shadow-none focus-visible:ring-0"
                  placeholder={t("detail.replyPlaceholder")}
                />
                <Label
                  htmlFor="message-attachments"
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  title={t("detail.actions.addAttachments")}
                >
                  <Paperclip className="h-4 w-4" />
                  <span className="sr-only">
                    {t("detail.actions.addAttachments")}
                  </span>
                </Label>
                <Button
                  type="submit"
                  size="icon"
                  disabled={isSendingReply}
                  className="h-10 w-10 shrink-0 bg-gradient-to-r from-primary to-accent hover:opacity-90"
                  title={t("detail.actions.sendReply")}
                >
                  {isSendingReply ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span className="sr-only">{t("detail.actions.sendReply")}</span>
                </Button>
              </div>
              {fileNames.length > 0 ? (
                <div className="flex min-w-0 flex-wrap gap-2 text-xs">
                  {fileNames.map((fileName) => (
                    <span
                      key={fileName}
                      className="inline-flex max-w-full items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-muted-foreground"
                    >
                      <FileText className="h-3 w-3 shrink-0" />
                      <span className="truncate">{fileName}</span>
                    </span>
                  ))}
                </div>
              ) : null}

              {replyError ? (
                <div className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {replyError}
                </div>
              ) : null}
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
