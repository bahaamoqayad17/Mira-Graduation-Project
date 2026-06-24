import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, ConnectionStates, Model } from 'mongoose';
import { StripeService } from '../../../integrations/stripe/stripe.service';
import { SquareOAuthService } from '../../../integrations/square/square-oauth.service';
import { TwilioService } from '../../../integrations/twilio/twilio.service';
import {
  Message,
  MessageDocument,
} from '../../messages/schemas/message.schema';
import { QdrantService } from '../../ai/vector-style/qdrant.service';
import {
  AdminHealthStatus,
  AdminHealthServiceEntry,
  AdminHealthSummaryResponse,
  AdminIntegrationHealthEntry,
  AdminIntegrationsResponse,
  AdminWebhookHealthEntry,
  AdminWebhooksResponse,
  AdminMessagingHealthResponse,
  AdminMessagingProviderHealthEntry,
  AdminMessagingSummary,
  AdminJobHealthEntry,
  AdminJobsHealthResponse,
} from '../common/types';

@Injectable()
export class AdminHealthService {
  private static readonly MESSAGING_WINDOW_HOURS = 24;

  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(Message.name)
    private readonly messageModel: Model<MessageDocument>,
    private readonly configService: ConfigService,
    private readonly twilioService: TwilioService,
    private readonly stripeService: StripeService,
    private readonly squareOAuthService: SquareOAuthService,
    private readonly qdrantService: QdrantService,
  ) {}

  async check(): Promise<AdminHealthSummaryResponse> {
    return this.getServices();
  }

  async getServices(): Promise<AdminHealthSummaryResponse> {
    const checkedAt = new Date().toISOString();
    const services = await this.getServiceEntries(checkedAt);

    return {
      status: this.resolveOverallStatus(services.map((service) => service.status)),
      services,
    };
  }

  async getIntegrations(): Promise<AdminIntegrationsResponse> {
    const checkedAt = new Date().toISOString();
    const integrations = await this.getIntegrationEntries(checkedAt);

    return {
      status: this.resolveOverallStatus(
        integrations.map((integration) => integration.status),
      ),
      integrations,
    };
  }

  async getWebhooks(): Promise<AdminWebhooksResponse> {
    const checkedAt = new Date().toISOString();
    const stripeEnabled =
      this.configService.get<boolean>('integrations.stripe.enabled') === true;
    const twilioEnabled =
      this.configService.get<boolean>('integrations.twilio.enabled') === true;
    const squareEnabled =
      this.configService.get<boolean>('integrations.square.enabled') === true;

    const platformSecret = this.configService.get<string>(
      'integrations.stripe.webhookSecretPlatform',
    );
    const connectSecret = this.configService.get<string>(
      'integrations.stripe.webhookSecretConnect',
    );
    const squareSignatureKey =
      this.configService.get<string>('SQUARE_WEBHOOK_SIGNATURE_KEY');

    const webhooks: AdminWebhookHealthEntry[] = [
      {
        name: 'twilio_sms',
        provider: 'twilio',
        endpoint: '/api/v1/webhooks/twilio/sms',
        configured: twilioEnabled,
        status: twilioEnabled ? 'healthy' : 'unknown',
        lastCheckedAt: checkedAt,
        reason: twilioEnabled
          ? 'Twilio SMS webhook is active and uses business-level signature verification.'
          : 'Twilio integration disabled.',
      },
      {
        name: 'twilio_status',
        provider: 'twilio',
        endpoint: '/api/v1/webhooks/twilio/status',
        configured: twilioEnabled,
        status: twilioEnabled ? 'healthy' : 'unknown',
        lastCheckedAt: checkedAt,
        reason: twilioEnabled
          ? 'Twilio status callback webhook is active.'
          : 'Twilio integration disabled.',
      },
      {
        name: 'stripe_platform',
        provider: 'stripe',
        endpoint: '/api/v1/webhooks/stripe/platform',
        configured: !!platformSecret,
        status: !stripeEnabled
          ? 'unknown'
          : platformSecret
            ? 'healthy'
            : 'degraded',
        lastCheckedAt: checkedAt,
        reason: !stripeEnabled
          ? 'Stripe integration disabled.'
          : platformSecret
            ? 'Platform webhook secret configured.'
            : 'Missing Stripe platform webhook secret.',
      },
      {
        name: 'stripe_connect',
        provider: 'stripe',
        endpoint: '/api/v1/webhooks/stripe/connect',
        configured: !!connectSecret,
        status: !stripeEnabled
          ? 'unknown'
          : connectSecret
            ? 'healthy'
            : 'degraded',
        lastCheckedAt: checkedAt,
        reason: !stripeEnabled
          ? 'Stripe integration disabled.'
          : connectSecret
            ? 'Connect webhook secret configured.'
            : 'Missing Stripe connect webhook secret.',
      },
      {
        name: 'square',
        provider: 'square',
        endpoint: '/api/v1/webhooks/square',
        configured: !!squareSignatureKey,
        status: !squareEnabled
          ? 'unknown'
          : squareSignatureKey
            ? 'healthy'
            : 'degraded',
        lastCheckedAt: checkedAt,
        reason: !squareEnabled
          ? 'Square integration disabled.'
          : squareSignatureKey
            ? 'Square webhook signature key configured.'
            : 'Missing Square webhook signature key.',
      },
    ];

    return {
      status: this.resolveOverallStatus(webhooks.map((webhook) => webhook.status)),
      webhooks,
    };
  }

  async getMessaging(): Promise<AdminMessagingHealthResponse> {
    const checkedAt = new Date().toISOString();
    const since = new Date(
      Date.now() - AdminHealthService.MESSAGING_WINDOW_HOURS * 60 * 60 * 1000,
    );
    const twilioEnabled =
      this.configService.get<boolean>('integrations.twilio.enabled') === true;

    const [messagingStats] = await this.messageModel
      .aggregate([
        { $match: { createdAt: { $gte: since } } },
        {
          $group: {
            _id: null,
            inboundMessages: {
              $sum: {
                $cond: [{ $eq: ['$direction', 'inbound'] }, 1, 0],
              },
            },
            outboundMessages: {
              $sum: {
                $cond: [{ $eq: ['$direction', 'outbound'] }, 1, 0],
              },
            },
            failedOutboundMessages: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$direction', 'outbound'] },
                      {
                        $in: [
                          '$twilio.status',
                          ['failed', 'undelivered'],
                        ],
                      },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            pendingOutboundMessages: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$direction', 'outbound'] },
                      {
                        $in: [
                          '$twilio.status',
                          ['queued', 'accepted', 'scheduled', 'sending', 'sent'],
                        ],
                      },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            deliveredOutboundMessages: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$direction', 'outbound'] },
                      { $eq: ['$twilio.status', 'delivered'] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            lastMessageAt: { $max: '$createdAt' },
          },
        },
      ])
      .exec();

    const twilioHealthy = await this.safeHealthCheck(() =>
      this.twilioService.healthCheck(),
    );

    const providers: AdminMessagingProviderHealthEntry[] = [
      {
        provider: 'twilio',
        status: !twilioEnabled
          ? 'unknown'
          : twilioHealthy === null
            ? 'unknown'
            : twilioHealthy
              ? 'healthy'
              : 'degraded',
        enabled: twilioEnabled,
        lastCheckedAt: checkedAt,
        reason: !twilioEnabled
          ? 'Twilio integration disabled.'
          : twilioHealthy === null
            ? 'Twilio health probe unavailable.'
            : twilioHealthy
              ? 'Twilio account check succeeded.'
              : 'Twilio health check failed.',
      },
      {
        provider: 'sent_dm',
        status: 'unknown',
        enabled: false,
        lastCheckedAt: checkedAt,
        reason: 'Sent.dm is not integrated in this backend yet.',
      },
    ];

    const summary: AdminMessagingSummary = {
      windowHours: AdminHealthService.MESSAGING_WINDOW_HOURS,
      inboundMessages: messagingStats?.inboundMessages ?? 0,
      outboundMessages: messagingStats?.outboundMessages ?? 0,
      failedOutboundMessages: messagingStats?.failedOutboundMessages ?? 0,
      pendingOutboundMessages: messagingStats?.pendingOutboundMessages ?? 0,
      deliveredOutboundMessages: messagingStats?.deliveredOutboundMessages ?? 0,
      lastMessageAt: this.toIsoOrNull(messagingStats?.lastMessageAt),
    };

    const statuses = [
      ...providers.map((provider) => provider.status),
      summary.failedOutboundMessages > 0 ? 'degraded' : 'healthy',
    ] as AdminHealthStatus[];

    return {
      status: this.resolveOverallStatus(statuses),
      summary,
      providers,
    };
  }

  async getJobs(): Promise<AdminJobsHealthResponse> {
    const checkedAt = new Date().toISOString();
    const squareEnabled =
      this.configService.get<boolean>('integrations.square.enabled') === true;
    const squareHealthy = await this.safeHealthCheck(() =>
      this.squareOAuthService.healthCheck(),
    );

    const jobs: AdminJobHealthEntry[] = [
      {
        name: 'square_sync_services_customers',
        schedule: 'EVERY_12_HOURS',
        enabled: squareEnabled,
        status: !squareEnabled
          ? 'unknown'
          : squareHealthy
            ? 'healthy'
            : 'degraded',
        lastCheckedAt: checkedAt,
        reason: !squareEnabled
          ? 'Square integration disabled, scheduler effectively inactive.'
          : squareHealthy
            ? 'Square sync scheduler is configured through Nest Schedule.'
            : 'Square integration is enabled but its health check is failing.',
      },
    ];

    return {
      status: this.resolveOverallStatus(jobs.map((job) => job.status)),
      jobs,
    };
  }

  private async getServiceEntries(
    checkedAt: string,
  ): Promise<AdminHealthServiceEntry[]> {
    const [twilioHealthy, stripeHealthy, squareHealthy] = await Promise.all([
      this.safeHealthCheck(() => this.twilioService.healthCheck()),
      this.safeHealthCheck(() => this.stripeService.healthCheck()),
      this.safeHealthCheck(() => this.squareOAuthService.healthCheck()),
    ]);

    return [
      {
        name: 'api',
        status: 'healthy',
        latencyMs: 0,
        lastCheckedAt: checkedAt,
      },
      await this.checkMongo(checkedAt),
      this.buildRemoteServiceEntry(
        'twilio',
        checkedAt,
        twilioHealthy,
        this.configService.get<boolean>('integrations.twilio.enabled') === true,
      ),
      this.buildRemoteServiceEntry(
        'stripe',
        checkedAt,
        stripeHealthy,
        this.configService.get<boolean>('integrations.stripe.enabled') === true,
      ),
      this.buildRemoteServiceEntry(
        'square',
        checkedAt,
        squareHealthy,
        this.configService.get<boolean>('integrations.square.enabled') === true,
      ),
      this.buildOpenRouterServiceEntry(checkedAt),
      this.buildQdrantServiceEntry(checkedAt),
    ];
  }

  private async getIntegrationEntries(
    checkedAt: string,
  ): Promise<AdminIntegrationHealthEntry[]> {
    const [twilioHealthy, stripeHealthy, squareHealthy] = await Promise.all([
      this.safeHealthCheck(() => this.twilioService.healthCheck()),
      this.safeHealthCheck(() => this.stripeService.healthCheck()),
      this.safeHealthCheck(() => this.squareOAuthService.healthCheck()),
    ]);

    const openRouterApiKey = this.configService.get<string>(
      'integrations.openrouter.apiKey',
    );
    const qdrantEnabled =
      this.configService.get<boolean>('integrations.qdrant.enabled') === true;
    const qdrantUrl = this.configService.get<string>('integrations.qdrant.url');

    return [
      this.buildIntegrationEntry(
        'twilio',
        checkedAt,
        this.configService.get<boolean>('integrations.twilio.enabled') === true,
        !!this.configService.get<string>('integrations.twilio.accountSid') &&
          !!this.configService.get<string>('integrations.twilio.authToken'),
        twilioHealthy,
      ),
      this.buildIntegrationEntry(
        'stripe',
        checkedAt,
        this.configService.get<boolean>('integrations.stripe.enabled') === true,
        !!this.configService.get<string>('integrations.stripe.secretKey'),
        stripeHealthy,
      ),
      this.buildIntegrationEntry(
        'square',
        checkedAt,
        this.configService.get<boolean>('integrations.square.enabled') === true,
        !!this.configService.get<string>('integrations.square.applicationId') &&
          !!this.configService.get<string>('integrations.square.applicationSecret'),
        squareHealthy,
      ),
      {
        name: 'openrouter',
        enabled: !!openRouterApiKey,
        configured: !!openRouterApiKey,
        status: openRouterApiKey ? 'healthy' : 'unknown',
        lastCheckedAt: checkedAt,
        reason: openRouterApiKey
          ? 'OpenRouter API key configured.'
          : 'OpenRouter API key missing.',
      },
      {
        name: 'qdrant',
        enabled: qdrantEnabled,
        configured: qdrantEnabled && !!qdrantUrl,
        status: !qdrantEnabled
          ? 'unknown'
          : this.qdrantService.isAvailable()
            ? 'healthy'
            : 'degraded',
        lastCheckedAt: checkedAt,
        reason: !qdrantEnabled
          ? 'Qdrant integration disabled.'
          : this.qdrantService.isAvailable()
            ? 'Qdrant client initialized.'
            : 'Qdrant is enabled but client is not available.',
      },
    ];
  }

  private async checkMongo(
    checkedAt: string,
  ): Promise<AdminHealthServiceEntry> {
    const readyState = this.connection.readyState;

    if (readyState === ConnectionStates.connected && this.connection.db) {
      const startedAt = Date.now();

      try {
        await this.connection.db.admin().ping();

        return {
          name: 'mongodb',
          status: 'healthy',
          latencyMs: Date.now() - startedAt,
          lastCheckedAt: checkedAt,
        };
      } catch (error) {
        return {
          name: 'mongodb',
          status: 'degraded',
          lastCheckedAt: checkedAt,
          reason:
            error instanceof Error ? error.message : 'Mongo ping failed',
        };
      }
    }

    return {
      name: 'mongodb',
      status: this.mapMongoStateToStatus(readyState),
      lastCheckedAt: checkedAt,
      reason: this.describeMongoState(readyState),
    };
  }

  private buildRemoteServiceEntry(
    name: string,
    checkedAt: string,
    healthy: boolean | null,
    enabled: boolean,
  ): AdminHealthServiceEntry {
    if (!enabled) {
      return {
        name,
        status: 'unknown',
        lastCheckedAt: checkedAt,
        reason: `${name} integration disabled.`,
      };
    }

    if (healthy === null) {
      return {
        name,
        status: 'degraded',
        lastCheckedAt: checkedAt,
        reason: `${name} health check could not be completed.`,
      };
    }

    return {
      name,
      status: healthy ? 'healthy' : 'degraded',
      lastCheckedAt: checkedAt,
      reason: healthy ? undefined : `${name} health check failed.`,
    };
  }

  private buildOpenRouterServiceEntry(
    checkedAt: string,
  ): AdminHealthServiceEntry {
    const apiKey = this.configService.get<string>('integrations.openrouter.apiKey');

    return {
      name: 'openrouter',
      status: apiKey ? 'healthy' : 'unknown',
      lastCheckedAt: checkedAt,
      reason: apiKey
        ? 'OpenRouter API key configured.'
        : 'OpenRouter API key missing.',
    };
  }

  private buildQdrantServiceEntry(
    checkedAt: string,
  ): AdminHealthServiceEntry {
    const enabled =
      this.configService.get<boolean>('integrations.qdrant.enabled') === true;

    if (!enabled) {
      return {
        name: 'qdrant',
        status: 'unknown',
        lastCheckedAt: checkedAt,
        reason: 'Qdrant integration disabled.',
      };
    }

    return {
      name: 'qdrant',
      status: this.qdrantService.isAvailable() ? 'healthy' : 'degraded',
      lastCheckedAt: checkedAt,
      reason: this.qdrantService.isAvailable()
        ? 'Qdrant client initialized.'
        : 'Qdrant is enabled but client is not available.',
    };
  }

  private buildIntegrationEntry(
    name: string,
    checkedAt: string,
    enabled: boolean,
    configured: boolean,
    healthy: boolean | null,
  ): AdminIntegrationHealthEntry {
    if (!enabled) {
      return {
        name,
        status: 'unknown',
        enabled,
        configured,
        lastCheckedAt: checkedAt,
        reason: `${name} integration disabled.`,
      };
    }

    if (!configured) {
      return {
        name,
        status: 'degraded',
        enabled,
        configured,
        lastCheckedAt: checkedAt,
        reason: `${name} integration is enabled but missing required configuration.`,
      };
    }

    if (healthy === null) {
      return {
        name,
        status: 'degraded',
        enabled,
        configured,
        lastCheckedAt: checkedAt,
        reason: `${name} health check could not be completed.`,
      };
    }

    return {
      name,
      status: healthy ? 'healthy' : 'degraded',
      enabled,
      configured,
      lastCheckedAt: checkedAt,
      reason: healthy ? undefined : `${name} health check failed.`,
    };
  }

  private mapMongoStateToStatus(readyState: number): AdminHealthStatus {
    switch (readyState) {
      case ConnectionStates.connected:
        return 'healthy';
      case ConnectionStates.connecting:
      case ConnectionStates.disconnecting:
        return 'degraded';
      case ConnectionStates.disconnected:
        return 'down';
      default:
        return 'unknown';
    }
  }

  private describeMongoState(readyState: number): string {
    switch (readyState) {
      case ConnectionStates.connected:
        return 'MongoDB connected';
      case ConnectionStates.connecting:
        return 'MongoDB connecting';
      case ConnectionStates.disconnecting:
        return 'MongoDB disconnecting';
      case ConnectionStates.disconnected:
        return 'MongoDB disconnected';
      default:
        return 'MongoDB state unknown';
    }
  }

  private resolveOverallStatus(statuses: AdminHealthStatus[]): AdminHealthStatus {
    if (statuses.some((status) => status === 'down')) {
      return 'down';
    }

    if (statuses.some((status) => status === 'degraded')) {
      return 'degraded';
    }

    if (statuses.some((status) => status === 'healthy')) {
      return 'healthy';
    }

    return 'unknown';
  }

  private async safeHealthCheck(
    callback: () => Promise<boolean>,
  ): Promise<boolean | null> {
    try {
      return await callback();
    } catch {
      return null;
    }
  }

  private toIsoOrNull(value?: Date | string | null): string | null {
    if (!value) {
      return null;
    }

    return new Date(value).toISOString();
  }
}
