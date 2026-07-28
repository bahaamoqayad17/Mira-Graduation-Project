import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Booking, BookingDocument } from '../bookings/schemas/booking.schema';
import { Business, BusinessDocument } from '../businesses/schemas/business.schema';
import { Service, ServiceDocument } from '../services/schemas/service.schema';
import {
  getBusinessLocalDateString,
  resolveProviderDateRange,
} from './provider-timezone.utils';
import { ProviderEarningsQueryDto, ProviderEarningsTimeseriesQueryDto } from './dto/provider-earnings-query.dto';
import { MemberDocument } from '../users/schemas/member.schema';

@Injectable()
export class ProviderEarningsService {
  constructor(
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(Service.name)
    private readonly serviceModel: Model<ServiceDocument>,
  ) {}

  async getSummary(
    businessId: Types.ObjectId,
    member: MemberDocument,
    query: ProviderEarningsQueryDto,
  ): Promise<{
    stats: {
      completedRevenue: number;
      monthlyToDateRevenue: number;
      topBookedService: string | null;
      averageBookingPayment: number;
      projectedRevenue: number;
    };
  }> {
    const business = await this.requireBusiness(businessId);
    const range = resolveProviderDateRange(business.timezone, {
      from: query.from,
      to: query.to,
      fallback: 'week',
    });

    const bookings = await this.bookingModel
      .find({
        business: businessId,
        provider: member._id,
        startAt: { $gte: range.from, $lt: range.to },
      })
      .select('status amount paymentStatus service startAt')
      .lean()
      .exec();

    const monthStartString = `${getBusinessLocalDateString(new Date(), business.timezone).slice(0, 7)}-01`;
    const monthRange = resolveProviderDateRange(business.timezone, {
      from: monthStartString,
      to: undefined,
      fallback: 'range',
    });

    const monthlyBookings = await this.bookingModel
      .find({
        business: businessId,
        provider: member._id,
        $and: [
          {
            $or: [
              { startAt: { $gte: monthRange.from } },
              { checkedOutAt: { $gte: monthRange.from } },
            ],
          },
          {
            $or: [{ status: 'completed' }, { paymentStatus: 'paid' }],
          },
        ],
      })
      .select('amount paymentStatus status startAt checkedOutAt')
      .lean()
      .exec();

    const completedRevenue = bookings
      .filter(
        (booking) =>
          booking.status === 'completed' || booking.paymentStatus === 'paid',
      )
      .reduce((sum, booking) => sum + Number(booking.amount ?? 0), 0);

    const projectedRevenue = bookings
      .filter((booking) => ['confirmed', 'in_progress'].includes(booking.status))
      .reduce((sum, booking) => sum + Number(booking.amount ?? 0), 0);

    const completedBookings = bookings.filter(
      (booking) =>
        booking.status === 'completed' || booking.paymentStatus === 'paid',
    );

    const averageBookingPayment =
      completedBookings.length > 0
        ? completedRevenue / completedBookings.length
        : 0;

    const now = new Date();
    const monthlyToDateRevenue = monthlyBookings
      .filter((booking) => {
        const effectiveRevenueDate = booking.checkedOutAt ?? booking.startAt;
        if (!effectiveRevenueDate) {
          return false;
        }

        const effectiveDate = new Date(effectiveRevenueDate);
        return (
          effectiveDate >= monthRange.from &&
          effectiveDate < now &&
          (booking.status === 'completed' || booking.paymentStatus === 'paid')
        );
      })
      .reduce((sum, booking) => sum + Number(booking.amount ?? 0), 0);

    const topServiceRows = await this.bookingModel.aggregate<{
      _id: Types.ObjectId;
      bookingCount: number;
    }>([
      {
        $match: {
          business: businessId,
          provider: member._id,
          startAt: { $gte: range.from, $lt: range.to },
          status: { $nin: ['cancelled', 'no_show'] },
        },
      },
      {
        $group: {
          _id: '$service',
          bookingCount: { $sum: 1 },
        },
      },
      { $sort: { bookingCount: -1, _id: 1 } },
      { $limit: 1 },
    ]).exec();

    let topBookedService: string | null = null;
    if (topServiceRows[0]?._id) {
      const service = await this.serviceModel
        .findById(topServiceRows[0]._id)
        .select('name')
        .lean()
        .exec();
      topBookedService = service?.name ?? null;
    }

    return {
      stats: {
        completedRevenue,
        monthlyToDateRevenue,
        topBookedService,
        averageBookingPayment,
        projectedRevenue,
      },
    };
  }

  async getTimeseries(
    businessId: Types.ObjectId,
    member: MemberDocument,
    query: ProviderEarningsTimeseriesQueryDto,
  ): Promise<{
    bucket: 'day' | 'week' | 'month';
    currency: string;
    data: Array<{
      bucket: string;
      completedRevenue: number;
      projectedRevenue: number;
      completedCount: number;
      confirmedCount: number;
    }>;
  }> {
    const business = await this.requireBusiness(businessId);
    const range = resolveProviderDateRange(business.timezone, {
      from: query.from,
      to: query.to,
      fallback: 'week',
    });

    const bookings = await this.bookingModel
      .find({
        business: businessId,
        provider: member._id,
        startAt: { $gte: range.from, $lt: range.to },
      })
      .select('status amount paymentStatus startAt')
      .lean()
      .exec();

    const buckets = new Map<
      string,
      {
        completedRevenue: number;
        projectedRevenue: number;
        completedCount: number;
        confirmedCount: number;
      }
    >();

    for (const booking of bookings) {
      const bucket = this.getBucketKey(
        new Date(booking.startAt),
        business.timezone,
        query.bucket ?? 'day',
      );
      const item = buckets.get(bucket) ?? {
        completedRevenue: 0,
        projectedRevenue: 0,
        completedCount: 0,
        confirmedCount: 0,
      };

      if (booking.status === 'completed' || booking.paymentStatus === 'paid') {
        item.completedRevenue += Number(booking.amount ?? 0);
        item.completedCount += 1;
      }
      if (['confirmed', 'in_progress'].includes(booking.status)) {
        item.projectedRevenue += Number(booking.amount ?? 0);
        item.confirmedCount += 1;
      }

      buckets.set(bucket, item);
    }

    return {
      bucket: query.bucket ?? 'day',
      currency: business.currency ?? 'USD',
      data: Array.from(buckets.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([bucket, item]) => ({
          bucket,
          ...item,
        })),
    };
  }

  private async requireBusiness(
    businessId: Types.ObjectId,
  ): Promise<BusinessDocument> {
    const business = await this.businessModel
      .findById(businessId)
      .select('timezone currency')
      .exec();

    if (!business) {
      throw new NotFoundException('Business not found');
    }

    return business;
  }

  private getBucketKey(
    date: Date,
    timezone: string,
    bucket: 'day' | 'week' | 'month',
  ): string {
    const local = getBusinessLocalDateString(date, timezone);
    if (bucket === 'day') {
      return local;
    }
    if (bucket === 'month') {
      return local.slice(0, 7);
    }
    return `${local.slice(0, 7)}-W${this.getWeekOfMonth(local)}`;
  }

  private getWeekOfMonth(localDate: string): number {
    const [, , dayPart] = localDate.split('-');
    const day = Number(dayPart);
    return Math.ceil(day / 7);
  }
}
