import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import {
  Booking,
  BookingDocument,
} from '../../bookings/schemas/booking.schema';
import {
  Business,
  BusinessDocument,
} from '../../businesses/schemas/business.schema';
import {
  Conversation,
  ConversationDocument,
} from '../../conversations/schemas/conversation.schema';
import {
  Customer,
  CustomerDocument,
} from '../../customers/schemas/customer.schema';
import { Message, MessageDocument } from '../../messages/schemas/message.schema';
import { Payment, PaymentDocument } from '../../payments/schemas/payment.schema';
import { Service, ServiceDocument } from '../../services/schemas/service.schema';
import { Member, MemberDocument } from '../../users/schemas/member.schema';
import { User, UserDocument } from '../../users/schemas/user.schema';
import {
  buildAdminPagination,
  normalizeAdminDateRange,
  normalizeAdminSortDirection,
} from '../common/utils';
import {
  AdminBookingDetailResponseDto,
  AdminBookingsListResponseDto,
  AdminBookingsQueryDto,
  AdminBookingsSummaryResponseDto,
} from './dto';

@Injectable()
export class AdminBookingsService {
  constructor(
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(Member.name)
    private readonly memberModel: Model<MemberDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Service.name)
    private readonly serviceModel: Model<ServiceDocument>,
    @InjectModel(Payment.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Conversation.name)
    private readonly conversationModel: Model<ConversationDocument>,
    @InjectModel(Message.name)
    private readonly messageModel: Model<MessageDocument>,
  ) {}

  async findAll(
    query: AdminBookingsQueryDto,
  ): Promise<AdminBookingsListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'startAt';
    const pipeline = this.buildBookingsPipeline(query);

    const countResult = await this.bookingModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countResult[0]?.total ?? 0);

    const rows = await this.bookingModel
      .aggregate([
        ...pipeline,
        { $sort: { [sortField]: sortDirection, _id: -1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: rows.map((row: any) => ({
        id: String(row._id),
        business: {
          id: row.businessDoc?._id ? String(row.businessDoc._id) : '',
          name: row.businessDoc?.name ?? 'Unknown business',
        },
        customer: {
          id: row.customerDoc?._id ? String(row.customerDoc._id) : '',
          name: row.customerDoc?.name ?? 'Unknown customer',
          mobile_number: row.customerDoc?.mobile_number ?? '',
          email: row.customerDoc?.email ?? null,
        },
        provider: {
          id: row.providerDoc?._id ? String(row.providerDoc._id) : null,
          name:
            row.providerDoc?.providerDisplayName ??
            row.providerUserDoc?.name ??
            null,
          email: row.providerUserDoc?.email ?? null,
        },
        service: {
          id: row.serviceDoc?._id ? String(row.serviceDoc._id) : '',
          name: row.serviceDoc?.name ?? 'Unknown service',
          durationMins: Number(
            row.serviceDoc?.durationMins ?? row.durationMins ?? 0,
          ),
        },
        status: row.status,
        source: row.source,
        paymentStatus: row.paymentStatus,
        amount: Number(row.amount ?? 0),
        currency: row.currency ?? 'USD',
        startAt: new Date(row.startAt).toISOString(),
        endAt: new Date(row.endAt).toISOString(),
        createdAt: this.toIsoOrNull(row.createdAt),
        hasPaymentRecord: row.hasPaymentRecord === true,
        relatedConversationId: row.relatedConversationDoc?._id
          ? String(row.relatedConversationDoc._id)
          : null,
        hasConversationContext: row.hasConversationContext === true,
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async getSummary(
    query: AdminBookingsQueryDto,
  ): Promise<AdminBookingsSummaryResponseDto> {
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });
    const pipeline = this.buildBookingsPipeline(query);
    const summary = await this.bookingModel
      .aggregate([
        ...pipeline,
        {
          $group: {
            _id: null,
            totalBookings: { $sum: 1 },
            pendingBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
            },
            confirmedBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] },
            },
            completedBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
            cancelledBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
            },
            noShowBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'no_show'] }, 1, 0] },
            },
            paidBookings: {
              $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, 1, 0] },
            },
            requiresPaymentBookings: {
              $sum: {
                $cond: [{ $eq: ['$paymentStatus', 'requires_payment'] }, 1, 0],
              },
            },
            unpaidBookings: {
              $sum: { $cond: [{ $eq: ['$paymentStatus', 'unpaid'] }, 1, 0] },
            },
            refundedBookings: {
              $sum: { $cond: [{ $eq: ['$paymentStatus', 'refunded'] }, 1, 0] },
            },
            revenueFromBookings: {
              $sum: {
                $cond: [
                  { $in: ['$status', ['confirmed', 'completed']] },
                  '$amount',
                  0,
                ],
              },
            },
            collectedRevenue: {
              $sum: {
                $cond: [
                  { $eq: ['$paymentDoc.status', 'succeeded'] },
                  '$paymentDoc.amount',
                  0,
                ],
              },
            },
          },
        },
      ])
      .exec();

    const row = summary[0];
    const totalBookings = Number(row?.totalBookings ?? 0);
    const successfulBookings =
      Number(row?.confirmedBookings ?? 0) + Number(row?.completedBookings ?? 0);
    const failedBookings =
      Number(row?.cancelledBookings ?? 0) + Number(row?.noShowBookings ?? 0);

    return {
      periodStart: dateRange.from ? dateRange.from.toISOString() : null,
      periodEnd: dateRange.to ? dateRange.to.toISOString() : null,
      totalBookings,
      pendingBookings: Number(row?.pendingBookings ?? 0),
      confirmedBookings: Number(row?.confirmedBookings ?? 0),
      completedBookings: Number(row?.completedBookings ?? 0),
      successfulBookings,
      cancelledBookings: Number(row?.cancelledBookings ?? 0),
      noShowBookings: Number(row?.noShowBookings ?? 0),
      failedBookings,
      paidBookings: Number(row?.paidBookings ?? 0),
      requiresPaymentBookings: Number(row?.requiresPaymentBookings ?? 0),
      unpaidBookings: Number(row?.unpaidBookings ?? 0),
      refundedBookings: Number(row?.refundedBookings ?? 0),
      bookingConversionRateEstimate:
        totalBookings > 0 ? successfulBookings / totalBookings : 0,
      revenueFromBookings: Number(row?.revenueFromBookings ?? 0),
      collectedRevenue: Number(row?.collectedRevenue ?? 0),
    };
  }

  async findOne(bookingId: string): Promise<AdminBookingDetailResponseDto> {
    const booking = await this.requireBooking(bookingId);

    const [
      business,
      customer,
      providerMember,
      providerUser,
      service,
      payment,
      relatedConversation,
    ] = await Promise.all([
      this.businessModel.findById(booking.business).lean().exec(),
      this.customerModel.findById(booking.customer).lean().exec(),
      booking.provider
        ? this.memberModel.findById(booking.provider).lean().exec()
        : Promise.resolve(null),
      booking.provider
        ? this.memberModel
            .findById(booking.provider)
            .populate('user', 'name email')
            .lean()
            .exec()
        : Promise.resolve(null),
      this.serviceModel.findById(booking.service).lean().exec(),
      this.paymentModel.findOne({ booking: booking._id }).lean().exec(),
      this.conversationModel
        .findOne({
          business: booking.business,
          customer: booking.customer,
        })
        .sort({ lastMessageAt: -1, updatedAt: -1, _id: -1 })
        .lean()
        .exec(),
    ]);

    let relatedConversationUsage:
      | {
          messageCount: number;
          aiCostUsd: number;
        }
      | null = null;

    if (relatedConversation?._id) {
      const usageRows = await this.messageModel
        .aggregate([
          {
            $match: {
              conversation: new Types.ObjectId(String(relatedConversation._id)),
            },
          },
          {
            $group: {
              _id: null,
              messageCount: { $sum: 1 },
              aiCostUsd: {
                $sum: { $ifNull: ['$aiUsage.estimatedCostUsd', 0] },
              },
            },
          },
        ])
        .exec();

      relatedConversationUsage = {
        messageCount: Number(usageRows[0]?.messageCount ?? 0),
        aiCostUsd: Number(usageRows[0]?.aiCostUsd ?? 0),
      };
    }

    return {
      id: String(booking._id),
      business: {
        id: business?._id ? String(business._id) : String(booking.business),
        name: business?.name ?? 'Unknown business',
      },
      customer: {
        id: customer?._id ? String(customer._id) : String(booking.customer),
        name: customer?.name ?? 'Unknown customer',
        mobile_number: customer?.mobile_number ?? '',
        email: customer?.email ?? null,
      },
      provider: {
        id: providerMember?._id ? String(providerMember._id) : null,
        name:
          (providerUser as any)?.providerDisplayName ??
          ((providerUser as any)?.user?.name ?? null),
        email: ((providerUser as any)?.user?.email as string | null) ?? null,
      },
      service: {
        id: service?._id ? String(service._id) : String(booking.service),
        name: service?.name ?? 'Unknown service',
        durationMins: Number(service?.durationMins ?? booking.durationMins ?? 0),
      },
      status: booking.status,
      source: booking.source,
      paymentStatus: booking.paymentStatus,
      amount: Number(booking.amount ?? 0),
      currency: booking.currency ?? 'USD',
      durationMins: Number(booking.durationMins ?? 0),
      startAt: new Date(booking.startAt).toISOString(),
      endAt: new Date(booking.endAt).toISOString(),
      notes: booking.notes ?? null,
      payment: payment
        ? {
            id: String(payment._id),
            status: payment.status,
            amount: Number(payment.amount ?? 0),
            currency: payment.currency ?? 'USD',
            receiptUrl: payment.stripe?.receiptUrl ?? null,
            refundReason: payment.refundReason ?? null,
            createdAt: this.toIsoOrNull((payment as any).createdAt),
          }
        : null,
      relatedConversation: relatedConversation
        ? {
            id: String(relatedConversation._id),
            channel: relatedConversation.channel,
            status: relatedConversation.status,
            lastMessageAt: this.toIsoOrNull(relatedConversation.lastMessageAt),
            lastMessagePreview:
              relatedConversation.lastMessagePreview ?? null,
            messageCount: Number(
              relatedConversationUsage?.messageCount ?? 0,
            ),
            aiCostUsd: Number(relatedConversationUsage?.aiCostUsd ?? 0),
            matchReason: 'same_customer_business_latest',
          }
        : null,
      sync: {
        squareBookingId: booking.squareBookingId ?? null,
        squareSlotId: booking.squareSlotId ?? null,
        syncStatus: booking.syncStatus ?? null,
        lastSyncedAt: this.toIsoOrNull(booking.lastSyncedAt),
      },
      createdAt: this.toIsoOrNull((booking as any).createdAt),
      updatedAt: this.toIsoOrNull((booking as any).updatedAt),
    };
  }

  private buildBookingsPipeline(
    query: AdminBookingsQueryDto,
  ): PipelineStage[] {
    const match: Record<string, unknown> = {};
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    if (query.businessId) {
      match.business = this.toObjectIdOrThrow(query.businessId, 'businessId');
    }
    if (query.customerId) {
      match.customer = this.toObjectIdOrThrow(query.customerId, 'customerId');
    }
    if (query.providerId) {
      match.provider = this.toObjectIdOrThrow(query.providerId, 'providerId');
    }
    if (query.serviceId) {
      match.service = this.toObjectIdOrThrow(query.serviceId, 'serviceId');
    }
    if (query.status) {
      match.status = query.status;
    }
    if (query.source) {
      match.source = query.source;
    }
    if (query.paymentStatus) {
      match.paymentStatus = query.paymentStatus;
    }
    if (dateRange.from || dateRange.to) {
      match.startAt = {};
      if (dateRange.from) {
        (match.startAt as Record<string, unknown>).$gte = dateRange.from;
      }
      if (dateRange.to) {
        (match.startAt as Record<string, unknown>).$lt = dateRange.to;
      }
    }

    const search = query.search?.trim();
    const regex = search ? new RegExp(this.escapeRegex(search), 'i') : null;

    const pipeline: PipelineStage[] = [
      { $match: match as any },
      {
        $lookup: {
          from: 'businesses',
          localField: 'business',
          foreignField: '_id',
          as: 'businessDoc',
        },
      },
      {
        $lookup: {
          from: 'customers',
          localField: 'customer',
          foreignField: '_id',
          as: 'customerDoc',
        },
      },
      {
        $lookup: {
          from: 'members',
          localField: 'provider',
          foreignField: '_id',
          as: 'providerDoc',
        },
      },
      {
        $lookup: {
          from: 'services',
          localField: 'service',
          foreignField: '_id',
          as: 'serviceDoc',
        },
      },
      {
        $lookup: {
          from: 'payments',
          localField: '_id',
          foreignField: 'booking',
          as: 'paymentDoc',
        },
      },
      {
        $lookup: {
          from: 'conversations',
          let: { businessId: '$business', customerId: '$customer' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$business', '$$businessId'] },
                    { $eq: ['$customer', '$$customerId'] },
                  ],
                },
              },
            },
            { $sort: { lastMessageAt: -1, updatedAt: -1, _id: -1 } },
            { $limit: 1 },
          ],
          as: 'relatedConversationDoc',
        },
      },
      {
        $addFields: {
          businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
          providerDoc: { $arrayElemAt: ['$providerDoc', 0] },
          serviceDoc: { $arrayElemAt: ['$serviceDoc', 0] },
          paymentDoc: { $arrayElemAt: ['$paymentDoc', 0] },
          relatedConversationDoc: {
            $arrayElemAt: ['$relatedConversationDoc', 0],
          },
          hasPaymentRecord: {
            $ne: [{ $ifNull: ['$paymentDoc._id', null] }, null],
          },
          hasConversationContext: {
            $ne: [{ $ifNull: ['$relatedConversationDoc._id', null] }, null],
          },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: 'providerDoc.user',
          foreignField: '_id',
          as: 'providerUserDoc',
        },
      },
      {
        $addFields: {
          providerUserDoc: { $arrayElemAt: ['$providerUserDoc', 0] },
        },
      },
    ];

    if (regex) {
      pipeline.push({
        $match: {
          $or: [
            { notes: regex },
            { squareBookingId: regex },
            { 'businessDoc.name': regex },
            { 'customerDoc.name': regex },
            { 'customerDoc.mobile_number': regex },
            { 'customerDoc.email': regex },
            { 'providerDoc.providerDisplayName': regex },
            { 'providerUserDoc.name': regex },
            { 'providerUserDoc.email': regex },
            { 'serviceDoc.name': regex },
          ],
        } as any,
      });
    }

    return pipeline;
  }

  private async requireBooking(bookingId: string): Promise<BookingDocument> {
    if (!Types.ObjectId.isValid(bookingId)) {
      throw new BadRequestException('Invalid bookingId');
    }

    const booking = await this.bookingModel.findById(bookingId).exec();
    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    return booking;
  }

  private toObjectIdOrThrow(value: string, fieldName: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(value)) {
      throw new BadRequestException(`Invalid ${fieldName}`);
    }

    return new Types.ObjectId(value);
  }

  private toIsoOrNull(value?: Date | string | null): string | null {
    if (!value) {
      return null;
    }

    return new Date(value).toISOString();
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
