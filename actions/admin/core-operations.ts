import type {
  AdminAdminUserItem,
  AdminAiPromptVersion,
  AdminFeatureFlagItem,
  AdminFeedbackItem,
  AdminFeedbackMetric,
  AdminFeedbackMetricIcon,
  AdminFeedbackSentiment,
  AdminFeedbackType,
  AdminHealthJob,
  AdminHealthMetric,
  AdminHealthPageData,
  AdminHealthService,
  AdminHealthWebhook,
  AdminIntelligenceMetric,
  AdminIntelligenceRecommendationItem,
  AdminIntelligenceRiskItem,
  AdminIntegrationItem,
  AdminSettingsPageData,
  AdminSettingsPlanItem,
  AdminSupportMessage,
  AdminSupportSeverity,
  AdminSupportStatus,
  AdminSupportTicketDetail,
  AdminSupportTicketRow,
  AdminSystemJob,
  AdminSystemJobStatus,
  AdminSystemWebhook,
  AdminSystemWebhookStatus,
  AdminTemplateItem,
  AdminWaitlistDetailPageData,
  AdminWaitlistOpportunity,
  AdminWaitlistRow,
  AdminWaitlistStatus,
} from "@/types/admin";
import {
  asRecord,
  formatCurrency,
  formatDateTime,
  formatPercent,
  pickNumber,
  pickString,
  toList,
} from "@/lib/admin/data";

const clampSupportStatus = (value: unknown): AdminSupportStatus => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "open" ||
    candidate === "in_progress" ||
    candidate === "waiting" ||
    candidate === "resolved" ||
    candidate === "closed" ||
    candidate === "reviewing"
  ) {
    return candidate;
  }
  if (candidate === "in-progress") return "in_progress";
  return "open";
};

const clampSupportSeverity = (value: unknown): AdminSupportSeverity => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "low" ||
    candidate === "medium" ||
    candidate === "high" ||
    candidate === "urgent" ||
    candidate === "critical"
  ) {
    return candidate;
  }
  return "medium";
};

const clampWaitlistStatus = (value: unknown): AdminWaitlistStatus => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "active" ||
    candidate === "matched" ||
    candidate === "expired"
  ) {
    return candidate;
  }
  return "active";
};

const clampFeedbackType = (value: unknown): AdminFeedbackType => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "customer" ||
    candidate === "provider" ||
    candidate === "ai"
  ) {
    return candidate;
  }
  return "customer";
};

const clampFeedbackSentiment = (value: unknown): AdminFeedbackSentiment => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "positive" ||
    candidate === "neutral" ||
    candidate === "negative"
  ) {
    return candidate;
  }
  return "neutral";
};

const clampFeedbackMetricIcon = (value: unknown): AdminFeedbackMetricIcon => {
  const candidate = pickString(value);
  if (
    candidate === "total" ||
    candidate === "positive" ||
    candidate === "negative" ||
    candidate === "wouldUseAgain" ||
    candidate === "confusing" ||
    candidate === "satisfaction"
  ) {
    return candidate;
  }
  return "total";
};

const clampIntelligenceRiskType = (
  value: unknown,
): AdminIntelligenceRiskItem["type"] => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "churn" ||
    candidate === "support" ||
    candidate === "noshow"
  ) {
    return candidate;
  }
  if (candidate === "no_show" || candidate === "no-show") {
    return "noshow";
  }
  return "support";
};

const clampSystemJobStatus = (value: unknown): AdminSystemJobStatus => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "failed" ||
    candidate === "running" ||
    candidate === "healthy"
  ) {
    return candidate;
  }
  return "healthy";
};

const clampSystemWebhookStatus = (value: unknown): AdminSystemWebhookStatus => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "retry_ready" ||
    candidate === "investigating" ||
    candidate === "healthy"
  ) {
    return candidate;
  }
  if (candidate === "retry-ready") return "retry_ready";
  return "healthy";
};

const mapWaitlistRow = (item: unknown): AdminWaitlistRow => {
  const record = asRecord(item) ?? {};
  const business = asRecord(record.business) ?? {};
  const guest = asRecord(record.guest) ?? asRecord(record.customer) ?? {};
  const service = asRecord(record.service) ?? {};

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.waitlistId) ||
      "waitlist",
    guest:
      pickString(guest.name) ||
      pickString(record.guestName) ||
      pickString(record.customerName) ||
      pickString(record.guest) ||
      "Guest",
    business:
      pickString(business.name) ||
      pickString(record.businessName) ||
      pickString(record.business) ||
      "Business",
    service:
      pickString(service.name) ||
      pickString(record.serviceName) ||
      pickString(record.service) ||
      "Service",
    preferredTime:
      pickString(record.preferredTimeText) ||
      pickString(record.preferredTime) ||
      formatDateTime(record.preferredStartAt ?? record.preferredAt) ||
      "Flexible",
    status: clampWaitlistStatus(record.status),
    value:
      formatCurrency(
        record.value ?? record.amount ?? asRecord(record.metrics)?.value,
      ) ||
      pickString(record.value) ||
      "$0",
    age:
      formatDateTime(record.createdAt) ||
      pickString(record.age) ||
      pickString(record.createdAt),
  };
};

const mapWaitlistOpportunity = (item: unknown): AdminWaitlistOpportunity => {
  const record = asRecord(item) ?? {};
  const provider = asRecord(record.provider) ?? {};

  return {
    provider:
      pickString(provider.name) ||
      pickString(record.providerName) ||
      pickString(record.provider) ||
      "Provider",
    time:
      formatDateTime(record.time ?? record.startAt ?? record.availableAt) ||
      pickString(record.time) ||
      "",
    confidence:
      pickString(record.confidence) ||
      formatPercent(record.confidenceRate ?? record.matchConfidence),
    reason:
      pickString(record.reason) ||
      pickString(record.description) ||
      "Matching slot found.",
  };
};

const mapWaitlistDetail = (
  payload: unknown,
  waitlistId: string,
): AdminWaitlistDetailPageData => {
  const record = asRecord(payload) ?? {};
  const row = mapWaitlistRow(record);

  return {
    entry: {
      id: row.id || waitlistId,
      guest: row.guest,
      business: row.business,
      service: row.service,
      status: row.status,
      preferredTime: row.preferredTime,
      value: row.value,
      createdAt:
        formatDateTime(record.createdAt) ||
        pickString(record.createdAt) ||
        row.age,
    },
    opportunities: toList(
      record.opportunities ?? record.matches ?? record.suggestions,
    ).map(mapWaitlistOpportunity),
  };
};

const mapFeedbackMetric = (
  metric: unknown,
  fallback: {
    labelKey: string;
    icon: AdminFeedbackMetricIcon;
  },
): AdminFeedbackMetric => {
  const record = asRecord(metric) ?? {};
  return {
    labelKey: pickString(record.labelKey) || fallback.labelKey,
    value:
      pickString(record.value) ||
      formatPercent(record.percent) ||
      new Intl.NumberFormat("en-US").format(pickNumber(record.count, 0)),
    change: pickString(record.change) || "",
    icon: clampFeedbackMetricIcon(record.icon ?? fallback.icon),
  };
};

const mapFeedbackItem = (
  item: unknown,
  forcedType?: AdminFeedbackType,
): AdminFeedbackItem => {
  const record = asRecord(item) ?? {};
  const business = asRecord(record.business) ?? {};
  const person =
    asRecord(record.person) ??
    asRecord(record.customer) ??
    asRecord(record.provider) ??
    {};

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.feedbackId) ||
      "feedback",
    type: forcedType ?? clampFeedbackType(record.type),
    business:
      pickString(business.name) ||
      pickString(record.businessName) ||
      pickString(record.business) ||
      "Business",
    person:
      pickString(person.name) ||
      pickString(record.personName) ||
      pickString(record.customerName) ||
      pickString(record.providerName) ||
      pickString(record.person) ||
      "Person",
    source:
      pickString(record.sourceLabel) || pickString(record.source) || "Feedback",
    sentiment: clampFeedbackSentiment(record.sentiment ?? record.status),
    rating:
      pickString(record.rating) ||
      pickString(record.scoreLabel) ||
      (pickNumber(record.score, Number.NaN)
        ? `${pickNumber(record.score, 0)}/5`
        : ""),
    wouldUseAgain:
      pickString(record.wouldUseAgain) ||
      pickString(record.recommendation) ||
      pickString(record.answer) ||
      "N/A",
    summary:
      pickString(record.summary) ||
      pickString(record.description) ||
      pickString(record.comment) ||
      "",
    submittedAt:
      formatDateTime(record.submittedAt ?? record.createdAt) ||
      pickString(record.submittedAt) ||
      pickString(record.createdAt),
  };
};

const mapIntelligenceMetric = (item: unknown): AdminIntelligenceMetric => {
  const record = asRecord(item) ?? {};
  return {
    labelKey:
      pickString(record.labelKey) ||
      pickString(record.key) ||
      pickString(record.name) ||
      "metric",
    value:
      pickString(record.value) ||
      formatCurrency(record.amount) ||
      formatPercent(record.percent) ||
      new Intl.NumberFormat("en-US").format(pickNumber(record.count, 0)),
    change: pickString(record.change) || "",
  };
};

const mapIntelligenceRisk = (item: unknown): AdminIntelligenceRiskItem => {
  const record = asRecord(item) ?? {};
  const business = asRecord(record.business) ?? {};
  return {
    business:
      pickString(business.name) ||
      pickString(record.businessName) ||
      pickString(record.business) ||
      "Business",
    type: clampIntelligenceRiskType(record.type ?? record.category),
    score:
      pickString(record.score) ||
      new Intl.NumberFormat("en-US").format(pickNumber(record.riskScore, 0)),
    reason:
      pickString(record.reason) ||
      pickString(record.description) ||
      "Needs review.",
  };
};

const mapIntelligenceRecommendation = (
  item: unknown,
): AdminIntelligenceRecommendationItem => {
  const record = asRecord(item) ?? {};
  return {
    title:
      pickString(record.title) || pickString(record.name) || "Recommendation",
    impact:
      pickString(record.impact) || formatCurrency(record.impactAmount) || "",
    confidence:
      pickString(record.confidence) || formatPercent(record.confidenceRate),
    owner: pickString(record.owner) || pickString(record.team) || "Operations",
  };
};

const mapSystemJob = (item: unknown): AdminSystemJob => {
  const record = asRecord(item) ?? {};
  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.jobId) ||
      "job",
    name:
      pickString(record.name) ||
      pickString(record.type) ||
      pickString(record.job) ||
      "Job",
    queue: pickString(record.queue) || pickString(record.group) || "default",
    status: clampSystemJobStatus(record.status),
    attempts: pickNumber(record.attempts ?? record.retryCount, 0),
    lastRun:
      formatDateTime(record.lastRunAt ?? record.updatedAt ?? record.createdAt) ||
      pickString(record.lastRun) ||
      "",
  };
};

const mapSystemWebhook = (item: unknown): AdminSystemWebhook => {
  const record = asRecord(item) ?? {};
  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.webhookId),
    provider:
      pickString(record.provider) || pickString(record.source) || "Provider",
    event: pickString(record.event) || pickString(record.type) || "event",
    failures: pickNumber(record.failures ?? record.failureCount, 0),
    status: clampSystemWebhookStatus(record.status),
  };
};

const mapSettingsPageData = (payload: unknown): AdminSettingsPageData => {
  const record = asRecord(payload) ?? {};
  const ai = asRecord(record.ai) ?? {};
  const business = asRecord(record.business) ?? {};
  const notifications = asRecord(record.notifications) ?? {};
  const maintenanceBanner = asRecord(record.maintenanceBanner) ?? {};
  const security = asRecord(record.security) ?? {};

  return {
    platform: {
      defaultLocale: pickString(record.defaultLocale) || "en",
      supportEmail: pickString(record.supportEmail) || "support@textmira.com",
      defaultTimezone: pickString(record.defaultTimezone) || "America/New_York",
      signupEnabled: Boolean(
        business.signupEnabled ?? record.signupEnabled ?? true,
      ),
      adminSearchIndexing: Boolean(record.adminSearchIndexing ?? true),
      telemetryCollection: Boolean(record.telemetryCollection ?? true),
    },
    mira: {
      primaryModel:
        pickString(ai.defaultModel ?? ai.primaryModel) || "gpt-4.1-mini",
      fallbackModel: pickString(ai.fallbackModel) || "gpt-4o-mini",
      defaultTone:
        pickString(ai.defaultTone ?? ai.tone) ||
        "Warm, attentive, professional",
      escalationThresholdPercent: pickNumber(
        ai.escalationThresholdPercent ?? ai.escalationThreshold ?? 8,
        8,
      ),
      systemPromptBaseline:
        pickString(ai.systemPromptBaseline ?? ai.systemPrompt) ||
        "MIRA should sound warm, clear, and hospitality-first while keeping booking intent efficient.",
      useFallbackModelAutomatically: Boolean(
        ai.useFallbackModelAutomatically ?? true,
      ),
      allowEmojiUsage: Boolean(ai.allowEmojiUsage ?? false),
      logPromptDiffs: Boolean(ai.logPromptDiffs ?? true),
    },
    business: {
      defaultBusinessStatus: pickString(business.defaultStatus) || "setup",
      trialLengthDays: pickNumber(business.trialLengthDays, 14),
      defaultSubscriptionCopy:
        pickString(business.defaultSubscriptionCopy) ||
        "$50/provider seat + $0.75 per confirmed booking",
      postActivationChecklistNote:
        pickString(business.postActivationChecklistNote) ||
        "Providers, services, and billing should be completed before live booking is considered ready.",
      requireSavedPaymentMethod: Boolean(
        business.requireSavedPaymentMethod ?? true,
      ),
      requireProviderForLiveBooking: Boolean(
        business.requireProviderForLiveBooking ?? true,
      ),
      allowDashboardAccessDuringSetup: Boolean(
        business.allowDashboardAccessDuringSetup ?? true,
      ),
    },
    notifications: {
      criticalSupportTickets: Boolean(
        notifications.criticalSupportTickets ?? true,
      ),
      failedBillingRetries: Boolean(notifications.failedBillingRetries ?? true),
      miraDegradationThreshold: Boolean(
        notifications.miraDegradationThreshold ?? true,
      ),
      supportEmail:
        pickString(notifications.supportEmail) || "support@textmira.com",
      billingEmail:
        pickString(notifications.billingEmail) || "billing@lucien.ai",
      securityEmail:
        pickString(notifications.securityEmail) || "security@lucien.ai",
    },
    security: {
      requireMfaForAdmins: Boolean(security.requireMfaForAdmins ?? true),
      lockAfterRepeatedFailures: Boolean(
        security.lockAfterRepeatedFailures ?? true,
      ),
      auditAllSettingsMutations: Boolean(
        security.auditAllSettingsMutations ?? true,
      ),
      sessionDurationHours: pickNumber(security.sessionDurationHours, 12),
      maxFailedLoginAttempts: pickNumber(security.maxFailedLoginAttempts, 10),
      allowedAdminDomains: toList(security.allowedAdminDomains)
        .map((value) => pickString(value))
        .filter(Boolean),
    },
    maintenance: {
      bannerEnabled: Boolean(maintenanceBanner.enabled ?? false),
      bannerMessage:
        pickString(maintenanceBanner.message) ||
        "Scheduled maintenance window tonight from 11:00 PM to 11:30 PM UTC.",
      statusPageUrl:
        pickString(record.statusPageUrl) || "https://status.lucien.ai",
      readOnlyDashboardMode: Boolean(record.readOnlyDashboardMode ?? false),
      pauseOutboundMessaging: Boolean(record.pauseOutboundMessaging ?? false),
      pauseSetupActivations: Boolean(record.pauseSetupActivations ?? false),
    },
  };
};

const mapFeatureFlagItem = (item: unknown): AdminFeatureFlagItem => {
  const record = asRecord(item) ?? {};
  return {
    key: pickString(record.key) || pickString(record.id) || "flag",
    name: pickString(record.name) || pickString(record.title) || "Feature flag",
    owner: pickString(record.owner) || pickString(record.team) || "Platform",
    rollout:
      pickString(record.rollout) ||
      formatPercent(record.rolloutPercent ?? record.rolloutRate) ||
      "0%",
    status: pickString(record.status) || "inactive",
    auditSensitive: Boolean(record.auditSensitive ?? record.requiresAudit),
    description:
      pickString(record.description) || pickString(record.summary) || "",
  };
};

const mapPlanItem = (item: unknown): AdminSettingsPlanItem => {
  const record = asRecord(item) ?? {};
  return {
    id: pickString(record.id) || pickString(record.code) || "plan",
    name: pickString(record.name) || "Plan",
    seatPrice:
      pickString(record.seatPriceLabel) ||
      (record.seatPriceCents !== undefined
        ? `${formatCurrency(record.seatPriceCents)} / provider seat`
        : pickString(record.seatPrice) || "Custom"),
    usagePrice:
      pickString(record.usagePriceLabel) ||
      (record.usagePriceCents !== undefined
        ? `${formatCurrency(record.usagePriceCents)} / confirmed booking`
        : pickString(record.usagePrice) || "Custom"),
    businesses: pickNumber(record.businesses ?? record.assignedBusinesses, 0),
    state: pickString(record.state) || pickString(record.status) || "draft",
  };
};

const mapPromptVersion = (item: unknown): AdminAiPromptVersion => {
  const record = asRecord(item) ?? {};
  return {
    version: pickString(record.version) || pickString(record.name) || "v1.0.0",
    status: pickString(record.status) || "draft",
    rollout:
      pickString(record.rollout) ||
      formatPercent(record.rolloutPercent ?? record.rolloutRate) ||
      "0%",
    quality:
      pickString(record.quality) ||
      formatPercent(record.qualityScore ?? record.score) ||
      "0%",
  };
};

const mapTemplateItem = (item: unknown): AdminTemplateItem => {
  const record = asRecord(item) ?? {};
  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.templateId),
    name: pickString(record.name) || pickString(record.title) || "Template",
    channel: pickString(record.channel) || "SMS",
    variables: toList(record.variables)
      .map((value) => pickString(value))
      .filter(Boolean),
    updatedBy:
      pickString(record.updatedBy) ||
      pickString(asRecord(record.updatedByUser)?.name) ||
      "Unknown",
  };
};

const mapIntegrationItem = (item: unknown): AdminIntegrationItem => {
  const record = asRecord(item) ?? {};
  const name =
    pickString(record.name) || pickString(record.provider) || "Integration";
  const normalized = name.toLowerCase();
  const icon: AdminIntegrationItem["icon"] = normalized.includes("stripe")
    ? "billing"
    : normalized.includes("twilio")
      ? "messaging"
      : normalized.includes("square")
        ? "calendar"
        : "webhook";

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.integrationId),
    name,
    status: pickString(record.status) || "unknown",
    owner: pickString(record.owner) || pickString(record.team) || "Platform",
    description:
      pickString(record.description) || pickString(record.summary) || "",
    icon,
    risky: Boolean(record.risky ?? record.auditSensitive ?? false),
  };
};

const mapAdminUserItem = (item: unknown): AdminAdminUserItem => {
  const record = asRecord(item) ?? {};
  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.adminUserId),
    name: pickString(record.name) || "Admin user",
    email: pickString(record.email),
    role: pickString(record.role) || "Support",
    status: pickString(record.status) || "active",
  };
};

const mapSupportTicketRow = (item: unknown): AdminSupportTicketRow => {
  const record = asRecord(item) ?? {};
  const business = asRecord(record.business) ?? {};
  const assignedAdmin = asRecord(record.assignedAdmin) ?? {};

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.ticketId) ||
      "ticket",
    subject:
      pickString(record.title) ||
      pickString(record.subject) ||
      "Support ticket",
    business:
      pickString(business.name) ||
      pickString(record.businessName) ||
      pickString(record.business),
    priority: clampSupportSeverity(record.severity ?? record.priority),
    status: clampSupportStatus(record.status),
    category:
      pickString(record.issueType) || pickString(record.category) || "general",
    assignee:
      pickString(assignedAdmin.name) ||
      pickString(record.assignee) ||
      pickString(record.assignedTo) ||
      null,
    createdAt: formatDateTime(record.createdAt) || pickString(record.createdAt),
    updatedAt:
      formatDateTime(record.updatedAt) ||
      formatDateTime(record.lastActivityAt) ||
      pickString(record.updatedAt),
    messages: pickNumber(
      record.messagesCount ?? record.messages ?? record.repliesCount,
      0,
    ),
    internalNotes: toList(record.internalNotes ?? record.notes)
      .map((note) => {
        const parsed = asRecord(note) ?? {};
        return (
          pickString(parsed.body) || pickString(parsed.note) || pickString(note)
        );
      })
      .filter(Boolean),
  };
};

const mapSupportMessage = (
  item: unknown,
  index: number,
): AdminSupportMessage => {
  const record = asRecord(item) ?? {};
  const sender = pickString(record.sender).toLowerCase();

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      `support_message_${index}`,
    sender:
      sender === "business" || sender === "support" || sender === "system"
        ? sender
        : "support",
    author:
      pickString(record.author) ||
      pickString(asRecord(record.user)?.name) ||
      pickString(asRecord(record.admin)?.name) ||
      "System",
    body: pickString(record.body) || pickString(record.message) || "",
    time:
      formatDateTime(record.createdAt) ||
      formatDateTime(record.time) ||
      pickString(record.time),
  };
};

const mapSupportTicketDetail = (
  payload: unknown,
  ticketId: string,
): AdminSupportTicketDetail => {
  const record = asRecord(payload) ?? {};
  const business = asRecord(record.business) ?? {};
  const reporter = asRecord(record.reporter) ?? {};
  const customer = asRecord(record.customer) ?? {};
  const conversation = asRecord(record.conversation);
  const booking = asRecord(record.booking);

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.ticketId) ||
      ticketId,
    title:
      pickString(record.title) ||
      pickString(record.subject) ||
      "Support ticket",
    business:
      pickString(business.name) ||
      pickString(record.businessName) ||
      pickString(record.business),
    reporter:
      pickString(reporter.name) ||
      pickString(record.reporterName) ||
      pickString(record.reporter),
    customer:
      pickString(customer.name) ||
      pickString(record.customerName) ||
      pickString(record.customer),
    status:
      clampSupportStatus(record.status) === "in_progress"
        ? "reviewing"
        : (clampSupportStatus(
            record.status,
          ) as AdminSupportTicketDetail["status"]),
    severity:
      clampSupportSeverity(record.severity ?? record.priority) === "urgent"
        ? "critical"
        : (clampSupportSeverity(
            record.severity ?? record.priority,
          ) as AdminSupportTicketDetail["severity"]),
    issueType:
      pickString(record.issueType) || pickString(record.category) || "other",
    createdAt: formatDateTime(record.createdAt) || pickString(record.createdAt),
    updatedAt:
      formatDateTime(record.updatedAt) ||
      formatDateTime(record.lastActivityAt) ||
      pickString(record.updatedAt),
    linkedConversation:
      pickString(conversation?.id) ||
      pickString(conversation?._id) ||
      pickString(record.linkedConversation) ||
      pickString(record.conversationId),
    linkedBooking:
      pickString(booking?.id) ||
      pickString(booking?._id) ||
      pickString(record.linkedBooking) ||
      pickString(record.bookingId),
    attachments: toList(record.attachments)
      .map((attachment) => {
        const parsed = asRecord(attachment) ?? {};
        return (
          pickString(parsed.fileName) ||
          pickString(parsed.name) ||
          pickString(parsed.url) ||
          pickString(attachment)
        );
      })
      .filter(Boolean),
    messages: toList(record.messages ?? record.thread).map(mapSupportMessage),
  };
};

const mapHealthPageData = (payload: unknown): AdminHealthPageData => {
  const record = asRecord(payload) ?? {};
  const metrics = asRecord(record.metrics) ?? {};

  const healthMetrics: AdminHealthMetric[] = [
    {
      label: "API uptime",
      value: formatPercent(metrics.apiUptime ?? record.apiUptime),
      target: "99.9%",
      status: "good",
    },
    {
      label: "Average response",
      value:
        pickString(metrics.avgResponse ?? record.avgResponse) ||
        `${pickNumber(metrics.apiLatencyMs ?? record.apiLatencyMs, 0)}ms`,
      target: "<200ms",
      status: "good",
    },
    {
      label: "Error rate",
      value: formatPercent(metrics.errorRate ?? record.errorRate),
      target: "<1%",
      status: "good",
    },
    {
      label: "SMS delivery",
      value: formatPercent(metrics.smsDeliveryRate ?? record.smsDeliveryRate),
      target: "99%",
      status:
        pickString(record.smsStatus ?? metrics.smsStatus).toLowerCase() ===
        "degraded"
          ? "warning"
          : "good",
    },
  ];

  const services: AdminHealthService[] = toList(
    record.services ?? record.integrations,
  ).map((item) => {
    const service = asRecord(item) ?? {};
    const status = pickString(service.status).toLowerCase();

    return {
      name: pickString(service.name) || "Service",
      status:
        status === "healthy" || status === "degraded" || status === "unknown"
          ? status
          : "unknown",
      latency:
        pickString(service.latency) || `${pickNumber(service.latencyMs, 0)}ms`,
      checked:
        formatDateTime(service.lastCheckedAt) ||
        pickString(service.checked) ||
        pickString(service.lastCheckedAt),
    };
  });

  const jobs: AdminHealthJob[] = toList(record.jobs).map((item) => {
    const job = asRecord(item) ?? {};
    const status = pickString(job.status).toLowerCase();

    return {
      job: pickString(job.job) || pickString(job.name) || "job",
      status:
        status === "healthy" || status === "running" || status === "failed"
          ? status
          : "healthy",
      attempts: pickNumber(job.attempts ?? job.retryCount, 0),
      lastRun:
        formatDateTime(job.lastRunAt ?? job.lastRun) || pickString(job.lastRun),
    };
  });

  const webhooks: AdminHealthWebhook[] = toList(record.webhooks).map((item) => {
    const webhook = asRecord(item) ?? {};
    const status = pickString(webhook.status).toLowerCase();

    return {
      provider: pickString(webhook.provider) || "Provider",
      event: pickString(webhook.event) || "event",
      count: pickNumber(webhook.count ?? webhook.failures, 0),
      status:
        status === "retry_ready" ||
        status === "investigating" ||
        status === "unknown" ||
        status === "healthy"
          ? status
          : "unknown",
    };
  });

  return {
    metrics: healthMetrics,
    services,
    jobs,
    webhooks,
  };
};

export {
  mapAdminUserItem,
  mapFeatureFlagItem,
  mapFeedbackItem,
  mapFeedbackMetric,
  mapHealthPageData,
  mapIntegrationItem,
  mapIntelligenceMetric,
  mapIntelligenceRecommendation,
  mapIntelligenceRisk,
  mapPlanItem,
  mapPromptVersion,
  mapSettingsPageData,
  mapSupportTicketDetail,
  mapSupportTicketRow,
  mapSystemJob,
  mapSystemWebhook,
  mapTemplateItem,
  mapWaitlistDetail,
  mapWaitlistRow,
};
