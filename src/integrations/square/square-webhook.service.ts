import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Business,
  BusinessDocument,
} from '../../modules/businesses/schemas/business.schema';
import { SquareSyncService } from './square-sync.service';

interface WebhookEventData {
  type: string;
  id: string;
  object?: Record<string, unknown>;
}

@Injectable()
export class SquareWebhookService {
  private readonly logger = new Logger(SquareWebhookService.name);

  constructor(
    @InjectModel(Business.name) private businessModel: Model<BusinessDocument>,
    private readonly syncService: SquareSyncService,
  ) {}

  /**
   * Find business by Square merchant ID
   */
  private async findBusinessByMerchantId(
    merchantId: string,
  ): Promise<BusinessDocument | null> {
    const business = await this.businessModel
      .findOne({
        'square.merchant_id': merchantId,
        calendar_provider: 'square',
      })
      .exec();

    if (!business) {
      this.logger.warn(
        `No Square-enabled business found for merchant ${merchantId}`,
      );
    }

    return business;
  }

  /**
   * Handle catalog version updated event
   * Triggered when catalog items are created, updated, or deleted
   */
  async handleCatalogUpdated(
    merchantId: string,
    data: WebhookEventData,
  ): Promise<void> {
    this.logger.log(`Processing catalog update for merchant ${merchantId}`);

    const business = await this.findBusinessByMerchantId(merchantId);
    if (!business) return;

    try {
      await this.syncService.syncServices(business._id);
      this.logger.log(
        `Catalog sync completed for business ${business._id.toString()}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to sync catalog for business ${business._id.toString()}`,
        error,
      );
    }
  }

  /**
   * Handle customer created event
   */
  async handleCustomerCreated(
    merchantId: string,
    data: WebhookEventData,
  ): Promise<void> {
    this.logger.log(
      `Processing customer created for merchant ${merchantId}, customer ${data.id}`,
    );

    const business = await this.findBusinessByMerchantId(merchantId);
    if (!business) return;

    try {
      await this.syncService.syncSingleCustomer(business._id, data.id);
      this.logger.log(
        `Customer ${data.id} synced for business ${business._id.toString()}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to sync customer ${data.id} for business ${business._id.toString()}`,
        error,
      );
    }
  }

  /**
   * Handle customer updated event
   */
  async handleCustomerUpdated(
    merchantId: string,
    data: WebhookEventData,
  ): Promise<void> {
    this.logger.log(
      `Processing customer updated for merchant ${merchantId}, customer ${data.id}`,
    );

    const business = await this.findBusinessByMerchantId(merchantId);
    if (!business) return;

    try {
      await this.syncService.syncSingleCustomer(business._id, data.id);
      this.logger.log(
        `Customer ${data.id} updated for business ${business._id.toString()}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to update customer ${data.id} for business ${business._id.toString()}`,
        error,
      );
    }
  }

  /**
   * Handle customer deleted event
   */
  async handleCustomerDeleted(
    merchantId: string,
    data: WebhookEventData,
  ): Promise<void> {
    this.logger.log(
      `Processing customer deleted for merchant ${merchantId}, customer ${data.id}`,
    );

    const business = await this.findBusinessByMerchantId(merchantId);
    if (!business) return;

    try {
      await this.syncService.markCustomerDeleted(business._id, data.id);
      this.logger.log(
        `Customer ${data.id} marked deleted for business ${business._id.toString()}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to delete customer ${data.id} for business ${business._id.toString()}`,
        error,
      );
    }
  }

  /**
   * Handle booking created event
   */
  async handleBookingCreated(
    merchantId: string,
    data: WebhookEventData,
  ): Promise<void> {
    this.logger.log(
      `Processing booking created for merchant ${merchantId}, booking ${data.id}`,
    );

    const business = await this.findBusinessByMerchantId(merchantId);
    if (!business) return;

    try {
      await this.syncService.syncSingleBooking(business._id, data.id);
      this.logger.log(
        `Booking ${data.id} synced for business ${business._id.toString()}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to sync booking ${data.id} for business ${business._id.toString()}`,
        error,
      );
    }
  }

  /**
   * Handle booking updated event
   */
  async handleBookingUpdated(
    merchantId: string,
    data: WebhookEventData,
  ): Promise<void> {
    this.logger.log(
      `Processing booking updated for merchant ${merchantId}, booking ${data.id}`,
    );

    const business = await this.findBusinessByMerchantId(merchantId);
    if (!business) return;

    try {
      await this.syncService.syncSingleBooking(business._id, data.id);
      this.logger.log(
        `Booking ${data.id} updated for business ${business._id.toString()}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to update booking ${data.id} for business ${business._id.toString()}`,
        error,
      );
    }
  }
}
