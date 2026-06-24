import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { Booking, BookingDocument } from '../../bookings/schemas/booking.schema';
import {
  Business,
  BusinessDocument,
} from '../../businesses/schemas/business.schema';
import { Service, ServiceDocument } from '../../services/schemas/service.schema';
import { Member, MemberDocument } from '../../users/schemas/member.schema';
import {
  StaffAvailability,
  StaffAvailabilityDocument,
} from '../../users/schemas/staff-availability.schema';
import {
  StaffTimeOff,
  StaffTimeOffDocument,
} from '../../users/schemas/staff-time-off.schema';
import { User, UserDocument } from '../../users/schemas/user.schema';
import {
  buildAdminPagination,
  normalizeAdminDateRange,
  normalizeAdminSortDirection,
} from '../common/utils';
import {
  AdminProviderAvailabilityResponseDto,
  AdminProviderBookingsListResponseDto,
  AdminProviderBookingsQueryDto,
  AdminProviderDetailResponseDto,
  AdminProviderPerformanceQueryDto,
  AdminProviderPerformanceResponseDto,
  AdminProvidersListResponseDto,
  AdminProvidersQueryDto,
  AdminProviderTimeOffListResponseDto,
  AdminProviderTimeOffQueryDto,
} from './dto';

@Injectable()
export class AdminProvidersService {
  constructor(
    @InjectModel(Member.name)
    private readonly memberModel: Model<MemberDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(Service.name)
    private readonly serviceModel: Model<ServiceDocument>,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(StaffAvailability.name)
    private readonly availabilityModel: Model<StaffAvailabilityDocument>,
    @InjectModel(StaffTimeOff.name)
    private readonly timeOffModel: Model<StaffTimeOffDocument>,
  ) {}

  async findAll(
    query: AdminProvidersQueryDto,
  ): Promise<AdminProvidersListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'createdAt';

    const match: Record<string, unknown> = {};
    if (query.businessId) {
      match.business = this.toObjectIdOrThrow(query.businessId, 'businessId');
    }
    if (query.role) {
      match.role = query.role;
    }
    if (query.status) {
      match.status = query.status;
    }
    if (typeof query.isBookableProvider === 'boolean') {
      match.isBookableProvider = query.isBookableProvider;
    }
    if (query.serviceId) {
      match.serviceIds = this.toObjectIdOrThrow(query.serviceId, 'serviceId');
    }

    const search = query.search?.trim();
    const regex = search ? new RegExp(this.escapeRegex(search), 'i') : null;

    const pipeline: PipelineStage[] = [
      { $match: match as any },
      {
        $lookup: {
          from: 'users',
          localField: 'user',
          foreignField: '_id',
          as: 'userDoc',
        },
      },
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
          from: 'services',
          localField: 'serviceIds',
          foreignField: '_id',
          as: 'serviceDocs',
        },
      },
      {
        $lookup: {
          from: 'bookings',
          let: { providerUserId: '$user', businessId: '$business' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$provider', '$$providerUserId'] },
                    { $eq: ['$business', '$$businessId'] },
                  ],
                },
              },
            },
            {
              $group: {
                _id: null,
                totalBookings: { $sum: 1 },
                completedBookings: {
                  $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
                },
                lastBookingAt: { $max: '$startAt' },
              },
            },
          ],
          as: 'bookingStats',
        },
      },
      {
        $addFields: {
          userDoc: { $arrayElemAt: ['$userDoc', 0] },
          businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          bookingStats: { $arrayElemAt: ['$bookingStats', 0] },
        },
      },
      {
        $addFields: {
          totalBookings: { $ifNull: ['$bookingStats.totalBookings', 0] },
          completedBookings: {
            $ifNull: ['$bookingStats.completedBookings', 0],
          },
          lastBookingAt: '$bookingStats.lastBookingAt',
          serviceCount: { $size: { $ifNull: ['$serviceIds', []] } },
        },
      },
    ];

    if (regex) {
      pipeline.push({
        $match: {
          $or: [
            { providerDisplayName: regex },
            { 'userDoc.name': regex },
            { 'userDoc.email': regex },
            { 'userDoc.mobile_number': regex },
            { 'businessDoc.name': regex },
            { 'serviceDocs.name': regex },
          ],
        } as any,
      });
    }

    const countResult = await this.memberModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countResult[0]?.total ?? 0);

    const rows = await this.memberModel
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
        name: this.resolveProviderName(row),
        business: {
          id: row.businessDoc?._id ? String(row.businessDoc._id) : '',
          name: row.businessDoc?.name ?? 'Unknown business',
        },
        user: {
          id: row.userDoc?._id ? String(row.userDoc._id) : null,
          name: row.userDoc?.name ?? null,
          email: row.userDoc?.email ?? null,
          mobile_number: row.userDoc?.mobile_number ?? null,
          status: row.userDoc?.status ?? null,
        },
        role: row.role,
        status: row.status,
        isBookableProvider: row.isBookableProvider !== false,
        providerDisplayName: row.providerDisplayName ?? null,
        bookingPriority: Number(row.bookingPriority ?? 100),
        serviceCount: Number(row.serviceCount ?? 0),
        services: Array.isArray(row.serviceDocs)
          ? row.serviceDocs.map((service: any) => ({
              id: String(service._id),
              name: service.name ?? 'Unknown service',
            }))
          : [],
        totalBookings: Number(row.totalBookings ?? 0),
        bookings: Number(row.totalBookings ?? 0),
        completedBookings: Number(row.completedBookings ?? 0),
        lastBookingAt: this.toIsoOrNull(row.lastBookingAt),
        createdAt: this.toIsoOrNull(row.createdAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async findOne(providerId: string): Promise<AdminProviderDetailResponseDto> {
    const member = await this.requireMember(providerId);
    const [
      user,
      business,
      services,
      availability,
      quickMetrics,
      timeOffSummary,
      recentActivity,
    ] = await Promise.all([
        this.userModel.findById(member.user).lean().exec(),
        this.businessModel.findById(member.business).lean().exec(),
        member.serviceIds?.length
          ? this.serviceModel
              .find({ _id: { $in: member.serviceIds } })
              .lean()
              .exec()
          : Promise.resolve([]),
        this.availabilityModel.findOne({ provider: member.user }).lean().exec(),
        this.getQuickMetrics(member),
        this.getTimeOffSummary(member),
        this.getRecentBookingActivity(member),
      ]);

    return {
      id: String(member._id),
      business: {
        id: business?._id ? String(business._id) : String(member.business),
        name: business?.name ?? 'Unknown business',
      },
      user: {
        id: user?._id ? String(user._id) : String(member.user),
        name: user?.name ?? null,
        email: user?.email ?? null,
        mobile_number: user?.mobile_number ?? null,
        status: user?.status ?? null,
      },
      role: member.role,
      status: member.status,
      isBookableProvider: member.isBookableProvider !== false,
      providerDisplayName: member.providerDisplayName ?? null,
      bookingPriority: Number(member.bookingPriority ?? 100),
      permissions: member.permissions ?? [],
      services: services.map((service: any) => ({
        id: String(service._id),
        name: service.name,
        price: Number(service.price ?? 0),
        durationMins: Number(service.durationMins ?? 0),
        currency: service.currency ?? 'USD',
      })),
      quickMetrics,
      recentActivity,
      availabilityConfiguredAt: this.toIsoOrNull(
        (availability as any)?.updatedAt,
      ),
      approvedTimeOffCount: timeOffSummary.approvedTimeOffCount,
      upcomingTimeOffStartAt: this.toIsoOrNull(
        timeOffSummary.upcomingTimeOffStartAt,
      ),
      createdAt: this.toIsoOrNull((member as any).createdAt),
      updatedAt: this.toIsoOrNull((member as any).updatedAt),
    };
  }

  async getBookings(
    providerId: string,
    query: AdminProviderBookingsQueryDto,
  ): Promise<AdminProviderBookingsListResponseDto> {
    const member = await this.requireMember(providerId);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'startAt';
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    const match: Record<string, unknown> = {
      business: member.business,
      provider: member.user,
    };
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
        { $sort: { [sortField]: sortDirection, _id: -1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: rows.map((row: any) => ({
        id: String(row._id),
        customer: {
          id: row.customerDoc?._id ? String(row.customerDoc._id) : '',
          name: row.customerDoc?.name ?? 'Unknown customer',
          mobile_number: row.customerDoc?.mobile_number ?? '',
          email: row.customerDoc?.email ?? null,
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
        startAt: this.toIsoOrNull(row.startAt),
        endAt: this.toIsoOrNull(row.endAt),
        createdAt: this.toIsoOrNull(row.createdAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async getPerformance(
    providerId: string,
    query: AdminProviderPerformanceQueryDto,
  ): Promise<AdminProviderPerformanceResponseDto> {
    const member = await this.requireMember(providerId);
    const range = this.resolvePerformanceRange(query);
    const [availability, aggregated, topServices, repeatCustomers] =
      await Promise.all([
        this.availabilityModel.findOne({ provider: member.user }).lean().exec(),
        this.bookingModel
          .aggregate([
            {
              $match: {
                business: member.business,
                provider: member.user,
                startAt: { $gte: range.start, $lt: range.end },
              },
            },
            {
              $group: {
                _id: null,
                totalBookings: { $sum: 1 },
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
                actualRevenueGenerated: {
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
                expectedRevenueGenerated: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $eq: ['$status', 'confirmed'] },
                          { $ne: ['$paymentStatus', 'paid'] },
                        ],
                      },
                      '$amount',
                      0,
                    ],
                  },
                },
                bookedMinutes: {
                  $sum: {
                    $cond: [
                      { $in: ['$status', ['confirmed', 'completed']] },
                      '$durationMins',
                      0,
                    ],
                  },
                },
              },
            },
          ])
          .exec(),
        this.bookingModel
          .aggregate([
            {
              $match: {
                business: member.business,
                provider: member.user,
                startAt: { $gte: range.start, $lt: range.end },
              },
            },
            {
              $group: {
                _id: '$service',
                bookingCount: { $sum: 1 },
              },
            },
            { $sort: { bookingCount: -1, _id: 1 } },
            { $limit: 5 },
          ])
          .exec(),
        this.bookingModel
          .aggregate([
            {
              $match: {
                business: member.business,
                provider: member.user,
                startAt: { $gte: range.start, $lt: range.end },
              },
            },
            {
              $group: {
                _id: '$customer',
                bookingCount: { $sum: 1 },
              },
            },
            {
              $match: {
                bookingCount: { $gt: 1 },
              },
            },
            { $count: 'total' },
          ])
          .exec(),
      ]);

    const serviceIds = topServices
      .map((row: any) => row._id)
      .filter((id: unknown) => id);
    const services = serviceIds.length
      ? await this.serviceModel
          .find({ _id: { $in: serviceIds } })
          .select('_id name')
          .lean()
          .exec()
      : [];
    const serviceMap = new Map(
      services.map((service: any) => [String(service._id), service.name]),
    );

    const row = aggregated[0];
    const totalBookings = Number(row?.totalBookings ?? 0);
    const noShowBookings = Number(row?.noShowBookings ?? 0);
    const availableMinutesEstimate = this.calculateAvailableMinutesForRange(
      availability?.weekly ?? [],
      range.start,
      range.end,
    );

    return {
      providerId: String(member._id),
      periodStart: range.start.toISOString(),
      periodEnd: range.end.toISOString(),
      totalBookings,
      confirmedBookings: Number(row?.confirmedBookings ?? 0),
      completedBookings: Number(row?.completedBookings ?? 0),
      cancelledBookings: Number(row?.cancelledBookings ?? 0),
      noShowBookings,
      noShowRate: totalBookings > 0 ? noShowBookings / totalBookings : 0,
      revenueGenerated: Number(row?.actualRevenueGenerated ?? 0),
      actualRevenueGenerated: Number(row?.actualRevenueGenerated ?? 0),
      expectedRevenueGenerated: Number(row?.expectedRevenueGenerated ?? 0),
      bookedMinutes: Number(row?.bookedMinutes ?? 0),
      availableMinutesEstimate,
      utilizationEstimate:
        availableMinutesEstimate > 0
          ? Number(row?.bookedMinutes ?? 0) / availableMinutesEstimate
          : 0,
      repeatCustomers: Number(repeatCustomers[0]?.total ?? 0),
      mostBookedServices: topServices.map((item: any) => ({
        serviceId: String(item._id),
        serviceName: serviceMap.get(String(item._id)) ?? 'Unknown service',
        bookingCount: Number(item.bookingCount ?? 0),
      })),
    };
  }

  async getAvailability(
    providerId: string,
  ): Promise<AdminProviderAvailabilityResponseDto> {
    const member = await this.requireMember(providerId);
    const availability = await this.availabilityModel
      .findOne({ provider: member.user })
      .lean()
      .exec();

    const weekly = (availability?.weekly ?? []).map((day: any) => ({
      day: day.day,
      enabled: day.enabled !== false,
      startTime: day.startTime,
      endTime: day.endTime,
      breaks: (day.breaks ?? []).map((breakItem: any) => ({
        label: breakItem.label ?? null,
        startTime: breakItem.startTime ?? null,
        endTime: breakItem.endTime ?? null,
      })),
      availableMinutes: this.calculateAvailableMinutesForDay(day),
    }));

    return {
      providerId: String(member._id),
      hasAvailability: !!availability,
      weekly,
      weeklyAvailableMinutes: weekly.reduce(
        (total, day) => total + day.availableMinutes,
        0,
      ),
      updatedAt: this.toIsoOrNull((availability as any)?.updatedAt),
    };
  }

  async getTimeOff(
    providerId: string,
    query: AdminProviderTimeOffQueryDto,
  ): Promise<AdminProviderTimeOffListResponseDto> {
    const member = await this.requireMember(providerId);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    const match: Record<string, unknown> = {
      provider: member.user,
    };
    if (query.status) {
      match.status = query.status;
    }
    if (query.type) {
      match.type = query.type;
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

    const total = await this.timeOffModel.countDocuments(match).exec();
    const rows = await this.timeOffModel
      .find(match)
      .sort({ startAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate('approvedBy', 'name')
      .lean()
      .exec();

    return {
      data: rows.map((row: any) => ({
        id: String(row._id),
        type: row.type,
        status: row.status,
        startAt: this.toIsoOrNull(row.startAt),
        endAt: this.toIsoOrNull(row.endAt),
        notes: row.notes ?? null,
        approvedBy: {
          id: row.approvedBy?._id ? String(row.approvedBy._id) : null,
          name: row.approvedBy?.name ?? null,
        },
        createdAt: this.toIsoOrNull(row.createdAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  private async requireMember(providerId: string): Promise<MemberDocument> {
    if (!Types.ObjectId.isValid(providerId)) {
      throw new BadRequestException('Invalid providerId');
    }

    const member = await this.memberModel.findById(providerId).exec();
    if (!member) {
      throw new NotFoundException('Provider not found');
    }

    return member;
  }

  private async getQuickMetrics(member: MemberDocument): Promise<{
    totalBookings: number;
    completedBookings: number;
    cancelledBookings: number;
    noShowBookings: number;
    revenueGenerated: number;
    actualRevenueGenerated: number;
    expectedRevenueGenerated: number;
    repeatCustomers: number;
    lastBookingAt: string | null;
  }> {
    const [summary, repeatCustomers] = await Promise.all([
      this.bookingModel
        .aggregate([
          {
            $match: {
              business: member.business,
              provider: member.user,
            },
          },
          {
            $group: {
              _id: null,
              totalBookings: { $sum: 1 },
              completedBookings: {
                $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
              },
              cancelledBookings: {
                $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
              },
              noShowBookings: {
                $sum: { $cond: [{ $eq: ['$status', 'no_show'] }, 1, 0] },
              },
              actualRevenueGenerated: {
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
              expectedRevenueGenerated: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$status', 'confirmed'] },
                        { $ne: ['$paymentStatus', 'paid'] },
                      ],
                    },
                    '$amount',
                    0,
                  ],
                },
              },
              lastBookingAt: { $max: '$startAt' },
            },
          },
        ])
        .exec(),
      this.bookingModel
        .aggregate([
          {
            $match: {
              business: member.business,
              provider: member.user,
            },
          },
          {
            $group: {
              _id: '$customer',
              bookingCount: { $sum: 1 },
            },
          },
          {
            $match: {
              bookingCount: { $gt: 1 },
            },
          },
          { $count: 'total' },
        ])
        .exec(),
    ]);

    return {
      totalBookings: Number(summary[0]?.totalBookings ?? 0),
      completedBookings: Number(summary[0]?.completedBookings ?? 0),
      cancelledBookings: Number(summary[0]?.cancelledBookings ?? 0),
      noShowBookings: Number(summary[0]?.noShowBookings ?? 0),
      revenueGenerated: Number(summary[0]?.actualRevenueGenerated ?? 0),
      actualRevenueGenerated: Number(summary[0]?.actualRevenueGenerated ?? 0),
      expectedRevenueGenerated: Number(
        summary[0]?.expectedRevenueGenerated ?? 0,
      ),
      repeatCustomers: Number(repeatCustomers[0]?.total ?? 0),
      lastBookingAt: this.toIsoOrNull(summary[0]?.lastBookingAt),
    };
  }

  private async getRecentBookingActivity(
    member: MemberDocument,
  ): Promise<
    Array<{
      id: string;
      bookingId: string;
      type: string;
      occurredAt: string | null;
      title: string;
      subtitle: string | null;
      status: string | null;
      customerName: string | null;
      serviceName: string | null;
      amount: number | null;
      currency: string | null;
      paymentStatus: string | null;
      scheduledStartAt: string | null;
      href: string | null;
    }>
  > {
    const rows = await this.bookingModel
      .aggregate([
        {
          $match: {
            business: member.business,
            provider: member.user,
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
        { $sort: { updatedAt: -1, createdAt: -1, startAt: -1, _id: -1 } },
        { $limit: 12 },
      ])
      .exec();

    return rows.map((row: any) => {
      const customerName = row.customerDoc?.name ?? null;
      const serviceName = row.serviceDoc?.name ?? null;
      const amount = row.amount != null ? Number(row.amount) : null;
      const currency = row.currency ?? 'USD';

      return {
        id: String(row._id),
        bookingId: String(row._id),
        type: this.resolveBookingActivityType(row.status),
        occurredAt:
          this.toIsoOrNull(row.updatedAt) ??
          this.toIsoOrNull(row.createdAt) ??
          this.toIsoOrNull(row.startAt),
        title: this.resolveBookingActivityTitle(row.status),
        subtitle: [customerName, serviceName, amount != null ? `${amount} ${currency}` : null]
          .filter(Boolean)
          .join(' | ') || null,
        status: row.status ?? null,
        customerName,
        serviceName,
        amount,
        currency,
        paymentStatus: row.paymentStatus ?? null,
        scheduledStartAt: this.toIsoOrNull(row.startAt),
        href: `/admin/bookings/${String(row._id)}`,
      };
    });
  }

  private async getTimeOffSummary(member: MemberDocument): Promise<{
    approvedTimeOffCount: number;
    upcomingTimeOffStartAt: Date | null;
  }> {
    const now = new Date();
    const [approvedTimeOffCount, upcomingTimeOff] = await Promise.all([
      this.timeOffModel.countDocuments({
        provider: member.user,
        status: 'approved',
      }),
      this.timeOffModel
        .findOne({
          provider: member.user,
          status: 'approved',
          endAt: { $gte: now },
        })
        .sort({ startAt: 1, _id: 1 })
        .lean()
        .exec(),
    ]);

    return {
      approvedTimeOffCount,
      upcomingTimeOffStartAt: upcomingTimeOff?.startAt ?? null,
    };
  }

  private resolvePerformanceRange(query: AdminProviderPerformanceQueryDto): {
    start: Date;
    end: Date;
  } {
    const now = new Date();
    const normalized = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    return {
      start:
        normalized.from ?? new Date(now.getFullYear(), now.getMonth(), 1),
      end:
        normalized.to ?? new Date(now.getFullYear(), now.getMonth() + 1, 1),
    };
  }

  private calculateAvailableMinutesForRange(
    weekly: Array<Record<string, any>>,
    start: Date,
    end: Date,
  ): number {
    if (!weekly.length || start >= end) {
      return 0;
    }

    const availabilityByDay = new Map(
      weekly.map((day) => [day.day, this.calculateAvailableMinutesForDay(day)]),
    );
    const weekdayNames = [
      'sunday',
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
    ];

    const cursor = new Date(start);
    cursor.setHours(0, 0, 0, 0);
    const rangeEnd = new Date(end);
    rangeEnd.setHours(0, 0, 0, 0);

    let total = 0;
    while (cursor < rangeEnd) {
      total += availabilityByDay.get(weekdayNames[cursor.getDay()]) ?? 0;
      cursor.setDate(cursor.getDate() + 1);
    }

    return total;
  }

  private calculateAvailableMinutesForDay(day: Record<string, any>): number {
    if (!day || day.enabled === false) {
      return 0;
    }

    const baseMinutes =
      this.parseTimeToMinutes(day.endTime) - this.parseTimeToMinutes(day.startTime);
    if (baseMinutes <= 0) {
      return 0;
    }

    const breakMinutes = (day.breaks ?? []).reduce(
      (total: number, breakItem: Record<string, any>) => {
        const start = this.parseTimeToMinutes(breakItem.startTime);
        const end = this.parseTimeToMinutes(breakItem.endTime);
        return total + Math.max(0, end - start);
      },
      0,
    );

    return Math.max(0, baseMinutes - breakMinutes);
  }

  private parseTimeToMinutes(value?: string): number {
    if (!value || typeof value !== 'string') {
      return 0;
    }

    const [hoursText, minutesText] = value.split(':');
    const hours = Number(hoursText);
    const minutes = Number(minutesText);

    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
      return 0;
    }

    return hours * 60 + minutes;
  }

  private toObjectIdOrThrow(value: string, fieldName: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(value)) {
      throw new BadRequestException(`Invalid ${fieldName}`);
    }

    return new Types.ObjectId(value);
  }

  private toIsoOrNull(
    value?: Date | string | number | null,
  ): string | null {
    if (!value) {
      return null;
    }

    const date = value instanceof Date ? value : new Date(value);

    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return date.toISOString();
  }

  private resolveProviderName(row: any): string {
    const userName =
      typeof row?.userDoc?.name === 'string' ? row.userDoc.name.trim() : '';
    if (userName) {
      return userName;
    }

    const displayName =
      typeof row?.providerDisplayName === 'string'
        ? row.providerDisplayName.trim()
        : '';
    if (displayName) {
      return displayName;
    }

    return 'Provider';
  }

  private resolveBookingActivityType(status?: string | null): string {
    switch (status) {
      case 'confirmed':
        return 'booking_confirmed';
      case 'completed':
        return 'booking_completed';
      case 'cancelled':
        return 'booking_cancelled';
      case 'no_show':
        return 'booking_no_show';
      default:
        return 'booking_pending';
    }
  }

  private resolveBookingActivityTitle(status?: string | null): string {
    switch (status) {
      case 'confirmed':
        return 'Booking confirmed';
      case 'completed':
        return 'Booking completed';
      case 'cancelled':
        return 'Booking cancelled';
      case 'no_show':
        return 'Booking marked as no-show';
      default:
        return 'Booking created';
    }
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
