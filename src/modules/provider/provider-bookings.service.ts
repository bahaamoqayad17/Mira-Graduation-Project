import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { buildAdminPagination } from '../admin/common/utils';
import { Booking, BookingDocument } from '../bookings/schemas/booking.schema';
import { BookingsService } from '../bookings/bookings.service';
import { Business, BusinessDocument } from '../businesses/schemas/business.schema';
import { Waitlist, WaitlistDocument } from '../bookings/schemas/waitlist.schema';
import { MemberDocument } from '../users/schemas/member.schema';
import { ProviderBookingsQueryDto } from './dto/provider-bookings-query.dto';
import { ProviderBookingsSummaryQueryDto } from './dto/provider-bookings-summary-query.dto';
import {
  getBusinessLocalDateString,
  getCurrentWeekRange,
  getDayRangeForLocalDate,
} from './provider-timezone.utils';

@Injectable()
export class ProviderBookingsService {
  constructor(
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Waitlist.name)
    private readonly waitlistModel: Model<WaitlistDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    private readonly bookingsService: BookingsService,
  ) {}

  async getSummary(
    businessId: Types.ObjectId,
    member: MemberDocument,
    query: ProviderBookingsSummaryQueryDto,
  ): Promise<{
    stats: {
      completed: number;
      confirmedUpcoming: number;
      cancelled: number;
      waitlist: number;
    };
    revenue: {
      completed: number;
      projected: number;
    };
    days: Array<{
      date: string;
      confirmedCount: number;
      completedCount: number;
      expectedRevenue: number;
    }>;
  }> {
    const business = await this.requireBusiness(businessId);
    const { from, to } = this.resolveDateRange(query, business.timezone);

    const bookings = await this.bookingModel
      .find({
        business: businessId,
        provider: member._id,
        startAt: { $gte: from, $lt: to },
      })
      .select('status amount startAt')
      .lean()
      .exec();

    const now = new Date();
    const waitlist = await this.waitlistModel.countDocuments({
      business: businessId,
      provider: member._id,
      status: 'waiting',
    });

    const daysMap = new Map<
      string,
      { confirmedCount: number; completedCount: number; expectedRevenue: number }
    >();

    for (const booking of bookings) {
      const localDate = getBusinessLocalDateString(
        new Date(booking.startAt),
        business.timezone,
      );
      const day = daysMap.get(localDate) ?? {
        confirmedCount: 0,
        completedCount: 0,
        expectedRevenue: 0,
      };

      if (booking.status === 'confirmed' || booking.status === 'in_progress') {
        day.confirmedCount += 1;
        day.expectedRevenue += Number(booking.amount ?? 0);
      }
      if (booking.status === 'completed') {
        day.completedCount += 1;
      }

      daysMap.set(localDate, day);
    }

    return {
      stats: {
        completed: bookings.filter((booking) => booking.status === 'completed')
          .length,
        confirmedUpcoming: bookings.filter(
          (booking) =>
            ['confirmed', 'in_progress'].includes(booking.status) &&
            new Date(booking.startAt) >= now,
        ).length,
        cancelled: bookings.filter((booking) => booking.status === 'cancelled')
          .length,
        waitlist,
      },
      revenue: {
        completed: bookings
          .filter((booking) => booking.status === 'completed')
          .reduce((sum, booking) => sum + Number(booking.amount ?? 0), 0),
        projected: bookings
          .filter((booking) =>
            ['confirmed', 'in_progress'].includes(booking.status),
          )
          .reduce((sum, booking) => sum + Number(booking.amount ?? 0), 0),
      },
      days: Array.from(daysMap.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([date, day]) => ({
          date,
          confirmedCount: day.confirmedCount,
          completedCount: day.completedCount,
          expectedRevenue: day.expectedRevenue,
        })),
    };
  }

  async getBookings(
    businessId: Types.ObjectId,
    member: MemberDocument,
    query: ProviderBookingsQueryDto,
  ): Promise<{
    data: Array<{
      id: string;
      customer: {
        id: string;
        name: string;
        mobile_number: string | null;
        email: string | null;
      };
      service: {
        id: string;
        name: string;
        durationMins: number;
      };
      status: string;
      paymentStatus: string;
      amount: number;
      currency: string;
      source: string;
      startAt: string;
      endAt: string;
      checkedInAt: string | null;
      checkedOutAt: string | null;
      notes: string | null;
    }>;
    pagination: ReturnType<typeof buildAdminPagination>;
  }> {
    const business = await this.requireBusiness(businessId);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();
    const regex = search ? new RegExp(this.escapeRegex(search), 'i') : null;
    const range = this.resolveDateRange(query, business.timezone);

    const pipeline: PipelineStage[] = [
      {
        $match: {
          business: businessId,
          provider: member._id,
          ...(query.status ? { status: query.status } : {}),
          ...(range.from || range.to
            ? {
                startAt: {
                  ...(range.from ? { $gte: range.from } : {}),
                  ...(range.to ? { $lt: range.to } : {}),
                },
              }
            : {}),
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
          from: 'services',
          localField: 'service',
          foreignField: '_id',
          as: 'serviceDoc',
        },
      },
      {
        $addFields: {
          customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
          serviceDoc: { $arrayElemAt: ['$serviceDoc', 0] },
        },
      },
    ];

    if (regex) {
      pipeline.push({
        $match: {
          $or: [
            { notes: regex },
            { 'customerDoc.name': regex },
            { 'customerDoc.mobile_number': regex },
            { 'customerDoc.email': regex },
            { 'serviceDoc.name': regex },
          ],
        } as any,
      });
    }

    const countResult = await this.bookingModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countResult[0]?.total ?? 0);

    const rows = await this.bookingModel
      .aggregate([
        ...pipeline,
        { $sort: { startAt: 1, _id: 1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: rows.map((row: any) => ({
        id: String(row._id),
        customer: {
          id: row.customerDoc?._id ? String(row.customerDoc._id) : '',
          name: row.customerDoc?.name ?? 'Customer',
          mobile_number: row.customerDoc?.mobile_number ?? null,
          email: row.customerDoc?.email ?? null,
        },
        service: {
          id: row.serviceDoc?._id ? String(row.serviceDoc._id) : '',
          name: row.serviceDoc?.name ?? 'Service',
          durationMins: Number(
            row.serviceDoc?.durationMins ?? row.durationMins ?? 0,
          ),
        },
        status: row.status,
        paymentStatus: row.paymentStatus ?? 'unpaid',
        amount: Number(row.amount ?? 0),
        currency: row.currency ?? 'USD',
        source: row.source ?? 'dashboard',
        startAt: new Date(row.startAt).toISOString(),
        endAt: new Date(row.endAt).toISOString(),
        checkedInAt: row.checkedInAt ? new Date(row.checkedInAt).toISOString() : null,
        checkedOutAt: row.checkedOutAt
          ? new Date(row.checkedOutAt).toISOString()
          : null,
        notes: row.notes ?? null,
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async checkIn(
    businessId: Types.ObjectId,
    member: MemberDocument,
    bookingId: string,
  ) {
    await this.requireOwnedBooking(businessId, member, bookingId);
    return this.bookingsService.checkIn(bookingId, businessId);
  }

  async checkOut(
    businessId: Types.ObjectId,
    member: MemberDocument,
    bookingId: string,
  ) {
    await this.requireOwnedBooking(businessId, member, bookingId);
    return this.bookingsService.checkOut(bookingId, businessId);
  }

  private async requireOwnedBooking(
    businessId: Types.ObjectId,
    member: MemberDocument,
    bookingId: string,
  ): Promise<void> {
    if (!Types.ObjectId.isValid(bookingId)) {
      throw new BadRequestException('Invalid bookingId');
    }

    const booking = await this.bookingModel
      .findOne({
        _id: new Types.ObjectId(bookingId),
        business: businessId,
        provider: member._id,
      })
      .select('_id')
      .lean()
      .exec();

    if (!booking) {
      throw new NotFoundException(
        'Booking not found for this provider in the selected business',
      );
    }
  }

  private async requireBusiness(
    businessId: Types.ObjectId,
  ): Promise<BusinessDocument> {
    const business = await this.businessModel
      .findById(businessId)
      .select('timezone')
      .exec();

    if (!business) {
      throw new NotFoundException('Business not found');
    }

    return business;
  }

  private resolveDateRange(
    query: { from?: string; to?: string; view?: 'day' | 'week' | 'range' },
    timezone: string,
  ): { from: Date; to: Date } {
    if (query.from || query.to) {
      const fromDate = query.from
        ? getDayRangeForLocalDate(query.from, timezone).start
        : new Date('1970-01-01T00:00:00.000Z');
      const toDate = query.to
        ? getDayRangeForLocalDate(query.to, timezone).end
        : new Date('9999-12-31T23:59:59.999Z');
      return { from: fromDate, to: toDate };
    }

    if (query.view === 'day') {
      const today = getBusinessLocalDateString(new Date(), timezone);
      const range = getDayRangeForLocalDate(today, timezone);
      return { from: range.start, to: range.end };
    }

    const range = getCurrentWeekRange(new Date(), timezone);
    return { from: range.start, to: range.end };
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
