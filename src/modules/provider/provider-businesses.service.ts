import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Booking, BookingDocument } from '../bookings/schemas/booking.schema';
import { Member, MemberDocument } from '../users/schemas/member.schema';

@Injectable()
export class ProviderBusinessesService {
  constructor(
    @InjectModel(Member.name)
    private readonly memberModel: Model<MemberDocument>,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
  ) {}

  async listForUser(userId: string): Promise<{
    data: Array<{
      businessId: string;
      businessName: string;
      timezone: string;
      currency: string;
      memberId: string;
      memberRole: string;
      providerDisplayName: string | null;
      isBookableProvider: boolean;
      serviceCount: number;
      status: string;
      joinedAt: string | null;
      upcomingBookingsCount: number;
    }>;
  }> {
    const members = await this.memberModel
      .find({
        user: new Types.ObjectId(userId),
        status: 'active',
        isBookableProvider: true,
      })
      .populate('business', 'name timezone currency status')
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean()
      .exec();

    const upcomingCounts = await this.bookingModel.aggregate<{
      _id: Types.ObjectId;
      upcomingBookingsCount: number;
    }>([
      {
        $match: {
          provider: {
            $in: members.map((member: any) => new Types.ObjectId(String(member._id))),
          },
          status: { $in: ['pending', 'confirmed', 'in_progress'] },
          startAt: { $gte: new Date() },
        },
      },
      {
        $group: {
          _id: '$provider',
          upcomingBookingsCount: { $sum: 1 },
        },
      },
    ]).exec();

    const upcomingMap = new Map(
      upcomingCounts.map((row) => [String(row._id), Number(row.upcomingBookingsCount ?? 0)]),
    );

    return {
      data: members
        .map((member: any) => {
          const business = member.business;
          if (!business?._id) {
            return null;
          }

          return {
            businessId: String(business._id),
            businessName: business.name ?? 'Business',
            timezone: business.timezone ?? 'UTC',
            currency: business.currency ?? 'USD',
            memberId: String(member._id),
            memberRole: member.role,
            providerDisplayName: member.providerDisplayName ?? null,
            isBookableProvider: member.isBookableProvider !== false,
            serviceCount: Array.isArray(member.serviceIds)
              ? member.serviceIds.length
              : 0,
            status: member.status,
            joinedAt: member.createdAt ? new Date(member.createdAt).toISOString() : null,
            upcomingBookingsCount: upcomingMap.get(String(member._id)) ?? 0,
          };
        })
        .filter(Boolean) as Array<{
        businessId: string;
        businessName: string;
        timezone: string;
        currency: string;
        memberId: string;
        memberRole: string;
        providerDisplayName: string | null;
        isBookableProvider: boolean;
        serviceCount: number;
        status: string;
        joinedAt: string | null;
        upcomingBookingsCount: number;
      }>,
    };
  }
}
