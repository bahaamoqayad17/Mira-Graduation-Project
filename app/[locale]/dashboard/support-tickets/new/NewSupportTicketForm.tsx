"use client";

import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft, Loader2, Paperclip, Plus, Send, X } from "lucide-react";
import { createSupportTicket } from "@/actions/support-ticket-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type {
  SupportTicketIssueType,
  SupportTicketReportedByType,
  SupportTicketSeverity,
} from "@/types/support-ticket";

const reportedByTypes: SupportTicketReportedByType[] = [
  "business",
  "provider",
  "internal",
  "unknown",
];
const issueTypes: SupportTicketIssueType[] = [
  "wrong_service",
  "wrong_time",
  "wrong_provider",
  "bad_response",
  "booking_failed",
  "payment_issue",
  "calendar_sync",
  "dashboard_issue",
  "other",
];
const severities: SupportTicketSeverity[] = [
  "low",
  "medium",
  "high",
  "critical",
];

const issueTypeTagMap: Record<SupportTicketIssueType, string[]> = {
  wrong_service: ["mira", "booking", "service"],
  wrong_time: ["mira", "booking", "time"],
  wrong_provider: ["mira", "booking", "provider"],
  bad_response: ["mira", "conversation"],
  booking_failed: ["mira", "booking"],
  payment_issue: ["payments"],
  calendar_sync: ["calendar_sync"],
  dashboard_issue: ["dashboard"],
  other: [],
};

const normalizeTag = (value: string) =>
  value.trim().toLowerCase().replace(/\s+/g, "_").slice(0, 32);

const uniqueTags = (tags: string[]) =>
  Array.from(new Set(tags.map(normalizeTag).filter(Boolean))).slice(0, 12);

const isBookingIssue = (issueType: SupportTicketIssueType) =>
  issueType === "wrong_service" ||
  issueType === "wrong_time" ||
  issueType === "wrong_provider" ||
  issueType === "booking_failed";

const appendIfValue = (
  target: Record<string, unknown>,
  key: string,
  value: string,
) => {
  const trimmed = value.trim();
  if (trimmed) target[key] = trimmed;
};

const emptyContextFields = {
  customerNameOrPhone: "",
  bookingDateTime: "",
  serviceName: "",
  providerStaff: "",
  approximateConversationTime: "",
  whatMiraSaidWrong: "",
  pageOrScreen: "",
  browserOrDevice: "",
  failedAction: "",
};

export default function NewSupportTicketForm() {
  const t = useTranslations("DashboardSupportTickets");
  const router = useRouter();
  const pathname = usePathname();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [issueType, setIssueType] = useState<SupportTicketIssueType>("other");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [contextFields, setContextFields] = useState(emptyContextFields);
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
  };

  console.log(contextFields);

  const sourcePage = useMemo(
    () => pathname.replace(/^\/+/, "") || "dashboard/support-tickets/new",
    [pathname],
  );

  const effectiveTags = useMemo(
    () => uniqueTags([...issueTypeTagMap[issueType], issueType, ...tags]),
    [issueType, tags],
  );

  const updateContextField = (
    field: keyof typeof contextFields,
    value: string,
  ) => {
    setContextFields((prev) => ({ ...prev, [field]: value }));
  };

  const addTag = () => {
    const nextTag = normalizeTag(tagInput);
    if (!nextTag) return;
    setTags((prev) => uniqueTags([...prev, nextTag]));
    setTagInput("");
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((item) => item !== tag));
  };

  const handleIssueTypeChange = (nextIssueType: SupportTicketIssueType) => {
    setIssueType(nextIssueType);
    setTags([]);
    setTagInput("");
    setContextFields(emptyContextFields);
  };

  const buildContext = () => {
    const context: Record<string, unknown> = {
      page: {
        route: pathname,
        sourcePage,
      },
    };

    const customer: Record<string, unknown> = {};
    appendIfValue(customer, "nameOrPhone", contextFields.customerNameOrPhone);
    if (Object.keys(customer).length > 0) context.customer = customer;

    const booking: Record<string, unknown> = {};
    appendIfValue(booking, "dateTime", contextFields.bookingDateTime);
    appendIfValue(booking, "serviceName", contextFields.serviceName);
    if (Object.keys(booking).length > 0) context.booking = booking;

    const provider: Record<string, unknown> = {};
    appendIfValue(provider, "name", contextFields.providerStaff);
    if (Object.keys(provider).length > 0) context.provider = provider;

    const conversation: Record<string, unknown> = {};
    appendIfValue(
      conversation,
      "approximateTime",
      contextFields.approximateConversationTime,
    );
    appendIfValue(
      conversation,
      "whatMiraSaidWrong",
      contextFields.whatMiraSaidWrong,
    );
    if (Object.keys(conversation).length > 0) {
      context.conversation = conversation;
    }

    const dashboard: Record<string, unknown> = {};
    appendIfValue(dashboard, "pageOrScreen", contextFields.pageOrScreen);
    appendIfValue(dashboard, "browserOrDevice", contextFields.browserOrDevice);
    appendIfValue(dashboard, "failedAction", contextFields.failedAction);
    if (Object.keys(dashboard).length > 0) context.dashboard = dashboard;

    return context;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    formData.set("tags", JSON.stringify(effectiveTags));
    formData.set("sourcePage", sourcePage);
    formData.set("context", JSON.stringify(buildContext()));

    const result = await createSupportTicket(formData);
    setIsSubmitting(false);

    if ("error" in result) {
      setError(result.error);
      return;
    }

    router.push(`/dashboard/support-tickets/${result.data._id}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Button asChild variant="ghost" className="-ml-3 mb-2">
            <Link href="/dashboard/support-tickets">
              <ArrowLeft className="h-4 w-4" />
              {t("actions.back")}
            </Link>
          </Button>
          <h1 className="text-2xl font-semibold text-foreground">
            {t("new.heading")}
          </h1>
          <p className="text-muted-foreground">
            {t("new.description")}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-border bg-card p-5 shadow-ambient md:p-6"
      >
        <div className="space-y-2">
          <Label htmlFor="title">
            {t("new.fields.title")} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="title"
            name="title"
            required
            placeholder={t("new.placeholders.title")}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">
            {t("new.fields.description")}{" "}
            <span className="text-destructive">*</span>
          </Label>
          <Textarea
            id="description"
            name="description"
            required
            className="min-h-36 resize-y"
            placeholder={t("new.placeholders.description")}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="reportedByType">{t("new.fields.reporterType")}</Label>
            <select
              id="reportedByType"
              name="reportedByType"
              defaultValue="business"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {reportedByTypes.map((type) => (
                <option key={type} value={type}>
                  {labels.reportedByType[type]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="issueType">{t("new.fields.issueType")}</Label>
            <select
              id="issueType"
              name="issueType"
              value={issueType}
              onChange={(event) =>
                handleIssueTypeChange(event.target.value as SupportTicketIssueType)
              }
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {issueTypes.map((type) => (
                <option key={type} value={type}>
                  {labels.issueType[type]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="severity">{t("new.fields.severity")}</Label>
            <select
              id="severity"
              name="severity"
              defaultValue="medium"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {severities.map((severity) => (
                <option key={severity} value={severity}>
                  {labels.severity[severity]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-3 rounded-lg border border-border bg-background/60 p-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Label>{t("new.fields.tags")}</Label>
              <p className="text-xs text-muted-foreground">
                {t("new.tagsDescription")}
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              {t("new.source", { source: sourcePage })}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {effectiveTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
              >
                {tag}
                {tags.includes(tag) ? (
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="rounded-full hover:text-foreground"
                    aria-label={t("new.removeTag", { tag })}
                  >
                    <X className="h-3 w-3" />
                  </button>
                ) : null}
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              value={tagInput}
              onChange={(event) => setTagInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addTag();
                }
              }}
              placeholder={t("new.placeholders.tag")}
            />
            <Button type="button" variant="outline" onClick={addTag}>
              <Plus className="h-4 w-4" />
              {t("actions.add")}
            </Button>
          </div>
        </div>

        <div className="space-y-4 rounded-lg border border-border bg-background/60 p-4">
          <div>
            <Label>{t("new.optionalContext.title")}</Label>
            <p className="text-xs text-muted-foreground">
              {t("new.optionalContext.description")}
            </p>
          </div>

          {isBookingIssue(issueType) ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="customerNameOrPhone">
                  {t("new.fields.customerNameOrPhone")}
                </Label>
                <Input
                  id="customerNameOrPhone"
                  value={contextFields.customerNameOrPhone}
                  onChange={(event) =>
                    updateContextField(
                      "customerNameOrPhone",
                      event.target.value,
                    )
                  }
                  placeholder={t("new.placeholders.customerNameOrPhone")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bookingDateTime">
                  {t("new.fields.bookingDateTime")}
                </Label>
                <Input
                  id="bookingDateTime"
                  value={contextFields.bookingDateTime}
                  onChange={(event) =>
                    updateContextField("bookingDateTime", event.target.value)
                  }
                  placeholder={t("new.placeholders.bookingDateTime")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="serviceName">{t("new.fields.service")}</Label>
                <Input
                  id="serviceName"
                  value={contextFields.serviceName}
                  onChange={(event) =>
                    updateContextField("serviceName", event.target.value)
                  }
                  placeholder={t("new.placeholders.service")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="providerStaff">
                  {t("new.fields.providerStaff")}
                </Label>
                <Input
                  id="providerStaff"
                  value={contextFields.providerStaff}
                  onChange={(event) =>
                    updateContextField("providerStaff", event.target.value)
                  }
                  placeholder={t("new.placeholders.providerStaff")}
                />
              </div>
            </div>
          ) : null}

          {issueType === "bad_response" ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="approximateConversationTime">
                  {t("new.fields.approximateConversationTime")}
                </Label>
                <Input
                  id="approximateConversationTime"
                  value={contextFields.approximateConversationTime}
                  onChange={(event) =>
                    updateContextField(
                      "approximateConversationTime",
                      event.target.value,
                    )
                  }
                  placeholder={t("new.placeholders.approximateConversationTime")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="badResponseCustomer">
                  {t("new.fields.customerNameOrPhone")}
                </Label>
                <Input
                  id="badResponseCustomer"
                  value={contextFields.customerNameOrPhone}
                  onChange={(event) =>
                    updateContextField(
                      "customerNameOrPhone",
                      event.target.value,
                    )
                  }
                  placeholder={t("new.placeholders.customerNameOrPhone")}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="whatMiraSaidWrong">
                  {t("new.fields.whatMiraSaidWrong")}
                </Label>
                <Textarea
                  id="whatMiraSaidWrong"
                  value={contextFields.whatMiraSaidWrong}
                  onChange={(event) =>
                    updateContextField("whatMiraSaidWrong", event.target.value)
                  }
                  className="min-h-24 resize-y"
                  placeholder={t("new.placeholders.whatMiraSaidWrong")}
                />
              </div>
            </div>
          ) : null}

          {issueType === "dashboard_issue" || issueType === "other" ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="pageOrScreen">
                  {t("new.fields.pageOrScreen")}
                </Label>
                <Input
                  id="pageOrScreen"
                  value={contextFields.pageOrScreen}
                  onChange={(event) =>
                    updateContextField("pageOrScreen", event.target.value)
                  }
                  placeholder={t("new.placeholders.pageOrScreen")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="browserOrDevice">
                  {t("new.fields.browserOrDevice")}
                </Label>
                <Input
                  id="browserOrDevice"
                  value={contextFields.browserOrDevice}
                  onChange={(event) =>
                    updateContextField("browserOrDevice", event.target.value)
                  }
                  placeholder={t("new.placeholders.browserOrDevice")}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="failedAction">
                  {t("new.fields.failedAction")}
                </Label>
                <Input
                  id="failedAction"
                  value={contextFields.failedAction}
                  onChange={(event) =>
                    updateContextField("failedAction", event.target.value)
                  }
                  placeholder={t("new.placeholders.failedAction")}
                />
              </div>
            </div>
          ) : null}

          {!isBookingIssue(issueType) &&
          issueType !== "bad_response" &&
          issueType !== "dashboard_issue" &&
          issueType !== "other" ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="paymentContextCustomer">
                  {t("new.fields.paymentContextCustomer")}
                </Label>
                <Input
                  id="paymentContextCustomer"
                  value={contextFields.customerNameOrPhone}
                  onChange={(event) =>
                    updateContextField(
                      "customerNameOrPhone",
                      event.target.value,
                    )
                  }
                  placeholder={t("new.placeholders.paymentContextCustomer")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="paymentContextAction">
                  {t("new.fields.paymentContextAction")}
                </Label>
                <Input
                  id="paymentContextAction"
                  value={contextFields.failedAction}
                  onChange={(event) =>
                    updateContextField("failedAction", event.target.value)
                  }
                  placeholder={t("new.placeholders.paymentContextAction")}
                />
              </div>
            </div>
          ) : null}
        </div>

        <div className="space-y-2 rounded-lg border border-border bg-background/60 p-4">
          <Label htmlFor="attachments" className="flex items-center gap-2">
            <Paperclip className="h-4 w-4 text-primary" />
            {t("new.fields.attachments")}
          </Label>
          <Input
            id="attachments"
            name="attachments"
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp,.pdf"
            onChange={(event) =>
              setFileNames(
                Array.from(event.target.files ?? []).map((file) => file.name),
              )
            }
          />
          <p className="text-xs text-muted-foreground">
            {t("new.attachmentsDescription")}
          </p>
          {fileNames.length > 0 ? (
            <p className="text-xs text-foreground">{fileNames.join(", ")}</p>
          ) : null}
        </div>

        {error ? (
          <div className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        ) : null}

        <div className="flex justify-end gap-3">
          <Button asChild variant="outline">
            <Link href="/dashboard/support-tickets">{t("actions.cancel")}</Link>
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-gradient-to-r from-primary to-accent hover:opacity-90"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t("actions.creating")}
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                {t("actions.createTicket")}
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
