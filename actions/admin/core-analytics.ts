import type {
  AdminAuditLogRow,
  AdminBillingInvoiceRow,
  AdminBillingPaymentRow,
  AdminBillingPlanRow,
  AdminBillingSubscriptionRow,
  AdminMessagingMetric,
  AdminMessagingPageData,
  AdminMessagingProvider,
  AdminMessagingUsage,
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
  AdminRevenueBusinessGrowth,
  AdminRevenueMetric,
  AdminRevenuePageData,
  AdminRevenuePlanPoint,
  AdminRevenueTrendPoint,
  AdminSearchResult,
  AdminSearchType,
  BusinessStatus,
  MiraConversationCost,
  MiraFailure,
  MiraLanguageUsage,
  MiraMetric,
  MiraModelUsage,
  MiraToolUsage,
} from "@/types/admin";
import {
  asRecord,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatPercent,
  pickNumber,
  pickString,
  toList,
} from "@/lib/admin/data";

const clampBusinessStatus = (value: unknown): BusinessStatus => {
  const candidate = pickString(value).toLowerCase();
  if (
    candidate === "active" ||
    candidate === "setup" ||
    candidate === "trial" ||
    candidate === "paused" ||
    candidate === "churned"
  ) {
    return candidate === "setup" ? "trial" : candidate;
  }
  return "trial";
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
      messages: new Intl.NumberFormat("en-US").format(
        pickNumber(language.messages ?? language.messageCount),
      ),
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

export {
  mapAuditLogRow,
  mapBillingInvoiceRow,
  mapBillingPaymentRow,
  mapBillingPlanRow,
  mapBillingSubscriptionRow,
  mapMessagingPageData,
  mapMiraSummaryData,
  mapOverviewData,
  mapRevenuePageData,
  mapSearchResult,
};
