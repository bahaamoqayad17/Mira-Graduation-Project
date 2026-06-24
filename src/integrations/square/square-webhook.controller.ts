import {
  Controller,
  Post,
  Body,
  Headers,
  HttpCode,
  HttpStatus,
  Logger,
  Req,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { Request } from 'express';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { SquareWebhookService } from './square-webhook.service';

interface SquareWebhookEvent {
  merchant_id: string;
  type: string;
  event_id: string;
  created_at: string;
  data: {
    type: string;
    id: string;
    object?: Record<string, unknown>;
  };
}

@Controller('webhooks/square')
export class SquareWebhookController {
  private readonly logger = new Logger(SquareWebhookController.name);
  private readonly webhookSignatureKey: string | undefined;

  constructor(
    private readonly configService: ConfigService,
    private readonly webhookService: SquareWebhookService,
  ) {
    this.webhookSignatureKey = this.configService.get<string>(
      'SQUARE_WEBHOOK_SIGNATURE_KEY',
    );
  }

  /**
   * Square Webhook endpoint
   * POST /api/v1/webhooks/square
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Body() event: SquareWebhookEvent,
    @Headers('x-square-hmacsha256-signature') signature: string,
  ): Promise<{ received: boolean }> {
    const startTime = Date.now();

    // Verify signature if key is configured
    if (this.webhookSignatureKey) {
      const rawBody = req.rawBody;
      if (!rawBody) {
        this.logger.warn(
          'Webhook received without raw body for signature verification',
        );
        return { received: false };
      }

      const isValid = this.verifySignature(rawBody, signature);
      if (!isValid) {
        this.logger.warn(
          `Invalid webhook signature for event ${event.event_id}`,
        );
        return { received: false };
      }
    }

    this.logger.log(
      `Received Square webhook: type=${event.type}, merchant=${event.merchant_id}, event_id=${event.event_id}`,
    );

    // Process asynchronously to return 200 quickly
    this.processEventAsync(event).catch((err) => {
      this.logger.error(
        `Failed to process webhook event ${event.event_id}`,
        err,
      );
    });

    const duration = Date.now() - startTime;
    this.logger.log(`Webhook acknowledged in ${duration}ms`);

    return { received: true };
  }

  /**
   * Verify Square webhook signature using HMAC-SHA256
   */
  private verifySignature(rawBody: Buffer, signature: string): boolean {
    if (!this.webhookSignatureKey || !signature) {
      return false;
    }

    try {
      const hmac = crypto.createHmac('sha256', this.webhookSignatureKey);
      hmac.update(rawBody);
      const expectedSignature = hmac.digest('base64');

      return crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expectedSignature),
      );
    } catch (error) {
      this.logger.error('Signature verification error', error);
      return false;
    }
  }

  /**
   * Process webhook event asynchronously
   */
  private async processEventAsync(event: SquareWebhookEvent): Promise<void> {
    const { merchant_id, type, data } = event;

    switch (type) {
      // Catalog events
      case 'catalog.version.updated':
        await this.webhookService.handleCatalogUpdated(merchant_id, data);
        break;

      // Customer events
      case 'customer.created':
        await this.webhookService.handleCustomerCreated(merchant_id, data);
        break;
      case 'customer.updated':
        await this.webhookService.handleCustomerUpdated(merchant_id, data);
        break;
      case 'customer.deleted':
        await this.webhookService.handleCustomerDeleted(merchant_id, data);
        break;

      // Booking events
      case 'booking.created':
        await this.webhookService.handleBookingCreated(merchant_id, data);
        break;
      case 'booking.updated':
        await this.webhookService.handleBookingUpdated(merchant_id, data);
        break;

      default:
        this.logger.log(`Unhandled webhook event type: ${type}`);
    }
  }
}
