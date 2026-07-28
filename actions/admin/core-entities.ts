import type {
  AdminBooking,
  AdminBookingDetail,
  AdminBusinessDetail,
  AdminBusinessDetailPageData,
  AdminBusinessUsageData,
  AdminBusinessRow,
  AdminConversationDetail,
  AdminConversationMessage,
  AdminConversationReviewStatus,
  AdminConversationRow,
  AdminGuestDetailPageData,
  AdminGuestMetric,
  AdminGuestRow,
  AdminGuestSentiment,
  AdminGuestTimelineItem,
  AdminProviderDetailPageData,
  AdminProviderMetric,
  AdminProviderRow,
  AdminProviderStatus,
  AdminProviderTimelineItem,
  BookingSource,
  BookingStatus,
  BookingTimelineItem,
  BusinessListItem,
  BusinessMetric,
  BusinessStatus,
  MiraStatus,
} from "@/types/admin";
import {
  asArray,
  asRecord,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatPercent,
  pickNumber,
  pickString,
  toList,
} from "@/lib/admin/data";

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
      pickNumber(
        usage.conversationsThisMonth ?? usage.totalConversationsThisMonth,
      ),
    ),
    messagesThisMonth: new Intl.NumberFormat("en-US").format(
      pickNumber(usage.messagesThisMonth ?? usage.totalMessagesThisMonth),
    ),
    aiTokensThisMonth: new Intl.NumberFormat("en-US").format(
      pickNumber(usage.aiTokensThisMonth ?? usage.aiTokens ?? usage.totalAiTokens),
    ),
    aiCostThisMonth:
      formatCurrency(usage.aiCostThisMonth ?? usage.aiCost ?? usage.totalAiCost) ||
      "$0",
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
      formatPercent(usage.aiResolutionRateEstimate ?? usage.aiResolutionRate) ||
      "0%",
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
        pickNumber(metricsRecord.totalBookings ?? metricsRecord.bookingsThisMonth),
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
        pickNumber(metricsRecord.openSupportTickets ?? metricsRecord.supportTickets),
      ),
      change: pickString(metricsRecord.supportTicketsChange, ""),
      icon: "tickets",
    },
  ];

  return {
    business,
    metrics,
    usage: mapBusinessUsageData(record.usage ?? record.metrics ?? record),
    conversations: toList(record.recentConversations ?? record.conversations).map(
      (item) => mapBusinessListItem(item, "Conversation"),
    ),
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
    Number.NaN,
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
      value: new Intl.NumberFormat("en-US").format(totalConversations),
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
        usage.bookingsThisMonthLabel ?? usage.periodLabel ?? summary.bookingsLabel,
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
      metrics.messagesThisMonth ?? metrics.totalMessages ?? record.messagesThisMonth,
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
  const bookingsThisMonth = pickNumber(metrics.totalBookingsThisMonth, Number.NaN);
  const totalBookings = pickNumber(metrics.totalBookings, Number.NaN);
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

export {
  mapBooking,
  mapBookingDetail,
  mapBusinessDetail,
  mapBusinessMetrics,
  mapBusinessRow,
  mapBusinessUsageData,
  mapConversationDetail,
  mapConversationRow,
  mapGuestDetail,
  mapGuestMetric,
  mapGuestRow,
  mapProviderDetail,
  mapProviderMetric,
  mapProviderRow,
};
