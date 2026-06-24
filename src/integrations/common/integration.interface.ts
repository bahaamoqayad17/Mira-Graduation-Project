/**
 * Interface that all integrations should implement
 */
export interface IIntegration {
  /**
   * Initialize the integration
   */
  initialize(): Promise<void>;

  /**
   * Check if integration is healthy
   */
  healthCheck(): Promise<boolean>;

  /**
   * Get integration name
   */
  getName(): string;
}

/**
 * Webhook handler interface
 */
export interface IWebhookHandler {
  /**
   * Verify webhook signature
   */
  verifySignature(payload: any, signature: string): boolean;

  /**
   * Process webhook event
   */
  handleEvent(event: any): Promise<void>;
}

/**
 * Integration configuration
 */
export interface IntegrationConfig {
  apiKey?: string;
  secretKey?: string;
  baseUrl?: string;
  webhookSecret?: string;
  enabled: boolean;
}
