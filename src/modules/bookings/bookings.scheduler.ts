import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BookingsService } from './bookings.service';

@Injectable()
export class BookingsScheduler {
  private readonly logger = new Logger(BookingsScheduler.name);
  private isRunning = false;

  constructor(private readonly bookingsService: BookingsService) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async markOverdueBookingsAsNoShow(): Promise<void> {
    if (this.isRunning) {
      this.logger.log(
        'No-show sweep is already running, skipping overlapping execution.',
      );
      return;
    }

    this.isRunning = true;
    this.logger.log('Starting daily booking no-show sweep');

    try {
      const result = await this.bookingsService.markOverdueBookingsAsNoShow();
      this.logger.log(
        `Booking no-show sweep completed. matched=${result.matchedCount}, modified=${result.modifiedCount}`,
      );
    } catch (error) {
      this.logger.error('Daily booking no-show sweep failed', error);
    } finally {
      this.isRunning = false;
    }
  }
}
