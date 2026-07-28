import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Business, BusinessDocument } from './schemas/business.schema';

@Injectable()
export class BusinessTwilioNumberMigrationService implements OnModuleInit {
  private readonly logger = new Logger(
    BusinessTwilioNumberMigrationService.name,
  );

  constructor(
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.backfillTwilioMobileNumbers();
    await this.removeLegacyTwilioObject();
  }

  private async backfillTwilioMobileNumbers(): Promise<void> {
    const result = await this.businessModel.collection.updateMany(
      {
        $and: [
          {
            $or: [
              { twilioMobileNumber: { $exists: false } },
              { twilioMobileNumber: null },
              { twilioMobileNumber: '' },
            ],
          },
          { 'twilio.mobileNumber': { $exists: true, $nin: [null, ''] } },
        ],
      },
      [
        {
          $set: {
            twilioMobileNumber: '$twilio.mobileNumber',
          },
        },
      ],
    );

    if ((result.modifiedCount ?? 0) > 0) {
      this.logger.log(
        `Backfilled twilioMobileNumber for ${result.modifiedCount} business record(s)`,
      );
    }
  }

  private async removeLegacyTwilioObject(): Promise<void> {
    const result = await this.businessModel.updateMany(
      { twilio: { $exists: true } },
      { $unset: { twilio: '' } },
    );

    if ((result.modifiedCount ?? 0) > 0) {
      this.logger.log(
        `Removed legacy twilio object from ${result.modifiedCount} business record(s)`,
      );
    }
  }
}
