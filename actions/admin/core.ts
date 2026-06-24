import type {
  AdminBooking,
  AdminBookingDetail,
  AdminBusinessDetail,
  AdminBusinessDetailPageData,
  AdminBusinessUsageData,
  AdminBusinessRow,
  AdminHealthJob,
  AdminHealthMetric,
  AdminHealthPageData,
  AdminHealthService,
  AdminHealthWebhook,
  AdminLogsPageData,
  AdminRevenueMetric,
  AdminRevenuePageData,
  AdminRevenuePlanPoint,
  AdminRevenueTrendPoint,
  AdminRevenueBusinessGrowth,
  AdminConversationDetail,
  AdminConversationDetailPageData,
  AdminConversationMessage,
  AdminConversationReviewStatus,
  AdminConversationsPageData,
  AdminConversationRow,
  AdminListQuery,
  AdminMiraSummaryPageData,
  AdminOverviewAlert,
  AdminOverviewFailedPayment,
  AdminOverviewIntegrationHealth,
  AdminOverviewMetricStatus,
  AdminOverviewMiraHealthItem,
  AdminOverviewPageData,
  AdminOverviewRecentBusiness,
  AdminOverviewRiskBusiness,
  AdminOverviewStat,
  AdminProviderDetail,
  AdminProviderDetailPageData,
  AdminProviderMetric,
  AdminProviderRow,
  AdminProviderStatus,
  AdminProviderTimelineItem,
  AdminProvidersPageData,
  AdminAuditLogRow,
  AdminSupportDetailPageData,
  AdminSupportMessage,
  AdminSupportPageData,
  AdminSupportSeverity,
  AdminSupportStatus,
  AdminSupportTicketDetail,
  AdminSupportTicketRow,
  AdminBillingInvoiceRow,
  AdminBillingPaymentRow,
  AdminBillingPlanRow,
  AdminBillingSubscriptionRow,
  AdminMessagingMetric,
  AdminMessagingPageData,
  AdminMessagingProvider,
  AdminMessagingUsage,
  AdminGuestDetailPageData,
  AdminGuestMetric,
  AdminGuestRow,
  AdminGuestSentiment,
  AdminGuestTimelineItem,
  AdminGuestsPageData,
  AdminFeedbackItem,
  AdminFeedbackMetric,
  AdminFeedbackMetricIcon,
  AdminFeedbackPageData,
  AdminFeedbackSentiment,
  AdminFeedbackType,
  AdminSettingsPageData,
  AdminFeatureFlagItem,
  AdminSearchResult,
  AdminSearchType,
  AdminIntelligenceMetric,
  AdminIntelligencePageData,
  AdminIntelligenceRecommendationItem,
  AdminIntelligenceRiskItem,
  AdminWaitlistDetail,
  AdminWaitlistDetailPageData,
  AdminWaitlistMetric,
  AdminWaitlistOpportunity,
  AdminWaitlistPageData,
  AdminWaitlistRow,
  AdminWaitlistStatus,
  AdminSystemJob,
  AdminSystemJobsMetric,
  AdminSystemJobsPageData,
  AdminSystemJobStatus,
  AdminSystemWebhook,
  AdminSystemWebhooksMetric,
  AdminSystemWebhooksPageData,
  AdminSystemWebhookStatus,
  AdminSettingsPlanItem,
  AdminSettingsPlanMetric,
  AdminSettingsPlansPageData,
  AdminSettingsAiPageData,
  AdminAiPromptVersion,
  AdminTemplateItem,
  AdminTemplateMetric,
  AdminSettingsTemplatesPageData,
  AdminIntegrationItem,
  AdminSettingsIntegrationsPageData,
  AdminAdminUserItem,
  AdminAdminUserMetric,
  AdminSettingsAdminUsersPageData,
  BookingMetric,
  BookingStatus,
  BookingSource,
  BookingTimelineItem,
  BusinessListItem,
  BusinessMetric,
  BusinessStatus,
  MiraConversationCost,
  MiraFailure,
  MiraLanguageUsage,
  MiraMetric,
  MiraModelUsage,
  MiraStatus,
  MiraToolUsage,
} from "@/types/admin";
import {
  asArray,
  asRecord,
  buildAdminQueryParams,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatPercent,
  getActionErrorMessage,
  pickNumber,
  pickString,
  toList,
} from "@/lib/admin/data";

type PaginatedResponse<T> = {
  data?: T[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

const clampBookingStatus = (value: unknown): BookingStatus => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "confirmed" ||
    candidate === "completed" ||
    candidate === "failed" ||
    candidate === "cancelled" ||
    candidate === "no_show"
  ) {
    return candidate;
  }
  if (candidate === "no-show") return "no_show";
  return "confirmed";
};

const clampBookingSource = (value: unknown): BookingSource => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "mira" ||
    candidate === "dashboard" ||
    candidate === "manual" ||
    candidate === "walk_in"
  ) {
    return candidate;
  }
  if (candidate === "walk-in") return "walk_in";
  return "mira";
};

const clampBusinessStatus = (value: unknown): BusinessStatus => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "active" ||
    candidate === "trial" ||
    candidate === "paused" ||
    candidate === "churned"
  ) {
    return candidate;
  }
  return "active";
};

const clampMiraStatus = (value: unknown): MiraStatus => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "active" ||
    candidate === "paused" ||
    candidate === "degraded" ||
    candidate === "inactive"
  ) {
    return candidate;
  }
  return "active";
};

const clampRisk = (value: unknown): "low" | "medium" | "high" => {
  const candidate = pickString(value).toLowerCase();
  if (candidate === "low" || candidate === "medium" || candidate === "high") {
    return candidate;
  }
  return "low";
};

const clampPlan = (
  value: unknown,
): "Starter" | "Pro" | "Enterprise" | "Trial" => {
  const candidate = pickString(value);
  if (
    candidate === "Starter" ||
    candidate === "Pro" ||
    candidate === "Enterprise" ||
    candidate === "Trial"
  ) {
    return candidate;
  }
  return "Pro";
};

const clampConversationStatus = (
  value: unknown,
): AdminConversationRow["status"] => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "resolved" ||
    candidate === "escalated" ||
    candidate === "failed" ||
    candidate === "active"
  ) {
    return candidate;
  }
  if (candidate === "error") return "failed";
  return "active";
};

const clampConversationReviewStatus = (
  value: unknown,
): AdminConversationReviewStatus => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "unreviewed" ||
    candidate === "reviewed" ||
    candidate === "needs_follow_up"
  ) {
    return candidate;
  }
  if (candidate === "needs-follow-up") return "needs_follow_up";
  return "unreviewed";
};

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

const mapBooking = (item: unknown): AdminBooking => {
  const record = asRecord(item) ?? {};
  const business = asRecord(record.business);
  const customer = asRecord(record.customer);
  const provider = asRecord(record.provider);
  const service = asRecord(record.service);

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.bookingId) ||
      "booking",
    business:
      pickString(business?.name) ||
      pickString(record.businessName) ||
      pickString(record.business),
    customer:
      pickString(customer?.name) ||
      pickString(record.customerName) ||
      pickString(record.customer),
    service:
      pickString(service?.name) ||
      pickString(record.serviceName) ||
      pickString(record.service),
    provider:
      pickString(provider?.name) ||
      pickString(record.providerName) ||
      pickString(record.provider),
    dateTime:
      formatDateTime(record.dateTime) ||
      formatDateTime(record.scheduledAt) ||
      formatDateTime(record.startAt) ||
      pickString(record.dateTime),
    status: clampBookingStatus(record.status),
    source: clampBookingSource(record.source),
    amount:
      formatCurrency(record.amount) ||
      formatCurrency(
        record.amountCents ? pickNumber(record.amountCents) / 100 : undefined,
      ) ||
      pickString(record.amount),
    createdAt:
      formatDateTime(record.createdAt) ||
      formatDate(record.createdAt) ||
      pickString(record.createdAt),
    issue:
      pickString(record.issue) ||
      pickString(record.failureReason) ||
      pickString(record.cancellationReason),
  };
};

const mapBookingDetail = (payload: unknown): AdminBookingDetail => {
  const record = asRecord(payload) ?? {};
  const business = asRecord(record.business);
  const customer = asRecord(record.customer);
  const provider = asRecord(record.provider);
  const service = asRecord(record.service);
  const linkedConversation = asRecord(record.conversation);
  const linkedTicket = asRecord(record.supportTicket);
  const timelineSource = asArray(record.timeline).length
    ? asArray(record.timeline)
    : asArray(record.statusHistory);

  const timeline: BookingTimelineItem[] = timelineSource.map((entry, index) => {
    const item = asRecord(entry) ?? {};
    const source = pickString(item.source).toLowerCase();

    return {
      id: pickString(item.id) || pickString(item._id) || `timeline_${index}`,
      title:
        pickString(item.title) ||
        pickString(item.status) ||
        pickString(item.event) ||
        "Booking event",
      description:
        pickString(item.description) ||
        pickString(item.note) ||
        pickString(item.reason) ||
        "Booking state updated.",
      time:
        formatDateTime(item.time) ||
        formatDateTime(item.createdAt) ||
        pickString(item.time),
      source:
        source === "system" || source === "business" || source === "mira"
          ? (source as "mira" | "system" | "business")
          : "system",
    };
  });

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.bookingId) ||
      "booking",
    business:
      pickString(business?.name) ||
      pickString(record.businessName) ||
      pickString(record.business),
    customer:
      pickString(customer?.name) ||
      pickString(record.customerName) ||
      pickString(record.customer),
    provider:
      pickString(provider?.name) ||
      pickString(record.providerName) ||
      pickString(record.provider),
    service:
      pickString(service?.name) ||
      pickString(record.serviceName) ||
      pickString(record.service),
    dateTime:
      formatDateTime(record.dateTime) ||
      formatDateTime(record.scheduledAt) ||
      formatDateTime(record.startAt) ||
      pickString(record.dateTime),
    status: clampBookingStatus(record.status),
    source: clampBookingSource(record.source),
    amount:
      formatCurrency(record.amount) ||
      formatCurrency(
        record.amountCents ? pickNumber(record.amountCents) / 100 : undefined,
      ) ||
      pickString(record.amount),
    paymentStatus:
      pickString(record.paymentStatus) ||
      pickString(record.payment_state) ||
      "unknown",
    createdAt: formatDateTime(record.createdAt) || pickString(record.createdAt),
    relatedConversation:
      pickString(linkedConversation?.id) ||
      pickString(linkedConversation?._id) ||
      pickString(record.relatedConversation) ||
      pickString(record.conversationId),
    relatedTicket:
      pickString(linkedTicket?.id) ||
      pickString(linkedTicket?._id) ||
      pickString(record.relatedTicket) ||
      pickString(record.supportTicketId),
    timeline,
  };
};

const mapBusinessListItem = (
  item: unknown,
  fallbackTitle: string,
): BusinessListItem => {
  const record = asRecord(item) ?? {};

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.bookingId) ||
      pickString(record.conversationId) ||
      pickString(record.ticketId) ||
      pickString(record.auditLogId) ||
      fallbackTitle,
    title:
      pickString(record.title) ||
      pickString(record.name) ||
      pickString(record.subject) ||
      fallbackTitle,
    subtitle:
      pickString(record.subtitle) ||
      pickString(record.description) ||
      pickString(record.lastMessagePreview) ||
      pickString(record.message) ||
      "",
    status:
      pickString(record.status) ||
      pickString(record.severity) ||
      pickString(record.type) ||
      "info",
    meta:
      formatDateTime(record.updatedAt) ||
      formatDateTime(record.createdAt) ||
      pickString(record.meta) ||
      pickString(record.amount) ||
      "",
  };
};

const mapBusinessDetail = (
  payload: unknown,
  businessId: string,
): AdminBusinessDetailPageData => {
  const record = asRecord(payload) ?? {};
  const businessRecord = asRecord(record.business) ?? record;
  const owner = asRecord(record.owner) ?? asRecord(businessRecord.owner) ?? {};
  const plan = asRecord(record.plan) ?? {};
  const metricsRecord = asRecord(record.metrics) ?? {};

  const business: AdminBusinessDetail = {
    id:
      pickString(businessRecord.id) ||
      pickString(businessRecord._id) ||
      businessId,
    name: pickString(businessRecord.name) || "Business",
    status: clampBusinessStatus(businessRecord.status),
    miraStatus: clampMiraStatus(
      businessRecord.miraStatus ?? businessRecord.mira_status,
    ),
    plan: pickString(plan.name) || pickString(businessRecord.plan) || "Plan",
    mrr:
      formatCurrency(plan.mrr) ||
      formatCurrency(metricsRecord.mrr) ||
      pickString(businessRecord.mrr) ||
      "$0",
    owner: {
      name: pickString(owner.name) || "Owner",
      email: pickString(owner.email),
      phone: pickString(owner.phone) || pickString(owner.mobile_number),
    },
    createdAt:
      formatDate(businessRecord.createdAt) ||
      pickString(businessRecord.createdAt),
    lastActivity:
      formatDateTime(businessRecord.lastActivityAt) ||
      pickString(businessRecord.lastActivityAt) ||
      "",
    healthScore: pickNumber(
      businessRecord.healthScore ?? businessRecord.health_score,
      0,
    ),
    risk: clampRisk(businessRecord.risk ?? businessRecord.riskLevel),
  };

  const metrics: BusinessMetric[] = [
    {
      labelKey: "conversations",
      value: new Intl.NumberFormat("en-US").format(
        pickNumber(
          metricsRecord.totalConversations ?? metricsRecord.conversations,
        ),
      ),
      change: pickString(metricsRecord.conversationsChange, ""),
      icon: "messages",
    },
    {
      labelKey: "bookings",
      value: new Intl.NumberFormat("en-US").format(
        pickNumber(
          metricsRecord.totalBookings ?? metricsRecord.bookingsThisMonth,
        ),
      ),
      change: pickString(metricsRecord.bookingsChange, ""),
      icon: "bookings",
    },
    {
      labelKey: "resolution",
      value: formatPercent(metricsRecord.aiResolutionRate),
      change: pickString(metricsRecord.aiResolutionRateChange, ""),
      icon: "resolution",
    },
    {
      labelKey: "tickets",
      value: new Intl.NumberFormat("en-US").format(
        pickNumber(
          metricsRecord.openSupportTickets ?? metricsRecord.supportTickets,
        ),
      ),
      change: pickString(metricsRecord.supportTicketsChange, ""),
      icon: "tickets",
    },
  ];

  return {
    business,
    metrics,
    conversations: toList(
      record.recentConversations ?? record.conversations,
    ).map((item) => mapBusinessListItem(item, "Conversation")),
    bookings: toList(record.recentBookings ?? record.bookings).map((item) =>
      mapBusinessListItem(item, "Booking"),
    ),
    supportTickets: toList(
      record.recentSupportTickets ?? record.supportTickets,
    ).map((item) => mapBusinessListItem(item, "Support ticket")),
    auditLogs: toList(record.recentAuditLogs ?? record.auditLogs).map((item) =>
      mapBusinessListItem(item, "Audit log"),
    ),
  };
};

const mapBusinessMetrics = (
  summaryPayload: unknown,
  usagePayload: unknown,
  detailPayload?: unknown,
): BusinessMetric[] => {
  const summaryWrapper = asRecord(summaryPayload) ?? {};
  const usageWrapper = asRecord(usagePayload) ?? {};
  const summary = asRecord(summaryWrapper.data) ?? summaryWrapper;
  const usage = asRecord(usageWrapper.data) ?? usageWrapper;
  const detail = asRecord(detailPayload) ?? {};
  const detailBusiness = asRecord(detail.business) ?? detail;
  const detailMetrics = asRecord(detail.metrics) ?? {};
  const totalConversations = pickNumber(
    usage.conversationsThisMonth ??
      summary.conversations ??
      summary.totalConversations ??
      detailMetrics.conversationsThisMonth ??
      detailMetrics.totalConversations,
  );
  const resolvedConversations = pickNumber(
    summary.resolvedConversations ?? detailMetrics.resolvedConversations,
    NaN,
  );
  const resolutionRate =
    usage.aiResolutionRate ??
    summary.aiResolutionRateEstimate ??
    detailBusiness.aiResolutionRateEstimate ??
    detailMetrics.aiResolutionRate ??
    (Number.isFinite(resolvedConversations) && totalConversations > 0
      ? resolvedConversations / totalConversations
      : undefined);

  return [
    {
      labelKey: "conversations",
      value: new Intl.NumberFormat("en-US").format(
        totalConversations,
      ),
      change: pickString(
        usage.conversationsThisMonthLabel ??
          usage.periodLabel ??
          summary.conversationsLabel,
        "",
      ),
      icon: "messages",
    },
    {
      labelKey: "bookings",
      value: new Intl.NumberFormat("en-US").format(
        pickNumber(
          usage.bookingsThisMonth ??
            summary.bookings ??
            summary.totalBookings ??
            detailMetrics.bookingsThisMonth ??
            detailMetrics.totalBookings,
        ),
      ),
      change: pickString(
        usage.bookingsThisMonthLabel ??
          usage.periodLabel ??
          summary.bookingsLabel,
        "",
      ),
      icon: "bookings",
    },
    {
      labelKey: "resolution",
      value: formatPercent(resolutionRate) || "0%",
      change: pickString(
        usage.aiCost
          ? `AI cost ${formatCurrency(usage.aiCost)}`
          : usage.aiTokens
            ? `${new Intl.NumberFormat("en-US").format(
                pickNumber(usage.aiTokens),
              )} tokens`
            : Number.isFinite(resolvedConversations)
              ? `${new Intl.NumberFormat("en-US").format(
                  resolvedConversations,
                )} resolved`
            : "",
        "",
      ),
      icon: "resolution",
    },
    {
      labelKey: "tickets",
      value: new Intl.NumberFormat("en-US").format(
        pickNumber(
          summary.supportTickets ??
            summary.openSupportTickets ??
            detailBusiness.openSupportTickets ??
            detailMetrics.openSupportTickets,
        ),
      ),
      change: pickString(summary.supportTicketsLabel, ""),
      icon: "tickets",
    },
  ];
};

const mapBusinessUsageData = (payload: unknown): AdminBusinessUsageData => {
  const wrapper = asRecord(payload) ?? {};
  const usage = asRecord(wrapper.data) ?? wrapper;
  const periodStart = pickString(usage.periodStart);
  const periodEnd = pickString(usage.periodEnd);
  const periodLabel =
    periodStart && periodEnd
      ? `${formatDate(periodStart)} - ${formatDate(periodEnd)}`
      : pickString(usage.periodLabel) || "Current period";

  return {
    periodLabel,
    bookingsThisMonth: new Intl.NumberFormat("en-US").format(
      pickNumber(usage.bookingsThisMonth ?? usage.totalBookingsThisMonth),
    ),
    confirmedBookingsThisMonth: new Intl.NumberFormat("en-US").format(
      pickNumber(
        usage.confirmedBookingsThisMonth ??
          usage.confirmedBookings ??
          usage.completedBookings,
      ),
    ),
    conversationsThisMonth: new Intl.NumberFormat("en-US").format(
      pickNumber(usage.conversationsThisMonth ?? usage.totalConversationsThisMonth),
    ),
    messagesThisMonth: new Intl.NumberFormat("en-US").format(
      pickNumber(usage.messagesThisMonth ?? usage.totalMessagesThisMonth),
    ),
    aiTokensThisMonth: new Intl.NumberFormat("en-US").format(
      pickNumber(
        usage.aiTokensThisMonth ??
          usage.aiTokens ??
          usage.totalAiTokens,
      ),
    ),
    aiCostThisMonth:
      formatCurrency(
        usage.aiCostThisMonth ??
          usage.aiCost ??
          usage.totalAiCost,
      ) || "$0",
    providerSeatCharge:
      formatCurrency(
        usage.providerSeatChargeUsd ??
          usage.providerSeatSubscriptionAmount ??
          usage.providerSeatAmountUsd,
      ) || "$0",
    usageRevenueEstimate:
      formatCurrency(
        usage.usageRevenueEstimateUsd ??
          usage.usageRevenueEstimate ??
          usage.estimatedUsageRevenueUsd,
      ) || "$0",
    totalEstimatedMonthlyRevenue:
      formatCurrency(
        usage.totalEstimatedMonthlyRevenueUsd ??
          usage.totalEstimatedRevenueUsd ??
          usage.totalEstimatedMonthlyRevenue,
      ) || "$0",
    aiResolutionRate:
      formatPercent(
        usage.aiResolutionRateEstimate ?? usage.aiResolutionRate,
      ) || "0%",
  };
};

const mapBusinessRow = (item: unknown): AdminBusinessRow => {
  const record = asRecord(item) ?? {};
  const owner =
    asRecord(record.owner) ??
    asRecord(record.user) ??
    asRecord(record.primaryUser) ??
    {};
  const metrics = asRecord(record.metrics) ?? {};

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.businessId) ||
      "business",
    name: pickString(record.name) || "Business",
    owner:
      pickString(owner.name) ||
      pickString(record.ownerName) ||
      pickString(record.owner),
    email:
      pickString(owner.email) ||
      pickString(record.email) ||
      pickString(record.ownerEmail),
    phone:
      pickString(owner.phone) ||
      pickString(owner.mobile_number) ||
      pickString(record.phone) ||
      pickString(record.mobile_number),
    status: clampBusinessStatus(record.status),
    plan: clampPlan(
      asRecord(record.plan)?.name ?? record.planName ?? record.plan,
    ),
    messagesThisMonth: pickNumber(
      metrics.messagesThisMonth ??
        metrics.totalMessages ??
        record.messagesThisMonth,
    ),
    bookingsThisMonth: pickNumber(
      metrics.bookingsThisMonth ?? record.bookingsThisMonth,
    ),
    aiResolution: Math.round(
      pickNumber(metrics.aiResolutionRate ?? record.aiResolutionRate) <= 1
        ? pickNumber(metrics.aiResolutionRate ?? record.aiResolutionRate) * 100
        : pickNumber(metrics.aiResolutionRate ?? record.aiResolutionRate),
    ),
    healthScore: pickNumber(record.healthScore ?? record.health_score),
    risk: clampRisk(record.risk ?? record.riskLevel),
    revenue:
      formatCurrency(
        metrics.mrr ?? record.mrr ?? record.revenue ?? record.revenueThisMonth,
      ) || "$0",
    joinedAt: formatDate(record.createdAt) || pickString(record.createdAt),
    lastActivity:
      formatDateTime(record.lastActivityAt) ||
      pickString(record.lastActivityAt) ||
      "",
    miraStatus: clampMiraStatus(record.miraStatus ?? record.mira_status),
    atRiskReason:
      pickString(record.atRiskReason) ||
      pickString(record.riskReason) ||
      "Operational review",
  };
};

const mapConversationRow = (item: unknown): AdminConversationRow => {
  const record = asRecord(item) ?? {};
  const business = asRecord(record.business) ?? {};
  const customer = asRecord(record.customer) ?? asRecord(record.guest) ?? {};
  const lastMessage = asRecord(record.lastMessage) ?? {};

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.conversationId) ||
      "conversation",
    business:
      pickString(business.name) ||
      pickString(record.businessName) ||
      pickString(record.business),
    customer:
      pickString(customer.name) ||
      pickString(record.customerName) ||
      pickString(record.guestName) ||
      pickString(record.customer),
    phone:
      pickString(customer.phone) ||
      pickString(customer.mobile_number) ||
      pickString(record.phone) ||
      pickString(record.customerPhone),
    lastMessage:
      pickString(lastMessage.body) ||
      pickString(lastMessage.text) ||
      pickString(record.lastMessagePreview) ||
      pickString(record.lastMessage) ||
      "",
    status: clampConversationStatus(record.status),
    aiHandled:
      Boolean(record.aiHandled) ||
      Boolean(record.aiResolved) ||
      pickString(record.resolutionSource).toLowerCase() === "ai",
    escalated: Boolean(record.escalated),
    intent: pickString(record.intent) || "unknown",
    aiCost:
      formatCurrency(record.aiCost ?? record.totalAiCost ?? record.cost) ||
      pickString(record.aiCost),
    reviewStatus: clampConversationReviewStatus(
      record.reviewStatus ?? record.review_state,
    ),
    bookingCreated:
      Boolean(record.bookingCreated) ||
      Boolean(record.hasBooking) ||
      Boolean(record.booking),
    time:
      formatDateTime(record.lastActivityAt) ||
      formatDateTime(record.updatedAt) ||
      formatDateTime(record.createdAt) ||
      pickString(record.time),
  };
};

const mapConversationMessage = (
  item: unknown,
  index: number,
): AdminConversationMessage => {
  const record = asRecord(item) ?? {};
  const sender = pickString(record.sender).toLowerCase();

  return {
    id: pickString(record.id) || pickString(record._id) || `message_${index}`,
    sender:
      sender === "customer" || sender === "mira" || sender === "system"
        ? sender
        : sender === "assistant"
          ? "mira"
          : "customer",
    body: pickString(record.body) || pickString(record.text) || "",
    time:
      formatDateTime(record.createdAt) ||
      formatDateTime(record.time) ||
      pickString(record.time),
    aiCost:
      formatCurrency(record.aiCost ?? record.cost) || pickString(record.aiCost),
    toolCalls: toList(record.toolCalls)
      .map((tool) => pickString(tool))
      .filter(Boolean),
  };
};

const mapConversationDetail = (
  payload: unknown,
  conversationId: string,
): AdminConversationDetail => {
  const record = asRecord(payload) ?? {};
  const business = asRecord(record.business) ?? {};
  const customer = asRecord(record.customer) ?? asRecord(record.guest) ?? {};
  const booking = asRecord(record.booking);
  const supportTicket = asRecord(record.supportTicket);
  const ai = asRecord(record.ai) ?? {};

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.conversationId) ||
      conversationId,
    business:
      pickString(business.name) ||
      pickString(record.businessName) ||
      pickString(record.business),
    customer:
      pickString(customer.name) ||
      pickString(record.customerName) ||
      pickString(record.guestName) ||
      pickString(record.customer),
    phone:
      pickString(customer.phone) ||
      pickString(customer.mobile_number) ||
      pickString(record.phone),
    channel: pickString(record.channel) || "SMS",
    status: clampConversationStatus(record.status),
    intent: pickString(record.intent) || "unknown",
    aiResolved: Boolean(record.aiResolved),
    escalated: Boolean(record.escalated),
    createdAt: formatDateTime(record.createdAt) || pickString(record.createdAt),
    lastActivity:
      formatDateTime(record.lastActivityAt) ||
      formatDateTime(record.updatedAt) ||
      pickString(record.lastActivityAt),
    booking: booking
      ? {
          id:
            pickString(booking.id) ||
            pickString(booking._id) ||
            pickString(booking.bookingId),
          service:
            pickString(asRecord(booking.service)?.name) ||
            pickString(booking.serviceName) ||
            pickString(booking.service),
          time:
            formatDateTime(
              booking.dateTime ?? booking.scheduledAt ?? booking.startAt,
            ) || pickString(booking.time),
          status: pickString(booking.status) || "unknown",
        }
      : undefined,
    supportTicket: supportTicket
      ? {
          id:
            pickString(supportTicket.id) ||
            pickString(supportTicket._id) ||
            pickString(supportTicket.ticketId),
          title:
            pickString(supportTicket.title) ||
            pickString(supportTicket.subject) ||
            "Support ticket",
          severity: pickString(supportTicket.severity) || "medium",
        }
      : undefined,
    ai: {
      totalCost:
        formatCurrency(ai.totalCost ?? ai.cost ?? record.aiCost) ||
        pickString(ai.totalCost),
      totalTokens: new Intl.NumberFormat("en-US").format(
        pickNumber(ai.totalTokens ?? ai.tokens ?? record.totalTokens, 0),
      ),
      modelCalls: pickNumber(ai.modelCalls ?? ai.modelCallCount, 0),
      toolCalls: pickNumber(ai.toolCalls ?? ai.toolCallCount, 0),
      models: toList(ai.models)
        .map((model) => pickString(model))
        .filter(Boolean),
      fallbackUsed: Boolean(ai.fallbackUsed ?? record.fallbackUsed),
      averageResponseTime:
        pickString(ai.averageResponseTime) ||
        `${pickNumber(ai.responseTimeMs ?? ai.averageResponseTimeMs, 0)}ms`,
    },
    messages: toList(record.messages).map(mapConversationMessage),
  };
};

const clampProviderStatus = (value: unknown): AdminProviderStatus => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "active" ||
    candidate === "time_off" ||
    candidate === "inactive"
  ) {
    return candidate;
  }
  if (candidate === "time-off" || candidate === "time off") {
    return "time_off";
  }
  return "active";
};

const clampGuestSentiment = (value: unknown): AdminGuestSentiment => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "positive" ||
    candidate === "neutral" ||
    candidate === "at_risk"
  ) {
    return candidate;
  }
  if (candidate === "at-risk" || candidate === "risk") {
    return "at_risk";
  }
  return "neutral";
};

const mapProviderRow = (item: unknown): AdminProviderRow => {
  const record = asRecord(item) ?? {};
  const business = asRecord(record.business) ?? {};
  const user = asRecord(record.user) ?? {};
  const metrics =
    asRecord(record.quickMetrics) ??
    asRecord(record.metrics) ??
    {};

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.providerId) ||
      "provider",
    name:
      pickString(record.providerDisplayName) ||
      pickString(user.name) ||
      pickString(record.name) ||
      pickString(record.fullName) ||
      pickString(record.providerName) ||
      "Provider",
    business:
      pickString(business.name) ||
      pickString(record.businessName) ||
      pickString(record.business) ||
      "Business",
    services: toList(record.services ?? metrics.services)
      .map((service) => {
        const parsed = asRecord(service) ?? {};
        return (
          pickString(parsed.name) ||
          pickString(parsed.title) ||
          pickString(service)
        );
      })
      .filter(Boolean),
    status: clampProviderStatus(
      record.status ?? record.availabilityStatus ?? record.providerStatus,
    ),
    bookings: pickNumber(
      metrics.bookingsThisMonth ??
        metrics.totalBookingsThisMonth ??
        metrics.totalBookings ??
        record.bookingsThisMonth ??
        record.bookings,
      0,
    ),
    rating: pickString(metrics.rating ?? record.rating) || "0.0",
    utilization:
      pickString(metrics.utilization ?? record.utilization) ||
      formatPercent(metrics.utilizationRate ?? record.utilizationRate),
    nextAvailable:
      formatDateTime(
        record.nextAvailableAt ??
          metrics.nextAvailableAt ??
          record.nextAvailable,
      ) ||
      pickString(record.nextAvailable) ||
      "Not available",
  };
};

const mapProviderMetric = (
  labelKey: string,
  value: string,
  change = "",
): AdminProviderMetric => ({
  labelKey,
  value,
  change,
});

const mapProviderTimelineItem = (item: unknown): AdminProviderTimelineItem => {
  const record = asRecord(item) ?? {};
  const subtitle =
    pickString(record.subtitle) ||
    pickString(record.description) ||
    pickString(record.body) ||
    pickString(record.message);
  const customerName = pickString(record.customerName);
  const serviceName = pickString(record.serviceName);
  const amount =
    pickString(record.amountDisplay) ||
    (record.amount !== undefined && record.amount !== null
      ? formatCurrency(record.amount)
      : "");

  const fallbackDescription = [customerName, serviceName, amount]
    .filter(Boolean)
    .join(" | ");

  return {
    title:
      pickString(record.title) ||
      pickString(record.name) ||
      pickString(record.action) ||
      "Activity",
    description:
      subtitle || fallbackDescription || pickString(record.type) || "",
    meta:
      formatDateTime(
        record.occurredAt ??
          record.createdAt ??
          record.updatedAt ??
          record.time ??
          record.date,
      ) ||
      pickString(record.meta) ||
      "",
    status:
      pickString(record.status) ||
      pickString(record.type) ||
      pickString(record.category) ||
      "activity",
    href: pickString(record.href),
  };
};

const mapProviderDetail = (
  payload: unknown,
  providerId: string,
): AdminProviderDetailPageData => {
  const wrapper = asRecord(payload) ?? {};
  const record = asRecord(wrapper.data) ?? wrapper;
  const providerRow = mapProviderRow(record);
  const metrics =
    asRecord(record.quickMetrics) ??
    asRecord(record.metrics) ??
    {};
  const bookingsThisMonth = pickNumber(metrics.totalBookingsThisMonth, NaN);
  const totalBookings = pickNumber(metrics.totalBookings, NaN);
  const completedBookings = pickNumber(metrics.completedBookings, 0);
  const cancelledBookings = pickNumber(metrics.cancelledBookings, 0);
  const noShowBookings = pickNumber(metrics.noShowBookings, 0);
  const repeatCustomers = pickNumber(metrics.repeatCustomers, 0);

  const timeline = toList(
    record.timeline ?? record.activity ?? record.recentActivity,
  ).map(mapProviderTimelineItem);

  return {
    provider: {
      id: providerRow.id || providerId,
      name: providerRow.name,
      business: providerRow.business,
      status: providerRow.status,
      services: providerRow.services,
      bookingsThisMonth: Number.isFinite(bookingsThisMonth)
        ? bookingsThisMonth
        : Number.isFinite(totalBookings)
          ? totalBookings
          : providerRow.bookings,
      totalBookings: Number.isFinite(totalBookings)
        ? totalBookings
        : providerRow.bookings,
      completedBookings,
      cancelledBookings,
      noShowBookings,
      repeatCustomers,
      rating: providerRow.rating,
      utilization:
        providerRow.utilization || formatPercent(metrics.utilizationRate),
      revenue:
        formatCurrency(
          metrics.revenueGenerated ??
            metrics.revenueThisMonth ??
            record.revenueThisMonth ??
            record.revenue,
        ) ||
        pickString(record.revenue) ||
        "$0",
      expectedRevenue:
        formatCurrency(
          metrics.expectedRevenueGenerated ??
            record.expectedRevenueGenerated ??
            record.expectedRevenue,
        ) ||
        pickString(record.expectedRevenue) ||
        "$0",
      nextAvailable: providerRow.nextAvailable,
      lastBooking:
        formatDateTime(
          metrics.lastBookingAt ?? record.lastBookingAt ?? record.lastBooking,
        ) ||
        pickString(record.lastBooking) ||
        "No bookings yet",
    },
    timeline,
  };
};

const mapGuestRow = (item: unknown): AdminGuestRow => {
  const record = asRecord(item) ?? {};
  const business = asRecord(record.business) ?? {};
  const metrics = asRecord(record.metrics) ?? {};
  const actualRevenue =
    metrics.actualRevenueGenerated ??
    record.actualRevenueGenerated ??
    metrics.revenueGenerated ??
    record.revenueGenerated ??
    metrics.lifetimeValue ??
    record.lifetimeValue ??
    record.spend;
  const expectedRevenue =
    metrics.expectedRevenueGenerated ??
    record.expectedRevenueGenerated ??
    metrics.expectedRevenue ??
    record.expectedRevenue ??
    actualRevenue;

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.customerId) ||
      pickString(record.guestId) ||
      "guest",
    name:
      pickString(record.name) ||
      pickString(record.fullName) ||
      pickString(record.customerName) ||
      pickString(record.guestName) ||
      "Guest",
    phone:
      pickString(record.phone) ||
      pickString(record.mobile_number) ||
      pickString(record.mobileNumber),
    email: pickString(record.email),
    lastBusiness:
      pickString(business.name) ||
      pickString(record.businessName) ||
      pickString(record.lastBusiness) ||
      "Business",
    bookings: pickNumber(
      metrics.totalBookings ?? record.totalBookings ?? record.bookings,
      0,
    ),
    actualRevenue:
      formatCurrency(actualRevenue) ||
      pickString(actualRevenue) ||
      "$0",
    expectedRevenue:
      formatCurrency(expectedRevenue) ||
      pickString(expectedRevenue) ||
      "$0",
    sentiment: clampGuestSentiment(
      record.sentiment ?? record.riskStatus ?? record.healthStatus,
    ),
    lastSeen:
      formatDateTime(
        record.lastConversationAt ??
          metrics.lastConversationAt ??
          record.lastSeenAt ??
          record.lastActivityAt ??
          record.updatedAt,
      ) ||
      pickString(record.lastSeen) ||
      "",
  };
};

const mapGuestMetric = (
  labelKey: string,
  value: string,
  change = "",
): AdminGuestMetric => ({
  labelKey,
  value,
  change,
});

const mapGuestTimelineItem = (item: unknown): AdminGuestTimelineItem => {
  const record = asRecord(item) ?? {};
  return {
    title:
      pickString(record.title) ||
      pickString(record.name) ||
      pickString(record.action) ||
      "Activity",
    description:
      pickString(record.description) ||
      pickString(record.body) ||
      pickString(record.message) ||
      "",
    type:
      pickString(record.type) ||
      pickString(record.status) ||
      pickString(record.category) ||
      "activity",
    meta:
      formatDateTime(record.createdAt ?? record.time ?? record.date) ||
      pickString(record.meta) ||
      "",
  };
};

const mapGuestDetail = (
  payload: unknown,
  customerId: string,
): AdminGuestDetailPageData => {
  const record = asRecord(payload) ?? {};
  const guestRow = mapGuestRow(record);
  const metrics = asRecord(record.metrics) ?? {};

  return {
    guest: {
      id: guestRow.id || customerId,
      name: guestRow.name,
      phone: guestRow.phone,
      email: guestRow.email,
      sentiment: guestRow.sentiment,
      bookings: guestRow.bookings,
      spend: guestRow.actualRevenue,
      businesses: toList(record.businesses ?? record.linkedBusinesses)
        .map((business) => {
          const parsed = asRecord(business) ?? {};
          return (
            pickString(parsed.name) ||
            pickString(parsed.title) ||
            pickString(business)
          );
        })
        .filter(Boolean),
      preferences: toList(record.preferences ?? record.memory ?? record.notes)
        .map((preference) => {
          const parsed = asRecord(preference) ?? {};
          return (
            pickString(parsed.title) ||
            pickString(parsed.body) ||
            pickString(parsed.note) ||
            pickString(preference)
          );
        })
        .filter(Boolean),
      conversations: pickNumber(
        metrics.totalConversations ??
          record.totalConversations ??
          record.conversations,
        0,
      ),
    },
    timeline: toList(
      record.timeline ?? record.activity ?? record.recentActivity,
    ).map(mapGuestTimelineItem),
  };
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
      (pickNumber(record.score, NaN) ? `${pickNumber(record.score, 0)}/5` : ""),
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
      formatDateTime(
        record.lastRunAt ?? record.updatedAt ?? record.createdAt,
      ) ||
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
      supportEmail: pickString(record.supportEmail) || "support@lucien.ai",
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
      supportEmail: pickString(notifications.supportEmail) || "ops@lucien.ai",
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

const mapAuditLogRow = (item: unknown): AdminAuditLogRow => {
  const record = asRecord(item) ?? {};
  const actor = asRecord(record.actor) ?? {};
  const target = asRecord(record.target);
  const category = pickString(record.category).toLowerCase();
  const severity = pickString(record.severity).toLowerCase();
  const actorType = pickString(actor.type).toLowerCase();

  return {
    id: pickString(record.id) || pickString(record._id) || "log",
    timestamp:
      formatDateTime(record.createdAt ?? record.timestamp) ||
      pickString(record.timestamp),
    actor: {
      name: pickString(actor.name) || "System",
      email: pickString(actor.email),
      type:
        actorType === "admin" ||
        actorType === "business" ||
        actorType === "system"
          ? actorType
          : "system",
    },
    action: pickString(record.action) || "system.event",
    category:
      category === "auth" ||
      category === "business" ||
      category === "billing" ||
      category === "settings" ||
      category === "security" ||
      category === "system"
        ? category
        : "system",
    resource:
      pickString(record.resource) ||
      pickString(target?.name) ||
      pickString(target?.label) ||
      "Resource",
    details:
      pickString(record.details) || pickString(record.message) || "Audit event",
    ipAddress: pickString(record.ipAddress) || pickString(record.ip) || "-",
    severity:
      severity === "warning" || severity === "critical" || severity === "info"
        ? severity
        : "info",
    target: target
      ? {
          label:
            pickString(target.name) ||
            pickString(target.label) ||
            pickString(target.id) ||
            "Target",
          href: pickString(target.href),
        }
      : undefined,
    metadata: asRecord(record.metadata) ?? undefined,
    before: asRecord(record.before) ?? undefined,
    after: asRecord(record.after) ?? undefined,
  };
};

const mapRevenuePageData = (payloads: {
  summary: unknown;
  mrr?: unknown;
  plans?: unknown;
  businesses?: unknown;
}): AdminRevenuePageData => {
  const summary = asRecord(payloads.summary) ?? {};

  const metrics: AdminRevenueMetric[] = [
    {
      label: "Current MRR",
      value: formatCurrency(summary.mrr),
      change: pickString(summary.mrrChange, ""),
      trend:
        pickString(summary.mrrTrend).toLowerCase() === "down" ? "down" : "up",
    },
    {
      label: "ARR",
      value: formatCompactCurrency(summary.arr),
      change: pickString(summary.arrChange, ""),
      trend:
        pickString(summary.arrTrend).toLowerCase() === "down" ? "down" : "up",
    },
    {
      label: "Trial to paid",
      value: formatPercent(summary.trialToPaidConversionRate),
      change: pickString(summary.trialToPaidConversionRateChange, ""),
      trend:
        pickString(summary.trialToPaidConversionRateTrend).toLowerCase() ===
        "down"
          ? "down"
          : "up",
    },
    {
      label: "Churn rate",
      value: formatPercent(summary.churnRate),
      change: pickString(summary.churnRateChange, ""),
      trend:
        pickString(summary.churnRateTrend).toLowerCase() === "up"
          ? "up"
          : "down",
    },
  ];

  const mrrTrend: AdminRevenueTrendPoint[] = toList(payloads.mrr).map(
    (item) => {
      const point = asRecord(item) ?? {};
      return {
        label:
          pickString(point.label) ||
          pickString(point.month) ||
          formatDate(point.date) ||
          "Period",
        mrr: pickNumber(point.mrr, 0),
        newMrr: pickNumber(point.newMrr, 0),
        churnedMrr: pickNumber(point.churnedMrr, 0),
      };
    },
  );

  const planRevenue: AdminRevenuePlanPoint[] = toList(payloads.plans).map(
    (item) => {
      const plan = asRecord(item) ?? {};
      return {
        name: pickString(plan.name) || "Plan",
        value: pickNumber(plan.value ?? plan.mrr ?? plan.revenue, 0),
      };
    },
  );

  const topGrowth: AdminRevenueBusinessGrowth[] = toList(
    payloads.businesses,
  ).map((item) => {
    const business = asRecord(item) ?? {};
    return {
      business: pickString(business.name) || "Business",
      mrr:
        formatCurrency(
          business.mrr ?? business.revenue ?? business.monthlyRevenue,
        ) || "$0",
      growth:
        formatPercent(
          business.growthRate ?? business.mrrGrowthRate ?? business.growth,
        ) || "0%",
      reason:
        pickString(business.reason) ||
        pickString(business.growthReason) ||
        "Growth trend",
    };
  });

  return {
    metrics,
    mrrTrend,
    planRevenue,
    topGrowth,
  };
};

const clampBillingSubscriptionStatus = (
  value: unknown,
): AdminBillingSubscriptionRow["status"] => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "active" ||
    candidate === "past_due" ||
    candidate === "paused" ||
    candidate === "trialing"
  ) {
    return candidate;
  }
  return "active";
};

const clampBillingPaymentStatus = (
  value: unknown,
): AdminBillingPaymentRow["status"] => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "success" ||
    candidate === "failed" ||
    candidate === "pending"
  ) {
    return candidate;
  }
  return "pending";
};

const clampBillingInvoiceStatus = (
  value: unknown,
): AdminBillingInvoiceRow["status"] => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "paid" ||
    candidate === "open" ||
    candidate === "past_due"
  ) {
    return candidate;
  }
  return "open";
};

const mapBillingSubscriptionRow = (
  item: unknown,
): AdminBillingSubscriptionRow => {
  const record = asRecord(item) ?? {};
  const business = asRecord(record.business) ?? {};
  const plan = asRecord(record.plan) ?? {};
  const paymentMethod = asRecord(record.paymentMethod) ?? {};

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.subscriptionId) ||
      "subscription",
    business:
      pickString(business.name) ||
      pickString(record.businessName) ||
      pickString(record.business),
    plan: pickString(plan.name) || pickString(record.plan) || "Plan",
    providerSeats: pickNumber(record.providerSeats ?? record.seats, 0),
    monthlyBase:
      formatCurrency(record.monthlyBase ?? record.baseAmount ?? record.mrr) ||
      "$0",
    usageEstimate:
      formatCurrency(
        record.usageEstimate ?? record.usageAmount ?? record.estimatedUsage,
      ) || "$0",
    status: clampBillingSubscriptionStatus(record.status),
    nextBilling:
      formatDate(record.nextBillingAt ?? record.nextBillingDate) ||
      pickString(record.nextBilling),
    paymentMethod:
      pickString(record.paymentMethodLabel) ||
      [pickString(paymentMethod.brand), pickString(paymentMethod.last4)]
        .filter(Boolean)
        .join(" ") ||
      "Not saved",
  };
};

const mapBillingPaymentRow = (item: unknown): AdminBillingPaymentRow => {
  const record = asRecord(item) ?? {};
  const business = asRecord(record.business) ?? {};

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.paymentId) ||
      "payment",
    business:
      pickString(business.name) ||
      pickString(record.businessName) ||
      pickString(record.business),
    type:
      pickString(record.type).toLowerCase() === "refund"
        ? "refund"
        : pickString(record.type).toLowerCase() === "usage"
          ? "usage"
          : "subscription",
    amount: formatCurrency(record.amount ?? record.total) || "$0",
    status: clampBillingPaymentStatus(record.status),
    method:
      pickString(record.method) ||
      pickString(record.paymentMethodLabel) ||
      pickString(record.provider) ||
      "Method",
    createdAt:
      formatDateTime(record.createdAt) ||
      formatDateTime(record.paidAt) ||
      pickString(record.createdAt),
  };
};

const mapBillingInvoiceRow = (item: unknown): AdminBillingInvoiceRow => {
  const record = asRecord(item) ?? {};
  const business = asRecord(record.business) ?? {};

  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.invoiceId) ||
      "invoice",
    business:
      pickString(business.name) ||
      pickString(record.businessName) ||
      pickString(record.business),
    total: formatCurrency(record.total ?? record.amountDue) || "$0",
    status: clampBillingInvoiceStatus(record.status),
    period:
      pickString(record.periodLabel) ||
      `${formatDate(record.periodStart)} - ${formatDate(record.periodEnd)}` ||
      pickString(record.period),
    lineItems: toList(record.lineItems ?? record.items)
      .map((entry) => {
        const itemRecord = asRecord(entry) ?? {};
        return (
          pickString(itemRecord.label) ||
          pickString(itemRecord.name) ||
          pickString(entry)
        );
      })
      .filter(Boolean),
  };
};

const mapBillingPlanRow = (item: unknown): AdminBillingPlanRow => {
  const record = asRecord(item) ?? {};
  return {
    id:
      pickString(record.id) ||
      pickString(record._id) ||
      pickString(record.planCode) ||
      "plan",
    name: pickString(record.name) || "Plan",
    seatPrice:
      formatCurrency(record.seatPrice ?? record.baseAmount) ||
      pickString(record.seatPrice) ||
      "$0",
    usagePrice:
      formatCurrency(record.usagePrice ?? record.usageAmount) ||
      pickString(record.usagePrice) ||
      "$0",
    businesses: pickNumber(record.businesses ?? record.businessCount, 0),
    status:
      pickString(record.status).toLowerCase() === "draft" ? "draft" : "active",
  };
};

const clampMessagingStatus = (
  value: unknown,
): AdminMessagingProvider["status"] => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "healthy" ||
    candidate === "degraded" ||
    candidate === "failed"
  ) {
    return candidate;
  }
  return "healthy";
};

const mapMessagingPageData = (payloads: {
  summary: unknown;
  businesses?: unknown;
  failures?: unknown;
  costs?: unknown;
}): AdminMessagingPageData => {
  const summary = asRecord(payloads.summary) ?? {};
  const metricsSource = asRecord(summary.metrics) ?? summary;

  const metrics: AdminMessagingMetric[] = [
    {
      labelKey: "sent",
      value: new Intl.NumberFormat("en-US", { notation: "compact" }).format(
        pickNumber(metricsSource.sentMessages ?? metricsSource.sent, 0),
      ),
      change: pickString(
        metricsSource.sentMessagesChange ?? metricsSource.sentChange,
        "",
      ),
    },
    {
      labelKey: "delivered",
      value: formatPercent(
        metricsSource.deliveryRate ?? metricsSource.deliveredRate,
      ),
      change: pickString(
        metricsSource.deliveryRateChange ?? metricsSource.deliveredChange,
        "",
      ),
    },
    {
      labelKey: "failed",
      value: new Intl.NumberFormat("en-US").format(
        pickNumber(metricsSource.failedMessages ?? metricsSource.failed, 0),
      ),
      change: pickString(
        metricsSource.failedMessagesChange ?? metricsSource.failedChange,
        "",
      ),
    },
    {
      labelKey: "cost",
      value: formatCurrency(
        metricsSource.totalMessagingCost ?? metricsSource.cost,
      ),
      change: pickString(
        metricsSource.totalMessagingCostChange ?? metricsSource.costChange,
        "",
      ),
    },
  ];

  const providers: AdminMessagingProvider[] = toList(
    payloads.failures ?? summary.providers ?? summary.integrations,
  ).map((item) => {
    const provider = asRecord(item) ?? {};
    return {
      name:
        pickString(provider.name) ||
        pickString(provider.provider) ||
        "Provider",
      status: clampMessagingStatus(provider.status),
      volume: new Intl.NumberFormat("en-US", { notation: "compact" }).format(
        pickNumber(provider.volume ?? provider.sent ?? provider.messages, 0),
      ),
      failureRate: formatPercent(provider.failureRate ?? provider.errorRate),
      cost: formatCurrency(provider.cost ?? provider.totalCost),
    };
  });

  const usage: AdminMessagingUsage[] = toList(payloads.businesses).map(
    (item) => {
      const business = asRecord(item) ?? {};
      return {
        business:
          pickString(business.name) ||
          pickString(business.businessName) ||
          "Business",
        sent: new Intl.NumberFormat("en-US").format(
          pickNumber(
            business.sentMessages ?? business.sent ?? business.volume,
            0,
          ),
        ),
        failed: new Intl.NumberFormat("en-US").format(
          pickNumber(business.failedMessages ?? business.failed, 0),
        ),
        cost: formatCurrency(business.cost ?? business.totalCost),
      };
    },
  );

  return {
    metrics,
    providers,
    usage,
  };
};

const clampSearchType = (value: unknown): AdminSearchType => {
  const candidate = pickString(value).toLowerCase();
  switch (candidate) {
    case "business":
    case "owner":
    case "guest":
    case "conversation":
    case "booking":
    case "support":
    case "provider":
    case "payment":
    case "audit":
      return candidate;
    default:
      return "business";
  }
};

const inferSearchHref = (type: AdminSearchType, id: string) => {
  switch (type) {
    case "business":
      return `/admin/businesses/${id}`;
    case "conversation":
      return `/admin/conversations/${id}`;
    case "booking":
      return `/admin/bookings/${id}`;
    case "support":
      return `/admin/support/${id}`;
    case "provider":
      return `/admin/providers/${id}`;
    case "guest":
      return `/admin/guests/${id}`;
    case "payment":
      return "/admin/billing";
    case "audit":
      return "/admin/logs";
    default:
      return "/admin/search";
  }
};

const mapSearchResult = (item: unknown): AdminSearchResult => {
  const record = asRecord(item) ?? {};
  const type = clampSearchType(record.type);
  const id =
    pickString(record.id) ||
    pickString(record._id) ||
    pickString(record.resultId) ||
    `${type}_result`;

  return {
    id,
    type,
    title:
      pickString(record.title) ||
      pickString(record.name) ||
      pickString(record.subject) ||
      "Result",
    subtitle:
      pickString(record.subtitle) ||
      pickString(record.description) ||
      pickString(record.preview) ||
      "",
    status: pickString(record.status) || "active",
    href: pickString(record.href) || inferSearchHref(type, id),
    matchedFields: toList(record.matchedFields ?? record.fields)
      .map((field) => pickString(field))
      .filter(Boolean),
    updatedAt:
      formatDateTime(record.updatedAt) ||
      formatDateTime(record.createdAt) ||
      pickString(record.updatedAt),
  };
};

const mapOverviewData = (payload: unknown): AdminOverviewPageData => {
  const record = asRecord(payload) ?? {};
  const metrics = asRecord(record.metrics) ?? {};

  const stats: AdminOverviewStat[] = [
    {
      key: "totalBusinesses",
      value: new Intl.NumberFormat("en-US").format(
        pickNumber(metrics.totalBusinesses),
      ),
      change: pickString(metrics.totalBusinessesChange, ""),
      trend: "up",
    },
    {
      key: "activeSms",
      value: new Intl.NumberFormat("en-US").format(
        pickNumber(metrics.messagesThisMonth),
      ),
      change: pickString(metrics.messagesThisMonthChange, ""),
      trend: "up",
    },
    {
      key: "aiResolution",
      value: formatPercent(metrics.aiResolutionRate),
      change: pickString(metrics.aiResolutionRateChange, ""),
      trend: "up",
    },
    {
      key: "mrr",
      value: formatCurrency(metrics.mrr),
      change: pickString(metrics.mrrChange, ""),
      trend: "up",
    },
    {
      key: "bookings",
      value: new Intl.NumberFormat("en-US").format(
        pickNumber(metrics.bookingsThisMonth),
      ),
      change: pickString(metrics.bookingsThisMonthChange, ""),
      trend: "up",
    },
    {
      key: "aiCost",
      value:
        formatCurrency(metrics.aiCost ?? metrics.totalAiCost) ||
        pickString(metrics.aiCost),
      change: pickString(metrics.aiCostChange, ""),
      trend: "up",
    },
  ];

  const alerts: AdminOverviewAlert[] = toList(record.alerts).map((item) => {
    const alert = asRecord(item) ?? {};
    return {
      type:
        pickString(alert.type).toLowerCase() === "error" ? "error" : "warning",
      message:
        pickString(alert.message) ||
        pickString(alert.title) ||
        "Operational alert",
      time:
        formatDateTime(alert.createdAt) ||
        pickString(alert.time) ||
        pickString(alert.createdAt),
    };
  });

  const recentBusinesses: AdminOverviewRecentBusiness[] = toList(
    record.recentBusinesses,
  ).map((item) => {
    const business = asRecord(item) ?? {};
    const businessMetrics = asRecord(business.metrics) ?? {};
    return {
      name: pickString(business.name) || "Business",
      status: clampBusinessStatus(business.status),
      plan:
        pickString(asRecord(business.plan)?.name) ||
        pickString(business.plan) ||
        "Plan",
      smsToday: pickNumber(
        businessMetrics.messagesToday ??
          businessMetrics.messagesThisMonth ??
          business.messagesToday,
      ),
      revenue: formatCurrency(
        businessMetrics.mrr ?? business.mrr ?? business.revenue,
      ),
    };
  });

  const systemMetrics: AdminOverviewMetricStatus[] = [
    {
      name: "API latency",
      value: pickString(record.apiLatency ?? metrics.apiLatency, "0ms"),
      status: "good",
    },
    {
      name: "SMS delivery",
      value: formatPercent(record.smsDeliveryRate ?? metrics.smsDeliveryRate),
      status: "good",
    },
    {
      name: "AI response",
      value:
        pickString(
          record.aiAverageResponseTimeMs ?? metrics.aiAverageResponseTimeMs,
          "",
        ) || "0ms",
      status: "good",
    },
    {
      name: "Error rate",
      value: formatPercent(record.errorRate ?? metrics.errorRate),
      status: "good",
    },
  ];

  const miraHealth: AdminOverviewMiraHealthItem[] = [
    {
      labelKey: "aiCost",
      value:
        formatCurrency(metrics.aiCost ?? metrics.totalAiCost) ||
        pickString(metrics.aiCost),
      detail: pickString(metrics.aiCostChange, ""),
    },
    {
      labelKey: "toolFailures",
      value: formatPercent(metrics.toolFailureRate),
      detail: pickString(metrics.toolFailureRateChange, ""),
    },
    {
      labelKey: "fallback",
      value: new Intl.NumberFormat("en-US").format(
        pickNumber(metrics.fallbackResponses),
      ),
      detail: pickString(metrics.fallbackResponsesChange, ""),
    },
    {
      labelKey: "languageMix",
      value: new Intl.NumberFormat("en-US").format(
        pickNumber(metrics.languageCount, 0),
      ),
      detail: pickString(metrics.languageMixLabel, "EN / AR / ES"),
    },
  ];

  const failedPayments: AdminOverviewFailedPayment[] = toList(
    record.failedPayments,
  ).map((item) => {
    const payment = asRecord(item) ?? {};
    return {
      business:
        pickString(asRecord(payment.business)?.name) ||
        pickString(payment.businessName) ||
        pickString(payment.business),
      amount:
        formatCurrency(payment.amount ?? payment.amountCents) ||
        pickString(payment.amount),
      attempts: pickNumber(payment.failedAttempts ?? payment.attempts, 0),
      time:
        formatDateTime(payment.createdAt) ||
        pickString(payment.time) ||
        pickString(payment.createdAt),
    };
  });

  const riskBusinesses: AdminOverviewRiskBusiness[] = toList(
    record.businessesAtRisk ?? record.riskBusinesses,
  ).map((item) => {
    const business = asRecord(item) ?? {};
    const reason = pickString(
      business.issueKey ?? business.reasonKey,
    ).toLowerCase();
    return {
      business: pickString(business.name) || "Business",
      score: pickNumber(business.score ?? business.riskScore, 0),
      issueKey:
        reason === "failedbooking"
          ? "failedBooking"
          : reason === "trialending"
            ? "trialEnding"
            : "openTicket",
    };
  });

  const integrationHealth: AdminOverviewIntegrationHealth[] = [
    { nameKey: "api", status: "healthy" },
    { nameKey: "database", status: "healthy" },
    { nameKey: "mira", status: "healthy" },
    {
      nameKey: "sms",
      status:
        pickString(record.smsStatus ?? metrics.smsStatus).toLowerCase() ===
        "degraded"
          ? "degraded"
          : "healthy",
    },
    { nameKey: "billing", status: "healthy" },
    {
      nameKey: "square",
      status:
        pickString(
          record.squareStatus ?? metrics.squareStatus,
        ).toLowerCase() === "healthy"
          ? "healthy"
          : "unknown",
    },
  ];

  return {
    stats,
    alerts,
    recentBusinesses,
    systemMetrics,
    miraHealth,
    failedPayments,
    riskBusinesses,
    integrationHealth,
  };
};

const mapMiraSummaryData = (payload: unknown): AdminMiraSummaryPageData => {
  const record = asRecord(payload) ?? {};
  const metrics = asRecord(record.metrics) ?? {};

  const metricCards: MiraMetric[] = [
    {
      labelKey: "messages",
      value: new Intl.NumberFormat("en-US", { notation: "compact" }).format(
        pickNumber(metrics.totalAiMessages ?? metrics.messages),
      ),
      change: pickString(metrics.totalAiMessagesChange, ""),
      icon: "messages",
    },
    {
      labelKey: "conversations",
      value: new Intl.NumberFormat("en-US", { notation: "compact" }).format(
        pickNumber(metrics.totalAiConversations ?? metrics.conversations),
      ),
      change: pickString(metrics.totalAiConversationsChange, ""),
      icon: "conversations",
    },
    {
      labelKey: "tokens",
      value: new Intl.NumberFormat("en-US", { notation: "compact" }).format(
        pickNumber(metrics.totalTokens ?? metrics.tokens),
      ),
      change: pickString(metrics.totalTokensChange, ""),
      icon: "tokens",
    },
    {
      labelKey: "cost",
      value:
        formatCurrency(metrics.totalAiCost ?? metrics.cost) ||
        pickString(metrics.totalAiCost),
      change: pickString(metrics.totalAiCostChange, ""),
      icon: "cost",
    },
    {
      labelKey: "tools",
      value: new Intl.NumberFormat("en-US", { notation: "compact" }).format(
        pickNumber(metrics.toolCallCount ?? metrics.tools),
      ),
      change:
        formatPercent(metrics.toolFailureRate) ||
        pickString(metrics.toolFailureRate),
      icon: "tools",
    },
    {
      labelKey: "failures",
      value: new Intl.NumberFormat("en-US").format(
        pickNumber(metrics.failedAiCalls ?? metrics.failures),
      ),
      change: pickString(metrics.failedAiCallsChange, ""),
      icon: "failures",
    },
  ];

  const modelUsage: MiraModelUsage[] = toList(
    record.modelUsage ?? record.models,
  ).map((item) => {
    const model = asRecord(item) ?? {};
    return {
      model: pickString(model.model) || pickString(model.name) || "model",
      calls: new Intl.NumberFormat("en-US").format(
        pickNumber(model.calls ?? model.callCount),
      ),
      cost: formatCurrency(model.cost ?? model.totalCost),
      latency:
        pickString(model.latency) || `${pickNumber(model.latencyMs, 0)}ms`,
      share: pickNumber(model.share ?? model.percent, 0),
    };
  });

  const failures: MiraFailure[] = toList(record.failures).map((item, index) => {
    const failure = asRecord(item) ?? {};
    return {
      id:
        pickString(failure.id) || pickString(failure._id) || `failure_${index}`,
      business:
        pickString(asRecord(failure.business)?.name) ||
        pickString(failure.businessName) ||
        pickString(failure.business),
      conversation:
        pickString(asRecord(failure.conversation)?.id) ||
        pickString(failure.conversationId) ||
        pickString(failure.conversation),
      reason:
        pickString(failure.reason) ||
        pickString(failure.message) ||
        "AI failure",
      severity:
        pickString(failure.severity).toLowerCase() === "critical"
          ? "critical"
          : "warning",
      time:
        formatDateTime(failure.createdAt) ||
        pickString(failure.time) ||
        pickString(failure.createdAt),
    };
  });

  const expensiveConversations: MiraConversationCost[] = toList(
    record.expensiveConversations,
  ).map((item) => {
    const conversation = asRecord(item) ?? {};
    const outcome = pickString(conversation.outcome).toLowerCase();
    return {
      id:
        pickString(conversation.id) ||
        pickString(conversation._id) ||
        pickString(conversation.conversationId),
      business:
        pickString(asRecord(conversation.business)?.name) ||
        pickString(conversation.businessName) ||
        pickString(conversation.business),
      turns: pickNumber(conversation.turns ?? conversation.turnCount, 0),
      tokens: new Intl.NumberFormat("en-US").format(
        pickNumber(conversation.tokens ?? conversation.totalTokens),
      ),
      cost: formatCurrency(conversation.cost ?? conversation.totalCost),
      outcome:
        outcome === "failed"
          ? "failed"
          : outcome === "escalated"
            ? "escalated"
            : "resolved",
    };
  });

  const toolUsage: MiraToolUsage[] = toList(
    record.toolUsage ?? record.tools,
  ).map((item) => {
    const tool = asRecord(item) ?? {};
    return {
      tool: pickString(tool.tool) || pickString(tool.name) || "tool",
      calls: pickNumber(tool.calls ?? tool.callCount, 0),
      failureRate: formatPercent(tool.failureRate),
      avgLatency:
        pickString(tool.avgLatency) || `${pickNumber(tool.avgLatencyMs, 0)}ms`,
    };
  });

  const languageUsage: MiraLanguageUsage[] = toList(
    record.languageUsage ?? record.languages,
  ).map((item) => {
    const language = asRecord(item) ?? {};
    return {
      language:
        pickString(language.language) ||
        pickString(language.name) ||
        "Language",
      conversations: pickNumber(
        language.conversations ?? language.count ?? language.callCount,
        0,
      ),
      cost: formatCurrency(language.cost ?? language.totalCost),
      share: pickNumber(language.share ?? language.percent, 0),
    };
  });

  return {
    metrics: metricCards,
    modelUsage,
    failures,
    expensiveConversations,
    toolUsage,
    languageUsage,
  };
};
export type { PaginatedResponse };

export {
  mapAdminUserItem,
  mapAuditLogRow,
  mapBusinessDetail,
  mapBusinessMetrics,
  mapBusinessUsageData,
  mapBillingInvoiceRow,
  mapBillingPaymentRow,
  mapBillingPlanRow,
  mapBillingSubscriptionRow,
  mapBooking,
  mapBookingDetail,
  mapBusinessRow,
  mapConversationDetail,
  mapConversationRow,
  mapFeatureFlagItem,
  mapFeedbackItem,
  mapFeedbackMetric,
  mapGuestDetail,
  mapGuestMetric,
  mapGuestRow,
  mapHealthPageData,
  mapIntegrationItem,
  mapIntelligenceMetric,
  mapIntelligenceRecommendation,
  mapIntelligenceRisk,
  mapMessagingPageData,
  mapMiraSummaryData,
  mapOverviewData,
  mapPlanItem,
  mapPromptVersion,
  mapProviderDetail,
  mapProviderMetric,
  mapProviderRow,
  mapRevenuePageData,
  mapSearchResult,
  mapSettingsPageData,
  mapSupportTicketDetail,
  mapSupportTicketRow,
  mapSystemJob,
  mapSystemWebhook,
  mapTemplateItem,
  mapWaitlistDetail,
  mapWaitlistRow,
};
