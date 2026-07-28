import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Booking, BookingDocument } from './schemas/booking.schema';
import { Service, ServiceDocument } from '../services/schemas/service.schema';
import {
  Business,
  BusinessDocument,
} from '../businesses/schemas/business.schema';
import {
  BusinessBillingUsageEvent,
  BusinessBillingUsageEventDocument,
} from '../businesses/schemas/billing-usage-event.schema';
import {
  BusinessSubscription,
  BusinessSubscriptionDocument,
} from '../businesses/schemas/subscription.schema';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { AvailabilityService } from './availability.service';
import { CustomerBookingInsightsService } from '../customers/customer-booking-insights.service';
import { Member, MemberDocument } from '../users/schemas/member.schema';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
    @InjectModel(Service.name) private serviceModel: Model<ServiceDocument>,
    @InjectModel(Business.name) private businessModel: Model<BusinessDocument>,
    @InjectModel(BusinessBillingUsageEvent.name)
    private billingUsageEventModel: Model<BusinessBillingUsageEventDocument>,
    @InjectModel(BusinessSubscription.name)
    private subscriptionModel: Model<BusinessSubscriptionDocument>,
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
    private readonly availabilityService: AvailabilityService,
    private readonly customerBookingInsightsService: CustomerBookingInsightsService,
  ) {}

  /**
   * Create booking(s) - supports both single and multiple services
   * Returns single booking or array of bookings
   */
  async create(
    createBookingDto: CreateBookingDto,
    businessId: Types.ObjectId,
  ): Promise<BookingDocument | BookingDocument[]> {
    if (createBookingDto.segments?.length) {
      return this.createSegmentedBookings(createBookingDto, businessId);
    }

    // Determine if single or multiple services
    const serviceIds =
      createBookingDto.services ||
      (createBookingDto.service ? [createBookingDto.service] : []);
    const business = await this.businessModel
      .findById(businessId)
      .lean()
      .exec();
    const businessTimezone = business?.timezone || 'UTC';

    if (serviceIds.length === 0) {
      throw new BadRequestException(
        'Either "service" or "services" array is required',
      );
    }

    if (serviceIds.length > 2) {
      throw new BadRequestException('Maximum 2 services allowed');
    }

    // Fetch all services
    const services = await Promise.all(
      serviceIds.map((id) =>
        this.serviceModel
          .findOne({
            _id: id,
            business: businessId,
            isActive: true,
          })
          .exec(),
      ),
    );

    // Validate all services exist
    const validServices: ServiceDocument[] = [];
    for (let i = 0; i < services.length; i++) {
      const service = services[i];
      if (!service) {
        throw new BadRequestException(
          `Service with ID ${serviceIds[i]} not found or inactive`,
        );
      }
      validServices.push(service);
    }

    // Calculate total duration
    const totalDuration = validServices.reduce(
      (sum, service) => sum + service.durationMins,
      0,
    );

    // Calculate end time for the entire booking period
    const totalEndAt = new Date(createBookingDto.startAt);
    totalEndAt.setMinutes(totalEndAt.getMinutes() + totalDuration);

    // Handle provider assignment
    let providerId: string = createBookingDto.provider;
    if (providerId === 'any' || !providerId) {
      const assignedProvider = await this.autoAssignProvider(
        businessId,
        createBookingDto.startAt,
        serviceIds.length === 1 ? serviceIds[0] : serviceIds, // Pass single or array
        businessTimezone,
      );

      if (!assignedProvider) {
        throw new BadRequestException(
          'No available provider found for the selected time slot',
        );
      }

      providerId = assignedProvider;
    }

    // Validate all slots are available before creating any bookings
    let currentStart = new Date(createBookingDto.startAt);
    for (let i = 0; i < validServices.length; i++) {
      const service = validServices[i];
      const serviceEnd = new Date(currentStart);
      serviceEnd.setMinutes(serviceEnd.getMinutes() + service.durationMins);

      // Validate this service's slot
      await this.validateSlotAvailability(
        businessId,
        currentStart,
        serviceEnd,
        providerId,
        service._id.toString(),
        businessTimezone,
      );

      // Move to next service start time
      currentStart = new Date(serviceEnd);
    }

    // Create bookings consecutively
    const bookings: BookingDocument[] = [];
    let bookingStart = new Date(createBookingDto.startAt);

    for (let i = 0; i < validServices.length; i++) {
      const service = validServices[i];
      const bookingEnd = new Date(bookingStart);
      bookingEnd.setMinutes(bookingEnd.getMinutes() + service.durationMins);

      await this.ensureNoConflictingBooking(
        businessId,
        providerId,
        bookingStart,
        bookingEnd,
      );

      const booking = new this.bookingModel({
        customer: new Types.ObjectId(createBookingDto.customer),
        service: new Types.ObjectId(service._id),
        provider: new Types.ObjectId(providerId),
        startAt: bookingStart,
        endAt: bookingEnd,
        durationMins: service.durationMins, // Auto-calculated from service
        amount: service.price, // Auto-calculated from service
        currency: service.currency || createBookingDto.currency || 'USD',
        status: createBookingDto.status || 'pending',
        source: createBookingDto.source || 'dashboard',
        notes: createBookingDto.notes,
        business: businessId,
      });

      const savedBooking = await booking.save();
      bookings.push(savedBooking);

      // Next booking starts right after this one ends
      bookingStart = new Date(bookingEnd);
    }

    // Return single booking or array
    await this.recordBillableUsageEvents(
      bookings,
      businessId,
      validServices,
      createBookingDto.customer,
    );
    await this.customerBookingInsightsService.refreshCustomerInsightsSafe(
      createBookingDto.customer,
      businessId,
    );
    return bookings.length === 1 ? bookings[0] : bookings;
  }

  private async createSegmentedBookings(
    createBookingDto: CreateBookingDto,
    businessId: Types.ObjectId,
  ): Promise<BookingDocument[]> {
    const business = await this.businessModel
      .findById(businessId)
      .lean()
      .exec();
    const businessTimezone = business?.timezone || 'UTC';
    const segments = createBookingDto.segments ?? [];
    if (segments.length === 0) {
      throw new BadRequestException('At least one segment is required');
    }

    const serviceIds = segments.map((segment) => segment.service);
    const services = await Promise.all(
      serviceIds.map((id) =>
        this.serviceModel
          .findOne({ _id: id, business: businessId, isActive: true })
          .exec(),
      ),
    );
    const validServices: ServiceDocument[] = [];
    for (let index = 0; index < services.length; index++) {
      const service = services[index];
      if (!service) {
        throw new BadRequestException(
          `Service with ID ${serviceIds[index]} not found or inactive`,
        );
      }
      validServices.push(service);
    }

    for (let index = 0; index < segments.length; index++) {
      const segment = segments[index];
      const service = validServices[index];
      const startAt = new Date(segment.startAt);
      const endAt = segment.endAt
        ? new Date(segment.endAt)
        : new Date(startAt.getTime() + service.durationMins * 60000);

      await this.validateSlotAvailability(
        businessId,
        startAt,
        endAt,
        segment.provider,
        service._id.toString(),
        businessTimezone,
      );
    }

    const bookings: BookingDocument[] = [];
    for (let index = 0; index < segments.length; index++) {
      const segment = segments[index];
      const service = validServices[index];
      const startAt = new Date(segment.startAt);
      const endAt = segment.endAt
        ? new Date(segment.endAt)
        : new Date(startAt.getTime() + service.durationMins * 60000);

      await this.ensureNoConflictingBooking(
        businessId,
        segment.provider,
        startAt,
        endAt,
      );

      const booking = new this.bookingModel({
        customer: new Types.ObjectId(createBookingDto.customer),
        service: new Types.ObjectId(service._id),
        provider: new Types.ObjectId(segment.provider),
        startAt,
        endAt,
        durationMins: service.durationMins,
        amount: service.price,
        currency: service.currency || createBookingDto.currency || 'USD',
        status: createBookingDto.status || 'pending',
        source: createBookingDto.source || 'dashboard',
        notes: createBookingDto.notes,
        business: businessId,
      });

      bookings.push(await booking.save());
    }

    await this.customerBookingInsightsService.refreshCustomerInsightsSafe(
      createBookingDto.customer,
      businessId,
    );
    await this.recordBillableUsageEvents(
      bookings,
      businessId,
      validServices,
      createBookingDto.customer,
    );
    return bookings;
  }

  private async recordBillableUsageEvents(
    bookings: BookingDocument[],
    businessId: Types.ObjectId,
    services: ServiceDocument[],
    customerId: Types.ObjectId | string,
  ): Promise<void> {
    if (bookings.length === 0) {
      return;
    }

    const occurredAt = this.resolveBookingCreatedAt(bookings[0]);
    const subscription = await this.resolveBillingSubscription(
      businessId,
      occurredAt,
    );
    const providerIds = Array.from(
      new Set(
        bookings
          .map((booking) => booking.provider)
          .filter(Boolean)
          .map((provider) => String(provider)),
      ),
    );

    const members = providerIds.length
      ? await this.memberModel
          .find({
            business: businessId,
            _id: { $in: providerIds.map((id) => new Types.ObjectId(id)) },
          })
          .select('user providerDisplayName')
          .populate('user', 'name')
          .lean()
          .exec()
      : [];

    const memberMap = new Map(
      (members as any[]).map((member) => {
        const userName =
          member.user &&
          typeof member.user === 'object' &&
          'name' in member.user &&
          typeof member.user.name === 'string'
            ? member.user.name
            : null;

        return [
          String(member._id),
          member.providerDisplayName ?? userName ?? null,
        ];
      }),
    );
    const serviceMap = new Map(
      services.map((service) => [String(service._id), service.name ?? null]),
    );

    await this.billingUsageEventModel.bulkWrite(
      bookings.map((booking) => {
        const providerId = booking.provider ? String(booking.provider) : null;
        const providerNameSnapshot = providerId
          ? (memberMap.get(providerId) ?? null)
          : null;
        const serviceId = String(booking.service);
        const bookingOccurredAt = this.resolveBookingCreatedAt(booking);

        return {
          updateOne: {
            filter: { booking: booking._id },
            update: {
              $setOnInsert: {
                business: businessId,
                subscription: subscription?._id ?? null,
                booking: booking._id,
                customer: new Types.ObjectId(customerId),
                provider: booking.provider ?? null,
                providerNameSnapshot,
                service: booking.service,
                serviceNameSnapshot: serviceMap.get(serviceId) ?? null,
                amount: booking.amount,
                currency: booking.currency ?? 'USD',
                source: booking.source ?? 'dashboard',
                usageType: 'booking_created',
                billable: true,
                occurredAt: bookingOccurredAt,
                bookingStartAt: booking.startAt,
                bookingEndAt: booking.endAt,
                subscriptionPeriodStart:
                  subscription?.currentPeriodStart ?? null,
                subscriptionPeriodEnd: subscription?.currentPeriodEnd ?? null,
              },
            },
            upsert: true,
          },
        };
      }),
      { ordered: false },
    );
  }

  private resolveBookingCreatedAt(booking: BookingDocument): Date {
    const createdAt =
      (booking as unknown as { createdAt?: Date }).createdAt instanceof Date
        ? (booking as unknown as { createdAt: Date }).createdAt
        : new Date();
    return createdAt;
  }

  private async resolveBillingSubscription(
    businessId: Types.ObjectId,
    occurredAt: Date,
  ): Promise<BusinessSubscriptionDocument | null> {
    const activeStatuses = ['active', 'trialing', 'paid', 'unpaid', 'past_due'];

    const exactMatch = await this.subscriptionModel
      .findOne({
        business: businessId,
        status: { $in: activeStatuses },
        currentPeriodStart: { $lte: occurredAt },
        currentPeriodEnd: { $gt: occurredAt },
      })
      .sort({ currentPeriodStart: -1, createdAt: -1 })
      .exec();

    if (exactMatch) {
      return exactMatch;
    }

    return this.subscriptionModel
      .findOne({
        business: businessId,
        status: { $in: activeStatuses },
      })
      .sort({ createdAt: -1 })
      .exec();
  }

  /**
   * Auto-assign an available provider for a time slot
   */
  private async autoAssignProvider(
    businessId: Types.ObjectId,
    startAt: Date,
    serviceIdOrIds: string | string[],
    businessTimezone: string,
  ): Promise<string | null> {
    const dateStr = this.formatDateInTimezone(startAt, businessTimezone);
    const startTime = this.dateToTimeString(startAt, businessTimezone);

    // Normalize to array for provider check
    const serviceIdArray = Array.isArray(serviceIdOrIds)
      ? serviceIdOrIds
      : [serviceIdOrIds];

    // Get all available providers for this date and first service
    const providers = await this.availabilityService.getAvailableProviders(
      businessId,
      dateStr,
      serviceIdArray[0],
    );

    if (providers.providers.length === 0) {
      return null;
    }

    // Find a provider who has the slot available for all services
    for (const provider of providers.providers) {
      const availability = await this.availabilityService.getAvailableSlots(
        businessId,
        dateStr,
        serviceIdOrIds, // Can be single or array
        provider._id,
      );

      const hasSlot = availability.slots.some(
        (slot) => slot.startTime === startTime && slot.available,
      );

      if (hasSlot) {
        return provider._id;
      }
    }

    return null;
  }

  /**
   * Validate that the slot is still available
   */
  async validateSlotAvailability(
    businessId: Types.ObjectId,
    startAt: Date,
    endAt: Date,
    providerId: string,
    serviceId: string,
    businessTimezone: string,
  ): Promise<void> {
    // Get the date string
    const dateStr = this.formatDateInTimezone(startAt, businessTimezone);

    // Get available slots for this date, service, and provider
    const availability = await this.availabilityService.getAvailableSlots(
      businessId,
      dateStr,
      serviceId, // Can be single service ID
      providerId,
    );

    // Check if the requested slot is in the available slots
    const startTime = this.dateToTimeString(startAt, businessTimezone);
    const endTime = this.dateToTimeString(endAt, businessTimezone);

    const isAvailable = availability.slots.some(
      (slot) => slot.startTime === startTime && slot.endTime === endTime,
    );

    if (!isAvailable) {
      throw new BadRequestException(
        'That time is already booked or no longer available. Please choose another opening.',
      );
    }
  }

  private async ensureNoConflictingBooking(
    businessId: Types.ObjectId,
    providerId: string,
    startAt: Date,
    endAt: Date,
  ): Promise<void> {
    const conflict = await this.bookingModel
      .findOne({
        business: businessId,
        provider: new Types.ObjectId(providerId),
        status: { $nin: ['cancelled', 'no_show'] },
        startAt: { $lt: endAt },
        endAt: { $gt: startAt },
      })
      .select('_id startAt endAt')
      .lean()
      .exec();

    if (conflict) {
      throw new BadRequestException(
        'That time is already booked. Please choose another available opening.',
      );
    }
  }

  private dateToTimeString(date: Date, timeZone: string): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);

    const hour = parts.find((part) => part.type === 'hour')?.value ?? '00';
    const minute = parts.find((part) => part.type === 'minute')?.value ?? '00';
    return `${hour}:${minute}`;
  }

  private formatDateInTimezone(date: Date, timeZone: string): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);

    const year = parts.find((part) => part.type === 'year')?.value ?? '1970';
    const month = parts.find((part) => part.type === 'month')?.value ?? '01';
    const day = parts.find((part) => part.type === 'day')?.value ?? '01';
    return `${year}-${month}-${day}`;
  }

  async findAll(businessId: Types.ObjectId): Promise<BookingDocument[]> {
    if (!businessId) {
      throw new BadRequestException('Business ID is required');
    }

    return this.populateBookingQuery(
      this.bookingModel.find({
        business: businessId,
        customer: { $type: 'objectId' },
      }),
    )
      .sort({ startAt: -1 })
      .exec();
  }

  async findOne(
    id: string,
    businessId: Types.ObjectId,
  ): Promise<BookingDocument> {
    const booking = await this.populateBookingQuery(
      this.bookingModel.findOne({ _id: id, business: businessId }),
    ).exec();
    if (!booking) {
      throw new NotFoundException(
        `Booking with ID ${id} and business ID ${businessId.toString()} not found`,
      );
    }
    return booking;
  }

  async update(
    id: string,
    updateBookingDto: UpdateBookingDto,
    businessId: Types.ObjectId,
  ): Promise<BookingDocument> {
    const booking = await this.populateBookingQuery(
      this.bookingModel.findOneAndUpdate(
        { _id: id, business: businessId },
        updateBookingDto,
        {
          new: true,
        },
      ),
    ).exec();
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }
    await this.customerBookingInsightsService.refreshCustomerInsightsSafe(
      booking.customer,
      businessId,
    );
    return booking;
  }

  async checkIn(
    id: string,
    businessId: Types.ObjectId,
  ): Promise<BookingDocument> {
    const booking = await this.requireBookingDocument(id, businessId);

    if (['cancelled', 'no_show', 'completed'].includes(booking.status)) {
      throw new BadRequestException(
        `Booking cannot be checked in when status is "${booking.status}"`,
      );
    }

    if (!booking.checkedInAt) {
      booking.checkedInAt = new Date();
    }
    booking.status = 'in_progress';
    await booking.save();

    return this.findOne(id, businessId);
  }

  async checkOut(
    id: string,
    businessId: Types.ObjectId,
  ): Promise<BookingDocument> {
    const booking = await this.requireBookingDocument(id, businessId);

    if (['cancelled', 'no_show'].includes(booking.status)) {
      throw new BadRequestException(
        `Booking cannot be checked out when status is "${booking.status}"`,
      );
    }

    if (!booking.checkedInAt) {
      throw new BadRequestException(
        'Booking must be checked in before it can be checked out',
      );
    }

    if (!booking.checkedOutAt) {
      booking.checkedOutAt = new Date();
    }
    booking.status = 'completed';
    await booking.save();

    await this.customerBookingInsightsService.refreshCustomerInsightsSafe(
      booking.customer,
      businessId,
    );

    return this.findOne(id, businessId);
  }

  async markOverdueBookingsAsNoShow(
    now: Date = new Date(),
  ): Promise<{ matchedCount: number; modifiedCount: number }> {
    const result = await this.bookingModel
      .updateMany(
        {
          endAt: { $lt: now },
          status: { $in: ['pending', 'confirmed', 'in_progress'] },
          $or: [{ checkedOutAt: { $exists: false } }, { checkedOutAt: null }],
        },
        {
          $set: {
            status: 'no_show',
          },
        },
      )
      .exec();

    const matchedCount = Number(result.matchedCount ?? 0);
    const modifiedCount = Number(result.modifiedCount ?? 0);

    if (modifiedCount > 0) {
      this.logger.log(`Marked ${modifiedCount} overdue booking(s) as no_show`);
    }

    return {
      matchedCount,
      modifiedCount,
    };
  }

  async remove(id: string, businessId: Types.ObjectId): Promise<void> {
    const result = await this.bookingModel
      .findOneAndDelete({
        _id: id,
        business: businessId,
      })
      .exec();
    if (!result) {
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }
    await this.customerBookingInsightsService.refreshCustomerInsightsSafe(
      result.customer,
      businessId,
    );
  }

  async getCustomerBookings(
    customerId: string,
    businessId: string,
  ): Promise<BookingDocument[]> {
    return this.populateBookingQuery(
      this.bookingModel.find({
        customer: new Types.ObjectId(customerId),
        business: new Types.ObjectId(businessId),
      }),
    )
      .sort({ startAt: -1 })
      .exec();
  }

  private populateBookingQuery(query: any) {
    return query
      .populate('business', 'name')
      .populate('customer', 'name mobile_number email')
      .populate({
        path: 'provider',
        select: 'providerDisplayName user',
        populate: {
          path: 'user',
          select: 'name email',
        },
      })
      .populate('service', 'name price durationMins');
  }

  private async requireBookingDocument(
    id: string,
    businessId: Types.ObjectId,
  ): Promise<BookingDocument> {
    const booking = await this.bookingModel
      .findOne({ _id: id, business: businessId })
      .exec();
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }
    return booking;
  }
}
