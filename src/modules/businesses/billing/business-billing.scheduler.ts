import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BusinessBillingComputationService } from './business-billing-computation.service';

@Injectable()
export class BusinessBillingScheduler {
  private readonly logger = new Logger(BusinessBillingScheduler.name);
  private isRunning = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly businessBillingComputationService: BusinessBillingComputationService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_1AM)
  async generateClosedPeriodInvoices(): Promise<void> {
    const enabled = this.configService.get<string>(
      'ENABLE_LOCAL_BILLING_INVOICE_GENERATION',
    );
    if (enabled !== 'true') {
      return;
    }

    if (this.isRunning) {
      this.logger.log(
        'Business billing cycle job is already running, skipping overlapping execution.',
      );
      return;
    }

    this.isRunning = true;
    this.logger.log('Starting local business billing cycle job');

    try {
      const result =
        await this.businessBillingComputationService.generateDueInvoices();
      this.logger.log(
        `Business billing cycle completed. scanned=${result.scanned}, created=${result.created}, advanced=${result.advanced}, skipped=${result.skipped}`,
      );
    } catch (error) {
      this.logger.error('Business billing cycle failed', error);
    } finally {
      this.isRunning = false;
    }
  }
}
