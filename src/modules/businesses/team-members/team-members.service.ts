import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Member, MemberDocument } from '../../users/schemas/member.schema';
import {
  StaffAvailability,
  StaffAvailabilityDocument,
} from '../../users/schemas/staff-availability.schema';
import { BusinessHoursService } from '../business-hours.service';
import {
  Booking,
  BookingDocument,
} from '../../bookings/schemas/booking.schema';
import {
  Service,
  ServiceDocument,
} from '../../services/schemas/service.schema';
import { UsersService } from '../../users/users.service';
import { UpdateUserDto } from '../../users/dto/update-user.dto';
import { CreateTeamMemberDto } from '../dto/create-team-member.dto';
import { UpdateTeamMemberDto } from '../dto/update-team-member.dto';
import { UpdateAvailabilityDto } from '../dto/update-availability.dto';
import { AuditLogsService } from '../../../shared/services/audit-logs.service';
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCES,
  AUDIT_SOURCES,
} from '../../../shared/constants/audit.constants';
import { normalizeTeamMemberRoleInput } from '../../../auth/utils/member-access.util';
import type {
  TeamMemberDetailResponseDto,
  MostServiceUsedDto,
} from '../dto/team-member-detail-response.dto';

const DEFAULT_PASSWORD = '123456789';
const EXCLUDED_BOOKING_STATUSES = ['cancelled', 'no_show'];
const TOP_SERVICES_LIMIT = 5;

function getUserIdFromMember(
  member: MemberDocument | TeamMemberDetailResponseDto,
): string {
  const u = (member as { user: unknown }).user;
  if (u instanceof Types.ObjectId) {
    return u.toString();
  }
  if (u && typeof u === 'object' && '_id' in u) {
    const nestedId = (u as { _id: unknown })._id;
    if (nestedId instanceof Types.ObjectId) {
      return nestedId.toString();
    }
    if (typeof nestedId === 'string') {
      return nestedId;
    }
  }
  if (typeof u === 'string') {
    return u;
  }
  const id = (u as { toString?: () => string })?.toString?.();
  return id ?? '';
}

@Injectable()
export class TeamMembersService {
  constructor(
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
    @InjectModel(StaffAvailability.name)
    private staffAvailabilityModel: Model<StaffAvailabilityDocument>,
    @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
    @InjectModel(Service.name) private serviceModel: Model<ServiceDocument>,
    private usersService: UsersService,
    private readonly businessHoursService: BusinessHoursService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async create(
    businessId: Types.ObjectId,
    dto: CreateTeamMemberDto,
  ): Promise<MemberDocument> {
    const existingUser = await this.usersService.findByEmail(dto.email);
    if (existingUser) {
      throw new ConflictException(
        `A user with email ${dto.email} already exists.`,
      );
    }

    const user = await this.usersService.create({
      name: dto.name,
      email: dto.email,
      mobile_number: dto.mobile_number,
      password: DEFAULT_PASSWORD,
      role: 'user',
    });

    const member = new this.memberModel({
      user: user._id,
      business: businessId,
      role: normalizeTeamMemberRoleInput(dto.role),
      permissions: dto.permissions ?? [],
      status: 'active',
      isBookableProvider: dto.isBookableProvider ?? true,
      providerDisplayName: dto.providerDisplayName,
      serviceIds: this.toObjectIds(dto.serviceIds),
      bookingPriority: dto.bookingPriority ?? 100,
    });
    const saved = await member.save();
    await this.ensureProviderAvailabilityInitialized(saved);
    this.auditLogsService.log({
      business: businessId,
      actorType: 'system',
      action: AUDIT_ACTIONS.teamMemberCreated,
      resource: AUDIT_RESOURCES.teamMember,
      resourceId: saved._id,
      after: {
        role: saved.role,
        status: saved.status,
        userId: user._id.toString(),
        email: dto.email,
      },
      source: AUDIT_SOURCES.api,
    });
    return saved;
  }

  async findAll(businessId: Types.ObjectId): Promise<MemberDocument[]> {
    return this.memberModel
      .find({ business: businessId })
      .populate('user', 'name email mobile_number')
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(
    businessId: Types.ObjectId,
    memberId: string,
  ): Promise<TeamMemberDetailResponseDto> {
    const member = await this.memberModel
      .findOne({ _id: memberId, business: businessId })
      .populate('user', 'name email mobile_number role status')
      .exec();
    if (!member) {
      throw new NotFoundException(
        `Team member with ID ${memberId} not found for this business.`,
      );
    }

    const providerId = new Types.ObjectId(memberId);

    const [stats, availability] = await Promise.all([
      this.getMemberBookingStats(businessId, providerId),
      this.staffAvailabilityModel.findOne({ provider: providerId }).exec(),
    ]);

    const memberObj = member.toObject() as unknown as Record<string, unknown>;
    return {
      ...memberObj,
      _id: (memberObj._id as Types.ObjectId).toString(),
      totalBookings: stats.totalBookings,
      totalRevenue: stats.totalRevenue,
      workingSchedule: availability?.weekly ?? null,
      mostServicesUsed: stats.mostServicesUsed,
    } as TeamMemberDetailResponseDto;
  }

  private async getMemberBookingStats(
    businessId: Types.ObjectId,
    providerId: Types.ObjectId,
  ): Promise<{
    totalBookings: number;
    totalRevenue: number;
    mostServicesUsed: MostServiceUsedDto[];
  }> {
    const match = {
      business: businessId,
      provider: providerId,
      status: { $nin: EXCLUDED_BOOKING_STATUSES },
    };

    const [countResult, revenueResult, servicesAgg] = await Promise.all([
      this.bookingModel.countDocuments(match).exec(),
      this.bookingModel
        .aggregate<{
          total: number;
        }>([
          { $match: { ...match, paymentStatus: 'paid' } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ])
        .exec(),
      this.bookingModel
        .aggregate<{
          _id: Types.ObjectId;
          count: number;
        }>([
          { $match: match },
          { $group: { _id: '$service', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: TOP_SERVICES_LIMIT },
        ])
        .exec(),
    ]);

    const totalRevenue = revenueResult[0]?.total ?? 0;
    const serviceIds = servicesAgg.map((s) => s._id).filter(Boolean);
    const services =
      serviceIds.length > 0
        ? await this.serviceModel
            .find({ _id: { $in: serviceIds } })
            .select('_id name')
            .lean()
            .exec()
        : [];
    const serviceMap = new Map(services.map((s) => [s._id.toString(), s.name]));
    const mostServicesUsed: MostServiceUsedDto[] = servicesAgg.map((s) => ({
      serviceId: s._id.toString(),
      serviceName: serviceMap.get(s._id.toString()) ?? 'Unknown',
      count: s.count,
    }));

    return {
      totalBookings: countResult,
      totalRevenue,
      mostServicesUsed,
    };
  }

  async update(
    businessId: Types.ObjectId,
    memberId: string,
    dto: UpdateTeamMemberDto,
  ): Promise<TeamMemberDetailResponseDto> {
    const member = await this.findOne(businessId, memberId);
    const userId = getUserIdFromMember(member);
    const beforeRole = member.role;
    const beforeStatus = member.status;

    const userFields = ['name', 'email', 'mobile_number'].filter(
      (k) => dto[k as keyof UpdateTeamMemberDto] !== undefined,
    );
    if (userFields.length > 0) {
      if (dto.email !== undefined) {
        const existing = await this.usersService.findByEmail(dto.email);
        if (existing && existing._id.toString() !== userId) {
          throw new ConflictException(
            `A user with email ${dto.email} already exists.`,
          );
        }
      }
      const userUpdate: UpdateUserDto = {};
      if (dto.name !== undefined) userUpdate.name = dto.name;
      if (dto.email !== undefined) userUpdate.email = dto.email;
      if (dto.mobile_number !== undefined)
        userUpdate.mobile_number = dto.mobile_number;
      await this.usersService.update(userId, userUpdate);
    }

    const memberUpdate: Record<string, unknown> = {};
    if (dto.role !== undefined) {
      memberUpdate.role = normalizeTeamMemberRoleInput(dto.role);
    }
    if (dto.permissions !== undefined)
      memberUpdate.permissions = dto.permissions;
    if (dto.status !== undefined) memberUpdate.status = dto.status;
    if (dto.isBookableProvider !== undefined) {
      memberUpdate.isBookableProvider = dto.isBookableProvider;
    }
    if (dto.providerDisplayName !== undefined) {
      memberUpdate.providerDisplayName = dto.providerDisplayName;
    }
    if (dto.serviceIds !== undefined) {
      memberUpdate.serviceIds = this.toObjectIds(dto.serviceIds);
    }
    if (dto.bookingPriority !== undefined) {
      memberUpdate.bookingPriority = dto.bookingPriority;
    }

    if (Object.keys(memberUpdate).length > 0) {
      await this.memberModel
        .findOneAndUpdate(
          { _id: memberId, business: businessId },
          memberUpdate,
          { new: true },
        )
        .exec();
    }

    const updated = await this.findOne(businessId, memberId);
    if (updated.isBookableProvider !== false) {
      await this.ensureProviderAvailabilityInitializedByIds(
        businessId,
        new Types.ObjectId(memberId),
      );
    }
    this.auditLogsService.log({
      business: businessId,
      actorType: 'system',
      action: AUDIT_ACTIONS.teamMemberUpdated,
      resource: AUDIT_RESOURCES.teamMember,
      resourceId: memberId,
      before: {
        role: beforeRole,
        status: beforeStatus,
      },
      after: {
        role: updated.role,
        status: updated.status,
      },
      source: AUDIT_SOURCES.api,
    });
    return updated;
  }

  async remove(businessId: Types.ObjectId, memberId: string): Promise<void> {
    const member = await this.findOne(businessId, memberId);
    const userId = getUserIdFromMember(member);

    await this.memberModel
      .findOneAndDelete({ _id: memberId, business: businessId })
      .exec();

    await this.staffAvailabilityModel
      .deleteOne({ provider: new Types.ObjectId(memberId) })
      .exec();
    try {
      await this.usersService.remove(userId);
    } catch {
      // User may already be deleted or used elsewhere; ignore
    }

    this.auditLogsService.log({
      business: businessId,
      actorType: 'system',
      action: AUDIT_ACTIONS.teamMemberDeleted,
      resource: AUDIT_RESOURCES.teamMember,
      resourceId: memberId,
      before: {
        role: member.role,
        status: member.status,
        userId,
      },
      source: AUDIT_SOURCES.api,
    });
  }

  async getAvailability(
    businessId: Types.ObjectId,
    memberId: string,
  ): Promise<StaffAvailabilityDocument | null> {
    await this.findOne(businessId, memberId);

    return this.staffAvailabilityModel
      .findOne({ provider: new Types.ObjectId(memberId) })
      .exec();
  }

  async updateAvailability(
    businessId: Types.ObjectId,
    memberId: string,
    dto: UpdateAvailabilityDto,
  ): Promise<StaffAvailabilityDocument> {
    await this.findOne(businessId, memberId);
    const providerId = new Types.ObjectId(memberId);

    const doc = await this.staffAvailabilityModel
      .findOneAndUpdate(
        { provider: providerId },
        { provider: providerId, weekly: dto.weekly },
        { new: true, upsert: true },
      )
      .exec();
    if (!doc) {
      throw new BadRequestException('Failed to save availability.');
    }

    this.auditLogsService.log({
      business: businessId,
      actorType: 'system',
      action: AUDIT_ACTIONS.teamMemberAvailabilityUpdated,
      resource: AUDIT_RESOURCES.teamMember,
      resourceId: memberId,
      after: {
        weeklyRulesCount: doc.weekly?.length ?? 0,
      },
      source: AUDIT_SOURCES.api,
    });

    return doc;
  }

  private toObjectIds(values?: string[]): Types.ObjectId[] {
    return (values ?? [])
      .filter((value) => Types.ObjectId.isValid(value))
      .map((value) => new Types.ObjectId(value));
  }

  private async ensureProviderAvailabilityInitialized(
    member: MemberDocument,
  ): Promise<void> {
    if (member.isBookableProvider === false) {
      return;
    }

    await this.ensureProviderAvailabilityInitializedByIds(
      member.business,
      member._id as Types.ObjectId,
    );
  }

  private async ensureProviderAvailabilityInitializedByIds(
    businessId: Types.ObjectId,
    memberId: Types.ObjectId,
  ): Promise<void> {
    const existing = await this.staffAvailabilityModel
      .findOne({ provider: memberId })
      .select('_id')
      .lean()
      .exec();

    if (existing) {
      return;
    }

    const businessHours = await this.businessHoursService.findOne(businessId);
    const weekly = (businessHours.weekly ?? []).map((day) => ({
      day: this.dayNumberToName(day.day),
      enabled: day.enabled !== false,
      startTime: day.open,
      endTime: day.close,
      breaks: (day.breaks ?? []).map((breakItem) => ({
        label: breakItem.label,
        startTime: breakItem.start,
        endTime: breakItem.end,
      })),
    }));

    await this.staffAvailabilityModel.create({
      provider: memberId,
      weekly,
    });
  }

  private dayNumberToName(day: number): string {
    return (
      [
        'sunday',
        'monday',
        'tuesday',
        'wednesday',
        'thursday',
        'friday',
        'saturday',
      ][day] ?? 'monday'
    );
  }
}
