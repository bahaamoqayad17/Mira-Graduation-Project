import { Injectable, Logger } from '@nestjs/common';
// import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Business,
  BusinessDocument,
} from 'src/modules/businesses/schemas/business.schema';
import { SquareSyncService } from './square-sync.service';

@Injectable()
export class SquareSyncScheduler {
  private readonly logger = new Logger(SquareSyncScheduler.name);
  private isRunning = false;

  constructor(
    @InjectModel(Business.name) private businessModel: Model<BusinessDocument>,
    private readonly syncService: SquareSyncService,
  ) {}

  /**
   * Sync services and customers every 12 hours
   */
  // @Cron(CronExpression.EVERY_12_HOURS)
  // @Cron(CronExpression.EVERY_10_SECONDS)
  async syncServicesAndCustomers(): Promise<void> {
    if (this.isRunning) {
      this.logger.log('Sync already in progress, skipping...');
      return;
    }

    this.isRunning = true;
    this.logger.log('Starting scheduled services and customers sync');

    try {
      const businesses = await this.getSquareBusinesses();
      this.logger.log(`Found ${businesses.length} Square-enabled businesses`);

      for (const business of businesses) {
        try {
          this.logger.log(
            `Syncing services for business ${business._id.toString()}`,
          );
          const servicesResult = await this.syncService.syncServices(
            business._id,
          );

          this.logger.log(
            `Syncing customers for business ${business._id.toString()}`,
          );
          const customersResult = await this.syncService.syncCustomers(
            business._id,
          );

          this.logger.log(
            `Business ${business._id.toString()}: services=${servicesResult.synced} ,customers=${customersResult.synced}`,
          );
        } catch (error) {
          this.logger.error(
            `Failed to sync business ${business._id.toString()}`,
            error,
          );
        }
      }
    } finally {
      this.isRunning = false;
      this.logger.log('Scheduled services and customers sync completed');
    }
  }

  /**
   * Sync bookings every 5 minutes
   */
  //   @Cron(CronExpression.EVERY_10_SECONDS)
  //   async syncBookings(): Promise<void> {
  //     this.logger.log('Starting scheduled bookings sync');

  //     try {
  //       const businesses = await this.getSquareBusinesses();

  //       for (const business of businesses) {
  //         try {
  //           // Sync bookings from the last hour to catch any missed updates
  //           const since = new Date(Date.now() - 60 * 60 * 1000);
  //           const result = await this.syncService.syncBookings(
  //             business._id,
  //             since,
  //           );

  //           this.logger.log(
  //             `Business ${business._id.toString()}: bookings synced=${result.synced}`,
  //           );
  //         } catch (error) {
  //           this.logger.error(
  //             `Failed to sync bookings for business ${business._id.toString()}`,
  //             error,
  //           );
  //         }
  //       }
  //     } finally {
  //       this.logger.log('Scheduled bookings sync completed');
  //     }
  //   }

  /**
   * Get all businesses with Square as calendar provider
   */
  async getSquareBusinesses(): Promise<BusinessDocument[]> {
    return this.businessModel
      .find({
        calendar_provider: 'square',
        'square.merchant_id': { $exists: true, $ne: null },
        'square.access_token': { $exists: true, $ne: null },
        'square.location_id': { $exists: true, $ne: null },
      })
      .exec();
  }
}
