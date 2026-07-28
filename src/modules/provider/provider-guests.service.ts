import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { buildAdminPagination } from '../admin/common/utils';
import { Booking, BookingDocument } from '../bookings/schemas/booking.schema';
import { Customer, CustomerDocument } from '../customers/schemas/customer.schema';
import { MemberDocument } from '../users/schemas/member.schema';
import { ProviderGuestsQueryDto } from './dto/provider-guests-query.dto';

@Injectable()
export class ProviderGuestsService {
  constructor(
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
  ) {}

  async getSummary(
    businessId: Types.ObjectId,
    member: MemberDocument,
  ): Promise<{
    stats: {
      guestCount: number;
      repeatGuests: number;
      highestGuestValue: number;
      averageGuestValue: number;
    };
    topGuest: {
      customerId: string;
      name: string;
      lifetimeSpend: number;
      bookingCount: number;
    } | null;
  }> {
    const rows = await this.bookingModel.aggregate<{
      _id: Types.ObjectId;
      bookingCount: number;
      completedSpend: number;
      lastVisit: Date | null;
      completedCount: number;
    }>([
      {
        $match: {
          business: businessId,
          provider: member._id,
          status: { $nin: ['cancelled', 'no_show'] },
        },
      },
      {
        $group: {
          _id: '$customer',
          bookingCount: { $sum: 1 },
          completedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          completedSpend: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $eq: ['$status', 'completed'] },
                    { $eq: ['$paymentStatus', 'paid'] },
                  ],
                },
                '$amount',
                0,
              ],
            },
          },
          lastVisit: { $max: '$startAt' },
        },
      },
      {
        $sort: { completedSpend: -1, bookingCount: -1, _id: 1 },
      },
    ]).exec();

    const guestCount = rows.length;
    const repeatGuests = rows.filter((row) => row.bookingCount >= 2).length;
    const totalSpend = rows.reduce(
      (sum, row) => sum + Number(row.completedSpend ?? 0),
      0,
    );
    const highestGuestValue = rows[0] ? Number(rows[0].completedSpend ?? 0) : 0;
    const averageGuestValue = guestCount > 0 ? totalSpend / guestCount : 0;

    let topGuest: {
      customerId: string;
      name: string;
      lifetimeSpend: number;
      bookingCount: number;
    } | null = null;

    if (rows[0]?._id) {
      const customer = await this.customerModel
        .findById(rows[0]._id)
        .select('name')
        .lean()
        .exec();

      topGuest = {
        customerId: String(rows[0]._id),
        name: customer?.name ?? 'Customer',
        lifetimeSpend: Number(rows[0].completedSpend ?? 0),
        bookingCount: Number(rows[0].bookingCount ?? 0),
      };
    }

    return {
      stats: {
        guestCount,
        repeatGuests,
        highestGuestValue,
        averageGuestValue,
      },
      topGuest,
    };
  }

  async getGuests(
    businessId: Types.ObjectId,
    member: MemberDocument,
    query: ProviderGuestsQueryDto,
  ): Promise<{
    data: Array<{
      customerId: string;
      name: string;
      mobile_number: string | null;
      email: string | null;
      totalBookingsWithProvider: number;
      completedSpendWithProvider: number;
      lastVisit: string | null;
      repeatGuest: boolean;
      likelyToReturn: boolean;
    }>;
    pagination: ReturnType<typeof buildAdminPagination>;
  }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = query.sortDirection === 'asc' ? 1 : -1;
    const search = query.search?.trim();
    const regex = search ? new RegExp(this.escapeRegex(search), 'i') : null;

    const pipeline: PipelineStage[] = [
      {
        $match: {
          business: businessId,
          provider: member._id,
          status: { $nin: ['cancelled', 'no_show'] },
        },
      },
      {
        $group: {
          _id: '$customer',
          bookingCount: { $sum: 1 },
          completedSpend: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $eq: ['$status', 'completed'] },
                    { $eq: ['$paymentStatus', 'paid'] },
                  ],
                },
                '$amount',
                0,
              ],
            },
          },
          lastVisit: { $max: '$startAt' },
        },
      },
      {
        $lookup: {
          from: 'customers',
          localField: '_id',
          foreignField: '_id',
          as: 'customerDoc',
        },
      },
      {
        $addFields: {
          customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
        },
      },
    ];

    if (regex) {
      pipeline.push({
        $match: {
          $or: [
            { 'customerDoc.name': regex },
            { 'customerDoc.mobile_number': regex },
            { 'customerDoc.email': regex },
          ],
        } as any,
      });
    }

    const countResult = await this.bookingModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countResult[0]?.total ?? 0);

    const sortFieldMap: Record<
      NonNullable<ProviderGuestsQueryDto['sortBy']>,
      string
    > = {
      lastVisit: 'lastVisit',
      lifetimeSpend: 'completedSpend',
      bookingCount: 'bookingCount',
      name: 'customerDoc.name',
    };

    const sortField = sortFieldMap[query.sortBy ?? 'lastVisit'];

    const rows = await this.bookingModel
      .aggregate([
        ...pipeline,
        { $sort: { [sortField]: sortDirection, _id: 1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    const returnThreshold = new Date();
    returnThreshold.setDate(returnThreshold.getDate() - 120);

    return {
      data: rows.map((row: any) => {
        const bookingCount = Number(row.bookingCount ?? 0);
        const lastVisit = row.lastVisit ? new Date(row.lastVisit) : null;
        return {
          customerId: String(row._id),
          name: row.customerDoc?.name ?? 'Customer',
          mobile_number: row.customerDoc?.mobile_number ?? null,
          email: row.customerDoc?.email ?? null,
          totalBookingsWithProvider: bookingCount,
          completedSpendWithProvider: Number(row.completedSpend ?? 0),
          lastVisit: lastVisit ? lastVisit.toISOString() : null,
          repeatGuest: bookingCount >= 2,
          likelyToReturn:
            bookingCount >= 2 &&
            !!lastVisit &&
            lastVisit.getTime() >= returnThreshold.getTime(),
        };
      }),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

