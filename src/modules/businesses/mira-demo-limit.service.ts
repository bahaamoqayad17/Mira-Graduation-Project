import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  MIRA_DEMO_BOOKING_COUNT_STATUSES,
  MIRA_DEMO_BUSINESS_ID,
  MIRA_DEMO_DEFAULT_MAX_CONFIRMED_BOOKINGS_PER_CUSTOMER,
  MIRA_DEMO_DEFAULT_MAX_MESSAGES_PER_CUSTOMER,
} from '../../shared/constants/mira-demo.constants';
import { Booking, BookingDocument } from '../bookings/schemas/booking.schema';
import { Business, BusinessDocument } from './schemas/business.schema';
import { Message, MessageDocument } from '../messages/schemas/message.schema';
import { FeedbackService } from '../feedback/feedback.service';
import { Customer, CustomerDocument } from '../customers/schemas/customer.schema';

type MiraDemoLimitCheck = {
  allowed: boolean;
  reason?: 'message_limit' | 'booking_limit';
  message?: string;
  limit?: number;
  used?: number;
  remaining?: number;
  shouldSendNotice?: boolean;
};

type DemoConfig = {
  maxConfirmedBookingsPerCustomer: number;
  maxMessagesPerCustomer: number;
};

@Injectable()
export class MiraDemoLimitService {
  constructor(
    @InjectModel(Business.name) private businessModel: Model<BusinessDocument>,
    @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
    @InjectModel(Message.name) private messageModel: Model<MessageDocument>,
    @InjectModel(Customer.name) private customerModel: Model<CustomerDocument>,
    private readonly feedbackService: FeedbackService,
  ) {}

  isDemoBusiness(businessId: Types.ObjectId | string): boolean {
    return this.toObjectIdString(businessId) === this.getTargetBusinessId();
  }

  async checkConversationAccess(input: {
    businessId: Types.ObjectId | string;
    customerId: Types.ObjectId | string;
  }): Promise<MiraDemoLimitCheck> {
    if (!this.isDemoBusiness(input.businessId)) {
      return { allowed: true };
    }

    const businessId = this.toObjectId(input.businessId);
    const customerId = this.toObjectId(input.customerId);
    const customer = await this.customerModel
      .findOne({ _id: customerId, business: businessId })
      .select('demoLimit')
      .lean()
      .exec();

    if (customer?.demoLimit?.reachedAt) {
      const shouldSendNotice = !customer.demoLimit.notifiedAt;
      return {
        allowed: false,
        reason: customer.demoLimit.reason,
        limit: customer.demoLimit.limitValue,
        shouldSendNotice,
        message: shouldSendNotice
          ? await this.buildLimitReachedMessage({
              businessId,
              limitType:
                customer.demoLimit.reason === 'booking_limit'
                  ? 'booking'
                  : 'message',
            })
          : undefined,
      };
    }

    const config = await this.getDemoConfig(input.businessId);
    const confirmedBookingCount = await this.bookingModel
      .countDocuments({
        business: businessId,
        customer: customerId,
        status: { $in: [...MIRA_DEMO_BOOKING_COUNT_STATUSES] },
      })
      .exec();

    if (confirmedBookingCount >= config.maxConfirmedBookingsPerCustomer) {
      const limitState = await this.markLimitReached({
        businessId,
        customerId,
        reason: 'booking_limit',
        limitValue: config.maxConfirmedBookingsPerCustomer,
      });
      return {
        allowed: false,
        reason: 'booking_limit',
        limit: config.maxConfirmedBookingsPerCustomer,
        used: confirmedBookingCount,
        remaining: 0,
        shouldSendNotice: limitState.shouldSendNotice,
        message: limitState.shouldSendNotice
          ? await this.buildLimitReachedMessage({
              businessId,
              limitType: 'booking',
            })
          : undefined,
      };
    }

    const used = await this.messageModel
      .countDocuments({
        business: businessId,
        direction: 'inbound',
        'sender.kind': 'customer',
        'sender.ref': customerId,
      })
      .exec();

    if (used >= config.maxMessagesPerCustomer) {
      const limitState = await this.markLimitReached({
        businessId,
        customerId,
        reason: 'message_limit',
        limitValue: config.maxMessagesPerCustomer,
      });
      return {
        allowed: false,
        reason: 'message_limit',
        limit: config.maxMessagesPerCustomer,
        used,
        remaining: 0,
        shouldSendNotice: limitState.shouldSendNotice,
        message: limitState.shouldSendNotice
          ? await this.buildLimitReachedMessage({
              businessId,
              limitType: 'message',
            })
          : undefined,
      };
    }

    return {
      allowed: true,
      limit: config.maxMessagesPerCustomer,
      used,
      remaining: Math.max(0, config.maxMessagesPerCustomer - used),
    };
  }

  async markLimitNoticeSent(input: {
    businessId: Types.ObjectId | string;
    customerId: Types.ObjectId | string;
  }): Promise<void> {
    if (!this.isDemoBusiness(input.businessId)) {
      return;
    }

    await this.customerModel
      .updateOne(
        {
          _id: this.toObjectId(input.customerId),
          business: this.toObjectId(input.businessId),
          'demoLimit.reachedAt': { $exists: true },
          'demoLimit.notifiedAt': { $exists: false },
        },
        {
          $set: {
            'demoLimit.notifiedAt': new Date(),
          },
        },
      )
      .exec();
  }

  async assertCanConfirmBooking(input: {
    businessId: Types.ObjectId | string;
    customerId: Types.ObjectId | string;
    incrementBy?: number;
  }): Promise<void> {
    const result = await this.checkConfirmedBookingLimit(input);
    if (!result.allowed) {
      throw new BadRequestException(
        result.message ?? 'Demo booking limit reached.',
      );
    }
  }

  async checkConfirmedBookingLimit(input: {
    businessId: Types.ObjectId | string;
    customerId: Types.ObjectId | string;
    incrementBy?: number;
  }): Promise<MiraDemoLimitCheck> {
    if (!this.isDemoBusiness(input.businessId)) {
      return { allowed: true };
    }

    const config = await this.getDemoConfig(input.businessId);
    const incrementBy = Math.max(1, input.incrementBy ?? 1);
    const businessId = this.toObjectId(input.businessId);
    const customerId = this.toObjectId(input.customerId);
    const used = await this.bookingModel
      .countDocuments({
        business: businessId,
        customer: customerId,
        status: { $in: [...MIRA_DEMO_BOOKING_COUNT_STATUSES] },
      })
      .exec();

    if (used + incrementBy > config.maxConfirmedBookingsPerCustomer) {
      await this.markLimitReached({
        businessId,
        customerId,
        reason: 'booking_limit',
        limitValue: config.maxConfirmedBookingsPerCustomer,
      });
      const message = await this.buildLimitReachedMessage({
        businessId,
        limitType: 'booking',
      });
      return {
        allowed: false,
        reason: 'booking_limit',
        limit: config.maxConfirmedBookingsPerCustomer,
        used,
        remaining: Math.max(0, config.maxConfirmedBookingsPerCustomer - used),
        message,
      };
    }

    return {
      allowed: true,
      limit: config.maxConfirmedBookingsPerCustomer,
      used,
      remaining: Math.max(
        0,
        config.maxConfirmedBookingsPerCustomer - used - incrementBy,
      ),
    };
  }

  private async getDemoConfig(
    businessId: Types.ObjectId | string,
  ): Promise<DemoConfig> {
    const business = await this.businessModel
      .findById(this.toObjectId(businessId))
      .select('demoConfig')
      .lean()
      .exec();

    const demoConfig = (business?.demoConfig ?? {}) as Record<string, unknown>;
    const maxConfirmedBookingsPerCustomer =
      this.toPositiveInteger(demoConfig.maxConfirmedBookingsPerCustomer) ??
      MIRA_DEMO_DEFAULT_MAX_CONFIRMED_BOOKINGS_PER_CUSTOMER;
    const maxMessagesPerCustomer =
      this.toPositiveInteger(demoConfig.maxMessagesPerCustomer) ??
      this.toPositiveInteger(demoConfig.maxMessagesPerCustomerPerMonth) ??
      MIRA_DEMO_DEFAULT_MAX_MESSAGES_PER_CUSTOMER;

    return {
      maxConfirmedBookingsPerCustomer,
      maxMessagesPerCustomer,
    };
  }

  private getTargetBusinessId(): string {
    return process.env.MIRA_TESTING_BUSINESS_ID?.trim() || MIRA_DEMO_BUSINESS_ID;
  }

  private async markLimitReached(input: {
    businessId: Types.ObjectId;
    customerId: Types.ObjectId;
    reason: 'message_limit' | 'booking_limit';
    limitValue: number;
  }): Promise<{ shouldSendNotice: boolean }> {
    const customer = await this.customerModel
      .findOne({ _id: input.customerId, business: input.businessId })
      .select('demoLimit')
      .lean()
      .exec();

    if (customer?.demoLimit?.reachedAt) {
      return {
        shouldSendNotice: !customer.demoLimit.notifiedAt,
      };
    }

    await this.customerModel
      .updateOne(
        { _id: input.customerId, business: input.businessId },
        {
          $set: {
            demoLimit: {
              reachedAt: new Date(),
              reason: input.reason,
              limitValue: input.limitValue,
            },
          },
        },
      )
      .exec();

    return { shouldSendNotice: true };
  }

  private async buildLimitReachedMessage(input: {
    businessId: Types.ObjectId | string;
    limitType: 'message' | 'booking';
  }): Promise<string> {
    const businessId = this.toObjectId(input.businessId);

    try {
      const feedback = await this.feedbackService.createProviderFeedbackToken({
        businessId,
        source: 'manual_link',
      });

      const opening =
        input.limitType === 'booking'
          ? 'You have reached the booking limit for this public Mira demo.'
          : 'You have reached the messaging limit for this public Mira demo.';

      return [
        opening,
        '',
        'Thank you for spending some time with me today.',
        'I hope this gave you a better feel for how Mira can support your business and simplify the conversations that happen every day.',
        'This is only the beginning. The feedback you share today helps shape the features we build tomorrow.',
        "If you have a moment, I'd really appreciate hearing what you think.",
        "Here's your feedback page:",
        feedback.url,
        '',
        'And thank you again for being one of the first to experience Mira.',
      ].join('\n');
    } catch {
      return [
        input.limitType === 'booking'
          ? 'You have reached the booking limit for this public Mira demo.'
          : 'You have reached the messaging limit for this public Mira demo.',
        '',
        'Thank you for spending some time with me today.',
        'I hope this gave you a better feel for how Mira can support your business and simplify the conversations that happen every day.',
        'This is only the beginning. The feedback you share today helps shape the features we build tomorrow.',
        'And thank you again for being one of the first to experience Mira.',
      ].join('\n');
    }
  }

  private toObjectId(value: Types.ObjectId | string): Types.ObjectId {
    return typeof value === 'string' ? new Types.ObjectId(value) : value;
  }

  private toObjectIdString(value: Types.ObjectId | string): string {
    return typeof value === 'string' ? value : value.toString();
  }

  private toPositiveInteger(value: unknown): number | undefined {
    if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
      return value;
    }

    if (typeof value === 'string') {
      const parsed = Number.parseInt(value, 10);
      if (Number.isInteger(parsed) && parsed > 0) {
        return parsed;
      }
    }

    return undefined;
  }
}
