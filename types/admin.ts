export type BookingStatus =
  | "confirmed"
  | "completed"
  | "failed"
  | "cancelled"
  | "no_show";

export type BookingSource = "mira" | "dashboard" | "manual" | "walk_in";
export type AdminSortDirection = "asc" | "desc";
export type AdminQueryPrimitive = string | number | boolean;
export type AdminQueryValue =
  | AdminQueryPrimitive
  | AdminQueryPrimitive[]
  | null
  | undefined;

export interface AdminPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface AdminListQuery {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: AdminSortDirection;
  from?: string;
  to?: string;
  status?: string;
  flow?: string;
  channel?: string;
  source?: string;
  phoneNumber?: string;
  businessId?: string;
  providerId?: string;
  customerId?: string;
  conversationId?: string;
  bookingId?: string;
}

export interface AdminPaginatedCollection<T> {
  items: T[];
  pagination?: AdminPagination;
}

export type BookingMetricIcon =
  | "calendar"
  | "check"
  | "failed"
  | "user"
  | "warning"
  | "revenue";

export interface AdminBooking {
  id: string;
  business: string;
  customer: string;
  service: string;
  provider: string;
  dateTime: string;
  status: BookingStatus;
  source: BookingSource;
  amount: string;
  createdAt: string;
  issue?: string;
}

export interface BookingMetric {
  labelKey: string;
  value: string;
  change: string;
  icon: BookingMetricIcon;
}

export interface BookingTimelineItem {
  id: string;
  title: string;
  description: string;
  time: string;
  source: "mira" | "system" | "business";
}

export interface AdminBookingDetail {
  id: string;
  business: string;
  customer: string;
  provider: string;
  service: string;
  dateTime: string;
  status: BookingStatus;
  source: BookingSource;
  amount: string;
  paymentStatus: string;
  createdAt: string;
  relatedConversation: string;
  relatedTicket: string;
  timeline: BookingTimelineItem[];
}

export type BusinessStatus = "active" | "trial" | "paused" | "churned";
export type MiraStatus = "active" | "paused" | "degraded" | "inactive";
export type AdminRiskLevel = "low" | "medium" | "high";

export interface AdminBusinessRow {
  id: string;
  name: string;
  owner: string;
  email: string;
  phone: string;
  status: BusinessStatus;
  plan: "Starter" | "Pro" | "Enterprise" | "Trial";
  messagesThisMonth: number;
  bookingsThisMonth: number;
  aiResolution: number;
  healthScore: number;
  risk: AdminRiskLevel;
  revenue: string;
  joinedAt: string;
  lastActivity: string;
  miraStatus: MiraStatus;
  atRiskReason: string;
}

export interface AdminBusinessDetail {
  id: string;
  name: string;
  status: BusinessStatus;
  miraStatus: MiraStatus;
  plan: string;
  mrr: string;
  owner: {
    name: string;
    email: string;
    phone: string;
  };
  createdAt: string;
  lastActivity: string;
  healthScore: number;
  risk: AdminRiskLevel;
}

export interface BusinessMetric {
  labelKey: string;
  value: string;
  change: string;
  icon: "messages" | "bookings" | "resolution" | "tickets";
}

export interface BusinessListItem {
  id: string;
  title: string;
  subtitle: string;
  status: string;
  meta: string;
}

export interface AdminBusinessUsageData {
  periodLabel: string;
  bookingsThisMonth: string;
  confirmedBookingsThisMonth: string;
  conversationsThisMonth: string;
  messagesThisMonth: string;
  aiTokensThisMonth: string;
  aiCostThisMonth: string;
  providerSeatCharge: string;
  usageRevenueEstimate: string;
  totalEstimatedMonthlyRevenue: string;
  aiResolutionRate: string;
}

export interface AdminBookingsPageData {
  metrics: BookingMetric[];
  bookings: AdminBooking[];
}

export interface AdminBusinessDetailPageData {
  business: AdminBusinessDetail;
  metrics: BusinessMetric[];
  usage: AdminBusinessUsageData;
  conversations: BusinessListItem[];
  bookings: BusinessListItem[];
  supportTickets: BusinessListItem[];
  auditLogs: BusinessListItem[];
}

export interface AdminBookingDetailPageData {
  booking: AdminBookingDetail;
}

export type AdminConversationStatus =
  | "resolved"
  | "escalated"
  | "failed"
  | "active";

export type AdminConversationReviewStatus =
  | "unreviewed"
  | "reviewed"
  | "needs_follow_up";

export interface AdminConversationRow {
  id: string;
  business: string;
  customer: string;
  phone: string;
  lastMessage: string;
  status: AdminConversationStatus;
  aiHandled: boolean;
  escalated: boolean;
  intent: string;
  aiCost: string;
  reviewStatus: AdminConversationReviewStatus;
  bookingCreated: boolean;
  time: string;
}

export interface AdminConversationMessage {
  id: string;
  sender: "customer" | "mira" | "system";
  body: string;
  time: string;
  aiCost?: string;
  toolCalls?: string[];
}

export interface AdminConversationDetail {
  id: string;
  business: string;
  customer: string;
  phone: string;
  channel: string;
  status: AdminConversationStatus;
  intent: string;
  aiResolved: boolean;
  escalated: boolean;
  createdAt: string;
  lastActivity: string;
  booking?: {
    id: string;
    service: string;
    time: string;
    status: string;
  };
  supportTicket?: {
    id: string;
    title: string;
    severity: string;
  };
  ai: {
    totalCost: string;
    totalTokens: string;
    modelCalls: number;
    toolCalls: number;
    models: string[];
    fallbackUsed: boolean;
    averageResponseTime: string;
  };
  messages: AdminConversationMessage[];
}

export interface AdminConversationsPageData {
  conversations: AdminConversationRow[];
}

export interface AdminConversationDetailPageData {
  conversation: AdminConversationDetail;
}

export type AdminProviderStatus = "active" | "time_off" | "inactive";

export interface AdminProviderMetric {
  labelKey: string;
  value: string;
  change: string;
}

export interface AdminProviderRow {
  id: string;
  name: string;
  business: string;
  services: string[];
  status: AdminProviderStatus;
  bookings: number;
  rating: string;
  utilization: string;
  nextAvailable: string;
}

export interface AdminProviderTimelineItem {
  title: string;
  description: string;
  meta: string;
  status: string;
  href?: string;
}

export interface AdminProviderDetail {
  id: string;
  name: string;
  business: string;
  status: AdminProviderStatus;
  services: string[];
  bookingsThisMonth: number;
  totalBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  noShowBookings: number;
  repeatCustomers: number;
  rating: string;
  utilization: string;
  revenue: string;
  expectedRevenue: string;
  nextAvailable: string;
  lastBooking: string;
}

export interface AdminProvidersPageData {
  metrics: AdminProviderMetric[];
  providers: AdminProviderRow[];
}

export interface AdminProviderDetailPageData {
  provider: AdminProviderDetail;
  timeline: AdminProviderTimelineItem[];
}

export type AdminGuestSentiment = "positive" | "neutral" | "at_risk";

export interface AdminGuestMetric {
  labelKey: string;
  value: string;
  change: string;
}

export interface AdminGuestRow {
  id: string;
  name: string;
  phone: string;
  email: string;
  lastBusiness: string;
  bookings: number;
  actualRevenue: string;
  expectedRevenue: string;
  sentiment: AdminGuestSentiment;
  lastSeen: string;
}

export interface AdminGuestTimelineItem {
  title: string;
  description: string;
  type: string;
  meta: string;
}

export interface AdminGuestDetail {
  id: string;
  name: string;
  phone: string;
  email: string;
  sentiment: AdminGuestSentiment;
  bookings: number;
  spend: string;
  businesses: string[];
  preferences: string[];
  conversations: number;
}

export interface AdminGuestsPageData {
  metrics: AdminGuestMetric[];
  guests: AdminGuestRow[];
}

export interface AdminGuestDetailPageData {
  guest: AdminGuestDetail;
  timeline: AdminGuestTimelineItem[];
}

export type AdminWaitlistStatus = "active" | "matched" | "expired";

export interface AdminWaitlistMetric {
  labelKey: string;
  value: string;
  change: string;
}

export interface AdminWaitlistRow {
  id: string;
  guest: string;
  business: string;
  service: string;
  preferredTime: string;
  status: AdminWaitlistStatus;
  value: string;
  age: string;
}

export interface AdminWaitlistOpportunity {
  provider: string;
  time: string;
  confidence: string;
  reason: string;
}

export interface AdminWaitlistDetail {
  id: string;
  guest: string;
  business: string;
  service: string;
  status: AdminWaitlistStatus;
  preferredTime: string;
  value: string;
  createdAt: string;
}

export interface AdminWaitlistPageData {
  metrics: AdminWaitlistMetric[];
  entries: AdminWaitlistRow[];
}

export interface AdminWaitlistDetailPageData {
  entry: AdminWaitlistDetail;
  opportunities: AdminWaitlistOpportunity[];
}

export type AdminFeedbackType = "customer" | "provider" | "ai";
export type AdminFeedbackSentiment = "positive" | "neutral" | "negative";
export type AdminFeedbackMetricIcon =
  | "total"
  | "positive"
  | "negative"
  | "wouldUseAgain"
  | "confusing"
  | "satisfaction";

export interface AdminFeedbackMetric {
  labelKey: string;
  value: string;
  change: string;
  icon: AdminFeedbackMetricIcon;
}

export interface AdminFeedbackItem {
  id: string;
  type: AdminFeedbackType;
  business: string;
  person: string;
  source: string;
  sentiment: AdminFeedbackSentiment;
  rating: string;
  wouldUseAgain: string;
  summary: string;
  submittedAt: string;
}

export interface AdminFeedbackPageData {
  metrics: AdminFeedbackMetric[];
  feedback: AdminFeedbackItem[];
}

export interface AdminIntelligenceMetric {
  labelKey: string;
  value: string;
  change: string;
}

export interface AdminIntelligenceRiskItem {
  business: string;
  type: "churn" | "support" | "noshow";
  score: string;
  reason: string;
}

export interface AdminIntelligenceRecommendationItem {
  title: string;
  impact: string;
  confidence: string;
  owner: string;
}

export interface AdminIntelligencePageData {
  metrics: AdminIntelligenceMetric[];
  risks: AdminIntelligenceRiskItem[];
  recommendations: AdminIntelligenceRecommendationItem[];
}

export interface AdminSettingsPageData {
  platform: {
    defaultLocale: string;
    supportEmail: string;
    defaultTimezone: string;
    signupEnabled: boolean;
    adminSearchIndexing: boolean;
    telemetryCollection: boolean;
  };
  mira: {
    primaryModel: string;
    fallbackModel: string;
    defaultTone: string;
    escalationThresholdPercent: number;
    systemPromptBaseline: string;
    useFallbackModelAutomatically: boolean;
    allowEmojiUsage: boolean;
    logPromptDiffs: boolean;
  };
  business: {
    defaultBusinessStatus: string;
    trialLengthDays: number;
    defaultSubscriptionCopy: string;
    postActivationChecklistNote: string;
    requireSavedPaymentMethod: boolean;
    requireProviderForLiveBooking: boolean;
    allowDashboardAccessDuringSetup: boolean;
  };
  notifications: {
    criticalSupportTickets: boolean;
    failedBillingRetries: boolean;
    miraDegradationThreshold: boolean;
    supportEmail: string;
    billingEmail: string;
    securityEmail: string;
  };
  security: {
    requireMfaForAdmins: boolean;
    lockAfterRepeatedFailures: boolean;
    auditAllSettingsMutations: boolean;
    sessionDurationHours: number;
    maxFailedLoginAttempts: number;
    allowedAdminDomains: string[];
  };
  maintenance: {
    bannerEnabled: boolean;
    bannerMessage: string;
    statusPageUrl: string;
    readOnlyDashboardMode: boolean;
    pauseOutboundMessaging: boolean;
    pauseSetupActivations: boolean;
  };
}

export type AdminSystemJobStatus = "failed" | "running" | "healthy";

export interface AdminSystemJobsMetric {
  label: string;
  value: string;
  icon: "failed" | "running" | "backlog";
}

export interface AdminSystemJob {
  id: string;
  name: string;
  queue: string;
  status: AdminSystemJobStatus;
  attempts: number;
  lastRun: string;
}

export interface AdminSystemJobsPageData {
  metrics: AdminSystemJobsMetric[];
  jobs: AdminSystemJob[];
}

export type AdminSystemWebhookStatus =
  | "retry_ready"
  | "investigating"
  | "healthy";

export interface AdminSystemWebhooksMetric {
  label: string;
  value: string;
  icon: "retry" | "investigating" | "providers";
}

export interface AdminSystemWebhook {
  id?: string;
  provider: string;
  event: string;
  failures: number;
  status: AdminSystemWebhookStatus;
}

export interface AdminSystemWebhooksPageData {
  metrics: AdminSystemWebhooksMetric[];
  webhooks: AdminSystemWebhook[];
}

export interface AdminFeatureFlagMetric {
  label: string;
  value: string;
  icon: "total" | "audit" | "emergency";
}

export interface AdminFeatureFlagItem {
  key: string;
  name: string;
  owner: string;
  rollout: string;
  status: string;
  auditSensitive: boolean;
  description: string;
}

export interface AdminFeatureFlagsPageData {
  metrics: AdminFeatureFlagMetric[];
  flags: AdminFeatureFlagItem[];
}

export interface AdminSettingsPlanMetric {
  label: string;
  value: string;
  icon: "plans" | "contracts" | "pricing";
}

export interface AdminSettingsPlanItem {
  id: string;
  name: string;
  seatPrice: string;
  usagePrice: string;
  businesses: number;
  state: string;
}

export interface AdminSettingsPlansPageData {
  metrics: AdminSettingsPlanMetric[];
  plans: AdminSettingsPlanItem[];
}

export interface AdminAiPromptVersion {
  version: string;
  status: string;
  rollout: string;
  quality: string;
}

export interface AdminSettingsAiPageData {
  primaryModel: string;
  fallbackModel: string;
  defaultTone: string;
  systemPromptBaseline: string;
  promptVersions: AdminAiPromptVersion[];
}

export interface AdminTemplateMetric {
  label: string;
  value: string;
  icon: "active" | "review" | "surfaces";
}

export interface AdminTemplateItem {
  id?: string;
  name: string;
  channel: string;
  variables: string[];
  updatedBy: string;
}

export interface AdminSettingsTemplatesPageData {
  metrics: AdminTemplateMetric[];
  templates: AdminTemplateItem[];
}

export interface AdminIntegrationItem {
  id?: string;
  name: string;
  status: string;
  owner: string;
  description: string;
  icon: "billing" | "messaging" | "calendar" | "webhook";
  risky: boolean;
}

export interface AdminSettingsIntegrationsPageData {
  integrations: AdminIntegrationItem[];
}

export interface AdminAdminUserMetric {
  label: string;
  value: string;
  icon: "users" | "shield" | "invites";
}

export interface AdminAdminUserItem {
  id?: string;
  name: string;
  email: string;
  role: string;
  status: string;
}

export interface AdminSettingsAdminUsersPageData {
  metrics: AdminAdminUserMetric[];
  users: AdminAdminUserItem[];
}

export type AdminSupportStatus =
  | "open"
  | "in_progress"
  | "waiting"
  | "resolved"
  | "closed"
  | "reviewing";

export type AdminSupportSeverity = "low" | "medium" | "high" | "urgent" | "critical";

export interface AdminSupportTicketRow {
  id: string;
  subject: string;
  business: string;
  priority: AdminSupportSeverity;
  status: AdminSupportStatus;
  category: string;
  assignee: string | null;
  createdAt: string;
  updatedAt: string;
  messages: number;
  internalNotes: string[];
}

export interface AdminSupportMessage {
  id: string;
  sender: "business" | "support" | "system";
  author: string;
  body: string;
  time: string;
}

export interface AdminSupportTicketDetail {
  id: string;
  title: string;
  business: string;
  reporter: string;
  customer: string;
  status: "open" | "reviewing" | "resolved" | "closed";
  severity: "low" | "medium" | "high" | "critical";
  issueType: string;
  createdAt: string;
  updatedAt: string;
  linkedConversation: string;
  linkedBooking: string;
  attachments: string[];
  messages: AdminSupportMessage[];
}

export interface AdminSupportPageData {
  tickets: AdminSupportTicketRow[];
  summary: {
    open: number;
    inProgress: number;
    urgent: number;
    resolved: number;
  };
}

export interface AdminSupportDetailPageData {
  ticket: AdminSupportTicketDetail;
}

export interface AdminHealthMetric {
  label: string;
  value: string;
  target: string;
  status: "good" | "warning" | "unknown";
}

export interface AdminHealthService {
  name: string;
  status: "healthy" | "degraded" | "unknown";
  latency: string;
  checked: string;
}

export interface AdminHealthJob {
  job: string;
  status: "healthy" | "running" | "failed";
  attempts: number;
  lastRun: string;
}

export interface AdminHealthWebhook {
  provider: string;
  event: string;
  count: number;
  status: "retry_ready" | "investigating" | "unknown" | "healthy";
}

export interface AdminHealthPageData {
  metrics: AdminHealthMetric[];
  services: AdminHealthService[];
  jobs: AdminHealthJob[];
  webhooks: AdminHealthWebhook[];
}

export interface AdminAuditLogRow {
  id: string;
  timestamp: string;
  actor: {
    name: string;
    email: string;
    type: "admin" | "system" | "business";
  };
  action: string;
  category: "auth" | "business" | "billing" | "settings" | "security" | "system";
  resource: string;
  details: string;
  ipAddress: string;
  severity: "info" | "warning" | "critical";
  target?: {
    label: string;
    href?: string;
  };
  metadata?: Record<string, unknown>;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
}

export interface AdminLogsPageData {
  logs: AdminAuditLogRow[];
}

export interface AdminRevenueMetric {
  label: string;
  value: string;
  change: string;
  trend: "up" | "down";
}

export interface AdminRevenueTrendPoint {
  label: string;
  mrr: number;
  newMrr: number;
  churnedMrr: number;
}

export interface AdminRevenuePlanPoint {
  name: string;
  value: number;
}

export interface AdminRevenueBusinessGrowth {
  business: string;
  mrr: string;
  growth: string;
  reason: string;
}

export interface AdminRevenuePageData {
  metrics: AdminRevenueMetric[];
  mrrTrend: AdminRevenueTrendPoint[];
  planRevenue: AdminRevenuePlanPoint[];
  topGrowth: AdminRevenueBusinessGrowth[];
}

export interface AdminBillingStat {
  name: string;
  value: string;
  helper: string;
}

export interface AdminBillingSubscriptionRow {
  id: string;
  business: string;
  plan: string;
  providerSeats: number;
  monthlyBase: string;
  usageEstimate: string;
  status: "active" | "past_due" | "paused" | "trialing";
  nextBilling: string;
  paymentMethod: string;
}

export interface AdminBillingPaymentRow {
  id: string;
  business: string;
  type: "subscription" | "usage" | "refund";
  amount: string;
  status: "success" | "failed" | "pending";
  method: string;
  createdAt: string;
}

export interface AdminBillingInvoiceRow {
  id: string;
  business: string;
  total: string;
  status: "paid" | "open" | "past_due";
  period: string;
  lineItems: string[];
}

export interface AdminBillingPlanRow {
  id: string;
  name: string;
  seatPrice: string;
  usagePrice: string;
  businesses: number;
  status: "active" | "draft";
}

export interface AdminBillingPageData {
  stats: AdminBillingStat[];
  subscriptions: AdminBillingSubscriptionRow[];
  payments: AdminBillingPaymentRow[];
  failedPayments: AdminBillingPaymentRow[];
  invoices: AdminBillingInvoiceRow[];
  plans: AdminBillingPlanRow[];
}

export interface AdminMessagingMetric {
  labelKey: "sent" | "delivered" | "failed" | "cost";
  value: string;
  change: string;
}

export interface AdminMessagingProvider {
  name: string;
  status: "healthy" | "degraded" | "failed";
  volume: string;
  failureRate: string;
  cost: string;
}

export interface AdminMessagingUsage {
  business: string;
  sent: string;
  failed: string;
  cost: string;
}

export interface AdminMessagingPageData {
  metrics: AdminMessagingMetric[];
  providers: AdminMessagingProvider[];
  usage: AdminMessagingUsage[];
}

export type AdminSearchType =
  | "business"
  | "owner"
  | "guest"
  | "conversation"
  | "booking"
  | "support"
  | "provider"
  | "payment"
  | "audit";

export interface AdminSearchResult {
  id: string;
  type: AdminSearchType;
  title: string;
  subtitle: string;
  status: string;
  href: string;
  matchedFields: string[];
  updatedAt: string;
}

export interface AdminSearchPageData {
  results: AdminSearchResult[];
  recentSearches: string[];
}

export interface AdminOverviewStat {
  key:
    | "totalBusinesses"
    | "activeSms"
    | "aiResolution"
    | "mrr"
    | "bookings"
    | "aiCost";
  value: string;
  change: string;
  trend: "up" | "down";
}

export interface AdminOverviewAlert {
  type: "error" | "warning";
  message: string;
  time: string;
}

export interface AdminOverviewRecentBusiness {
  name: string;
  status: "active" | "trial" | "paused" | "churned";
  plan: string;
  smsToday: number;
  revenue: string;
}

export interface AdminOverviewMetricStatus {
  name: string;
  value: string;
  status: "good" | "warning" | "unknown";
}

export interface AdminOverviewMiraHealthItem {
  labelKey: "aiCost" | "toolFailures" | "fallback" | "languageMix";
  value: string;
  detail: string;
}

export interface AdminOverviewFailedPayment {
  business: string;
  amount: string;
  attempts: number;
  time: string;
}

export interface AdminOverviewRiskBusiness {
  business: string;
  score: number;
  issueKey: "openTicket" | "failedBooking" | "trialEnding";
}

export interface AdminOverviewIntegrationHealth {
  nameKey: "api" | "database" | "mira" | "sms" | "billing" | "square";
  status: "healthy" | "degraded" | "unknown";
}

export interface AdminOverviewPageData {
  stats: AdminOverviewStat[];
  alerts: AdminOverviewAlert[];
  recentBusinesses: AdminOverviewRecentBusiness[];
  systemMetrics: AdminOverviewMetricStatus[];
  miraHealth: AdminOverviewMiraHealthItem[];
  failedPayments: AdminOverviewFailedPayment[];
  riskBusinesses: AdminOverviewRiskBusiness[];
  integrationHealth: AdminOverviewIntegrationHealth[];
}

export type MiraMetricIcon =
  | "messages"
  | "conversations"
  | "tokens"
  | "cost"
  | "tools"
  | "failures";

export interface MiraMetric {
  labelKey: string;
  value: string;
  change: string;
  icon: MiraMetricIcon;
}

export interface MiraModelUsage {
  model: string;
  calls: string;
  cost: string;
  latency: string;
  share: number;
}

export interface MiraFailure {
  id: string;
  business: string;
  conversation: string;
  reason: string;
  severity: "warning" | "critical";
  time: string;
}

export interface MiraConversationCost {
  id: string;
  business: string;
  turns: number;
  tokens: string;
  cost: string;
  outcome: "resolved" | "escalated" | "failed";
}

export interface MiraToolUsage {
  tool: string;
  calls: number;
  failureRate: string;
  avgLatency: string;
}

export interface MiraLanguageUsage {
  language: string;
  conversations: number;
  cost: string;
  share: number;
}

export interface AdminMiraSummaryPageData {
  metrics: MiraMetric[];
  modelUsage: MiraModelUsage[];
  failures: MiraFailure[];
  expensiveConversations: MiraConversationCost[];
  toolUsage: MiraToolUsage[];
  languageUsage: MiraLanguageUsage[];
}

export type MiraCentralFlow =
  | "guest_marketplace"
  | "business_setup"
  | "support"
  | "provider_help"
  | "unknown";

export type MiraCentralConversationStatus = "active" | "resolved" | "archived";
export type MiraCentralConversationChannel = "sms" | "admin_test";
export type MiraCentralConversationSource =
  | "twilio_central"
  | "admin_dashboard";

export interface AdminMiraCentralSummary {
  generatedAt: string;
  periodStart: string;
  periodEnd: string;
  totalConversations: number;
  activeConversations: number;
  totalMessages: number;
  totalLeads: number;
  qualifiedLeads: number;
  totalSupportIntakes: number;
  recommendationReadyConversations: number;
}

export interface AdminMiraCentralFlowMetric {
  flow: MiraCentralFlow;
  conversations: number;
}

export interface AdminMiraCentralAnalytics {
  generatedAt: string;
  periodStart: string;
  periodEnd: string;
  conversationsStarted: number;
  flowDistribution: AdminMiraCentralFlowMetric[];
  leadCaptureRate: number;
  supportEscalationRate: number;
  recommendationRate: number;
  averageLatencyMs: number;
  averageCostUsd: number;
}

export interface AdminMiraCentralConversationRow {
  id: string;
  phoneNumber: string;
  displayName: string;
  channel: MiraCentralConversationChannel;
  status: MiraCentralConversationStatus;
  flow: MiraCentralFlow;
  currentAgent: string;
  source: MiraCentralConversationSource;
  messageCount: number;
  lastMessageAt: string;
  lastMessagePreview: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminMiraCentralDebugSummary {
  totalMessages: number;
  inboundMessages: number;
  outboundMessages: number;
  aiResponses: number;
  modelCallCount: number;
  toolCallCount: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  totalDurationMs: number;
  averageDurationMs: number;
  modelsUsed: string[];
  agentsUsed: string[];
  lastAiStatus: string;
  lastAiFinishedAt: string;
}

export interface AdminMiraCentralMessage {
  id: string;
  direction: string;
  senderKind: string;
  senderLabel: string;
  content: string;
  responseKey: string;
  meta: Record<string, unknown> | null;
  aiUsage: Record<string, unknown> | null;
  toolCalls: Array<Record<string, unknown>>;
  createdAt: string;
}

export interface AdminMiraCentralConversationDetail {
  id: string;
  phoneNumber: string;
  displayName: string;
  channel: MiraCentralConversationChannel;
  status: MiraCentralConversationStatus;
  flow: MiraCentralFlow;
  currentAgent: string;
  source: MiraCentralConversationSource;
  aiState: Record<string, unknown> | null;
  selectedBusinessId: string;
  selectedProviderId: string;
  handoffTarget: string;
  lastMessageAt: string;
  lastMessagePreview: string;
  createdAt: string;
  updatedAt: string;
  debugSummary: AdminMiraCentralDebugSummary;
  messages: AdminMiraCentralMessage[];
}

export interface AdminMiraCentralTestResponse {
  sessionId: string;
  channel: MiraCentralConversationChannel;
  flow: string;
  responseKey: string;
  message: string;
  trace: {
    runtime: string;
    scope: string;
    step: string;
    agent: string;
  };
}

export interface AdminMiraCentralPageData {
  summary: AdminMiraCentralSummary;
  analytics: AdminMiraCentralAnalytics;
  conversations: AdminMiraCentralConversationRow[];
}

export interface AdminMiraCentralDetailPageData {
  conversation: AdminMiraCentralConversationDetail;
}

export interface AdminBusinessesPageData {
  businesses: AdminBusinessRow[];
}
