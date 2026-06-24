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
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { AvailabilityService } from './availability.service';
import { CustomerBookingInsightsService } from '../customers/customer-booking-insights.service';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
    @InjectModel(Service.name) private serviceModel: Model<ServiceDocument>,
    @InjectModel(Business.name) private businessModel: Model<BusinessDocument>,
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
    return bookings;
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
        'The selected slot is no longer available. Please select another time.',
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

    return this.bookingModel
      .find({
        business: businessId,
        customer: { $type: 'objectId' },
      })
      .populate('business', 'name')
      .populate('customer', 'name mobile_number email')
      .populate('provider', 'name email')
      .populate('service', 'name price durationMins')
      .sort({ startAt: -1 })
      .exec();
  }

  async findOne(
    id: string,
    businessId: Types.ObjectId,
  ): Promise<BookingDocument> {
    const booking = await this.bookingModel
      .findOne({ _id: id, business: businessId })
      .populate('business', 'name')
      .populate('customer', 'name mobile_number email')
      .populate('provider', 'name email')
      .populate('service', 'name price durationMins')
      .exec();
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
    const booking = await this.bookingModel
      .findOneAndUpdate({ _id: id, business: businessId }, updateBookingDto, {
        new: true,
      })
      .populate('business', 'name')
      .populate('customer', 'name mobile_number email')
      .populate('provider', 'name email')
      .populate('service', 'name price durationMins')
      .exec();
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }
    await this.customerBookingInsightsService.refreshCustomerInsightsSafe(
      booking.customer,
      businessId,
    );
    return booking;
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
    return this.bookingModel
      .find({
        customer: new Types.ObjectId(customerId),
        business: new Types.ObjectId(businessId),
      })
      .populate('business', 'name')
      .populate('customer', 'name mobile_number email')
      .populate('provider', 'name email')
      .populate('service', 'name price durationMins')
      .sort({ startAt: -1 })
      .exec();
  }
}
