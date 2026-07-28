import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BusinessBillingPaymentService } from './business-billing-payment.service';

@Injectable()
export class BusinessBillingCollectionScheduler {
  private readonly logger = new Logger(BusinessBillingCollectionScheduler.name);
  private isRunning = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly billingPaymentService: BusinessBillingPaymentService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async runCollectionCycle(): Promise<void> {
    const enabled = this.configService.get<string>(
      'ENABLE_LOCAL_BILLING_COLLECTION',
    );
    if (enabled !== 'true') {
      return;
    }

    if (this.isRunning) {
      this.logger.log(
        'Business billing collection job is already running, skipping overlap.',
      );
      return;
    }

    this.isRunning = true;
    this.logger.log('Starting local business billing collection job');

    try {
      const result = await this.billingPaymentService.runCollectionCycle();
      this.logger.log(
        `Business billing collection completed. autoCharged=${result.autoCharged}, failedCharges=${result.failedCharges}, createdPaymentLinks=${result.createdPaymentLinks}, smsRemindersSent=${result.smsRemindersSent}, suspendedBusinesses=${result.suspendedBusinesses}`,
      );
    } catch (error) {
      this.logger.error('Business billing collection failed', error);
    } finally {
      this.isRunning = false;
    }
  }
}
