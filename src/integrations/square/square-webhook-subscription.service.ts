import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SquareApiClient, SquareTokenContext } from './square-api.client';

const SQUARE_API_VERSION = '2024-11-20';

@Injectable()
export class SquareWebhookSubscriptionService {
  private readonly logger = new Logger(SquareWebhookSubscriptionService.name);
  private readonly webhookNotificationUrl: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly squareApiClient: SquareApiClient,
  ) {
    const baseUrl = this.configService.get<string>(
      'API_BASE_URL',
      'http://localhost:4000',
    );
    this.webhookNotificationUrl = `${baseUrl}/api/v1/webhooks/square`;
  }

  /**
   * Setup webhook subscription for a business
   * Call this after OAuth connection is established
   */
  async setupWebhookSubscription(context: SquareTokenContext): Promise<{
    success: boolean;
    subscriptionId?: string;
    error?: string;
  }> {
    this.logger.log(
      `Setting up webhook subscription for merchant ${context.merchantId}`,
    );

    const baseUrl =
      context.environment === 'production'
        ? 'https://connect.squareup.com'
        : 'https://connect.squareupsandbox.com';

    try {
      // First, list existing subscriptions to avoid duplicates
      const listResponse = await fetch(`${baseUrl}/v2/webhooks/subscriptions`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${context.accessToken}`,
          'Content-Type': 'application/json',
          'Square-Version': SQUARE_API_VERSION,
        },
      });

      const listData = (await listResponse.json()) as {
        subscriptions?: Array<{
          id: string;
          notification_url: string;
          enabled: boolean;
        }>;
      };

      // Check if we already have a subscription for this URL
      const existingSubscription = listData.subscriptions?.find(
        (s) => s.notification_url === this.webhookNotificationUrl && s.enabled,
      );

      if (existingSubscription) {
        this.logger.log(
          `Webhook subscription already exists: ${existingSubscription.id}`,
        );
        return { success: true, subscriptionId: existingSubscription.id };
      }

      // Create new subscription
      const createResponse = await fetch(
        `${baseUrl}/v2/webhooks/subscriptions`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${context.accessToken}`,
            'Content-Type': 'application/json',
            'Square-Version': SQUARE_API_VERSION,
          },
          body: JSON.stringify({
            idempotency_key: `webhook-${context.merchantId}-${Date.now()}`,
            subscription: {
              name: 'Lucien AI Integration',
              enabled: true,
              event_types: [
                'catalog.version.updated',
                'customer.created',
                'customer.updated',
                'customer.deleted',
                'booking.created',
                'booking.updated',
              ],
              notification_url: this.webhookNotificationUrl,
              api_version: SQUARE_API_VERSION,
            },
          }),
        },
      );

      const createData = (await createResponse.json()) as {
        subscription?: { id: string };
        errors?: Array<{ detail: string }>;
      };

      if (!createResponse.ok || createData.errors) {
        const errorMsg =
          createData.errors?.[0]?.detail || `HTTP ${createResponse.status}`;
        this.logger.error(`Failed to create webhook subscription: ${errorMsg}`);
        return { success: false, error: errorMsg };
      }

      this.logger.log(
        `Webhook subscription created: ${createData.subscription?.id}`,
      );
      return { success: true, subscriptionId: createData.subscription?.id };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `Failed to setup webhook subscription: ${errorMsg}`,
        error,
      );
      return { success: false, error: errorMsg };
    }
  }

  /**
   * Delete webhook subscription
   */
  async deleteWebhookSubscription(
    context: SquareTokenContext,
    subscriptionId: string,
  ): Promise<boolean> {
    const baseUrl =
      context.environment === 'production'
        ? 'https://connect.squareup.com'
        : 'https://connect.squareupsandbox.com';

    try {
      const response = await fetch(
        `${baseUrl}/v2/webhooks/subscriptions/${subscriptionId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${context.accessToken}`,
            'Square-Version': SQUARE_API_VERSION,
          },
        },
      );

      return response.ok;
    } catch (error) {
      this.logger.error(
        `Failed to delete webhook subscription ${subscriptionId}`,
        error,
      );
      return false;
    }
  }
}
