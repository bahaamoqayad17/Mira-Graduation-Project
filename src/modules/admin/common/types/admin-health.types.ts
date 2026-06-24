export type AdminHealthStatus = 'healthy' | 'degraded' | 'down' | 'unknown';

export type AdminHealthServiceEntry = {
  name: string;
  status: AdminHealthStatus;
  latencyMs?: number;
  lastCheckedAt: string;
  reason?: string;
};

export type AdminHealthSummaryResponse = {
  status: AdminHealthStatus;
  services: AdminHealthServiceEntry[];
};

export type AdminIntegrationHealthEntry = {
  name: string;
  status: AdminHealthStatus;
  enabled: boolean;
  configured: boolean;
  lastCheckedAt: string;
  reason?: string;
};

export type AdminIntegrationsResponse = {
  status: AdminHealthStatus;
  integrations: AdminIntegrationHealthEntry[];
};

export type AdminWebhookHealthEntry = {
  name: string;
  provider: string;
  endpoint: string;
  status: AdminHealthStatus;
  configured: boolean;
  lastCheckedAt: string;
  reason?: string;
};

export type AdminWebhooksResponse = {
  status: AdminHealthStatus;
  webhooks: AdminWebhookHealthEntry[];
};

export type AdminMessagingProviderHealthEntry = {
  provider: string;
  status: AdminHealthStatus;
  enabled: boolean;
  lastCheckedAt: string;
  reason?: string;
};

export type AdminMessagingSummary = {
  windowHours: number;
  inboundMessages: number;
  outboundMessages: number;
  failedOutboundMessages: number;
  pendingOutboundMessages: number;
  deliveredOutboundMessages: number;
  lastMessageAt?: string | null;
};

export type AdminMessagingHealthResponse = {
  status: AdminHealthStatus;
  summary: AdminMessagingSummary;
  providers: AdminMessagingProviderHealthEntry[];
};

export type AdminJobHealthEntry = {
  name: string;
  status: AdminHealthStatus;
  schedule: string;
  enabled: boolean;
  lastCheckedAt: string;
  reason?: string;
};

export type AdminJobsHealthResponse = {
  status: AdminHealthStatus;
  jobs: AdminJobHealthEntry[];
};
