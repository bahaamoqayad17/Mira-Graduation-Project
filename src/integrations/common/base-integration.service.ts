import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Base class for all external API integrations
 * Provides common functionality like error handling, logging, and request management
 */
@Injectable()
export abstract class BaseIntegrationService {
  protected readonly logger: Logger;

  constructor(
    protected readonly configService: ConfigService,
    protected readonly integrationName: string,
  ) {
    this.logger = new Logger(integrationName);
  }

  /**
   * Initialize the integration (e.g., verify API keys, test connection)
   */
  abstract initialize(): Promise<void>;

  /**
   * Health check for the integration
   */
  abstract healthCheck(): Promise<boolean>;

  /**
   * Get integration configuration
   */
  protected getConfig(key: string): string {
    const value = this.configService.get<string>(key);
    if (!value) {
      throw new Error(
        `Missing configuration: ${key} for ${this.integrationName}`,
      );
    }
    return value;
  }

  /**
   * Log integration errors
   */
  protected logError(message: string, error: any): void {
    this.logger.error(`${message}: ${error?.message}`, error?.stack);
  }

  /**
   * Log integration info
   */
  protected logInfo(message: string, data?: any): void {
    this.logger.log(message, data);
  }
}
