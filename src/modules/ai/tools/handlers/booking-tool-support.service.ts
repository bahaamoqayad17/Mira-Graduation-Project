import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AvailabilityService } from '../../../bookings/availability.service';
import { BookingsService } from '../../../bookings/bookings.service';
import { Booking, BookingDocument } from '../../../bookings/schemas/booking.schema';
import { Waitlist, WaitlistDocument } from '../../../bookings/schemas/waitlist.schema';
import { CustomerBookingInsightsService } from '../../../customers/customer-booking-insights.service';
import { Customer, CustomerDocument } from '../../../customers/schemas/customer.schema';
import { MiraDemoLimitService } from '../../../businesses/mira-demo-limit.service';
import { PaymentsService } from '../../../payments/payments.service';
import { Payment, PaymentDocument } from '../../../payments/schemas/payment.schema';
import { ServicesService } from '../../../services/services.service';
import { ContextService } from '../../context/context.service';
import { StripeService } from '../../../../integrations/stripe/stripe.service';
import { SquareApiClient } from '../../../../integrations/square/square-api.client';
import { SquareCustomerService } from '../../../../integrations/square/square-customer.service';
import { TwilioService } from '../../../../integrations/twilio/twilio.service';

@Injectable()
export class BookingToolSupportService {
  private readonly logger = new Logger(BookingToolSupportService.name);

  constructor(
    private readonly bookingsService: BookingsService,
    @InjectModel(Payment.name) private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Booking.name) private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Customer.name) private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(Waitlist.name) private readonly waitlistModel: Model<WaitlistDocument>,
    private readonly paymentsService: PaymentsService,
    private readonly stripeService: StripeService,
    private readonly servicesService: ServicesService,
    private readonly contextService: ContextService,
    private readonly squareApiClient: SquareApiClient,
    private readonly squareCustomerService: SquareCustomerService,
    private readonly twilioService: TwilioService,
    private readonly customerBookingInsightsService: CustomerBookingInsightsService,
    private readonly availabilityService: AvailabilityService,
    private readonly miraDemoLimitService: MiraDemoLimitService,
  ) {}

  async summarizeRequestedServices(
    serviceIds: string[],
    businessId: Types.ObjectId,
  ): Promise<{
    totalAmount: number;
    currency: string;
    services: Array<{
      id: string;
      name: string;
      price: number;
      currency: string;
      durationMins: number;
    }>;
  }> {
    let totalAmount = 0;
    let currency = 'USD';
    const services: Array<{
      id: string;
      name: string;
      price: number;
      currency: string;
      durationMins: number;
    }> = [];

    for (const serviceId of serviceIds) {
      const service = await this.servicesService.findOne(serviceId, businessId);
      totalAmount += Number(service.price || 0);
      currency = service.currency || currency;
      services.push({
        id: service._id.toString(),
        name: service.name,
        price: Number(service.price || 0),
        currency: service.currency || 'USD',
        durationMins: Number(service.durationMins || 0),
      });
    }

    return { totalAmount, currency, services };
  }

  async resolveDefaultProviderId(
    providerId: unknown,
    businessId: Types.ObjectId,
    serviceIds: string[],
    startAt: unknown,
    businessTimezone?: string,
  ): Promise<string | undefined> {
    const requestedProviderId = this.extractProviderId(providerId);
    if (requestedProviderId) {
      return requestedProviderId;
    }

    const primaryServiceId = serviceIds[0];
    const date = this.extractDateInTimezone(startAt, businessTimezone);
    if (!primaryServiceId || !date) {
      return undefined;
    }

    try {
      const providers = await this.availabilityService.getAvailableProviders(
        businessId,
        date,
        primaryServiceId,
      );
      return providers.providers[0]?._id;
    } catch (error) {
      this.logger.log(
        `Failed resolving default provider for booking on ${date}`,
        error,
      );
      return undefined;
    }
  }

  buildBookingSummaryData(
    bookings: BookingDocument[],
    requestedServices: Array<{
      id: string;
      name: string;
      price: number;
      currency: string;
      durationMins: number;
    }>,
    squareBookingId?: string,
    providerNameLookup = new Map<string, string>(),
    timezone?: string,
  ): {
    bookings: Array<Record<string, unknown>>;
    requestedServiceIds: string[];
    requestedServices: Array<{
      id: string;
      name: string;
      price: number;
      currency: string;
      durationMins: number;
    }>;
    combinedStartAt?: string;
    combinedEndAt?: string;
    combinedDisplayDate?: string;
    combinedDisplayStartTime?: string;
    combinedDisplayEndTime?: string;
    multiService: boolean;
    providerNames: string[];
    singleProviderName?: string;
  } {
    const serviceById = new Map(
      requestedServices.map((service) => [service.id, service]),
    );
    const mappedBookings = bookings.map((b, index) => {
      const serviceId = this.extractObjectIdString(b.service) ?? undefined;
      const providerId = this.extractObjectIdString(b.provider) ?? undefined;
      const fallbackRequestedService =
        requestedServices[index] ??
        (requestedServices.length === 1 ? requestedServices[0] : undefined);
      const resolvedService = serviceId
        ? serviceById.get(serviceId)
        : fallbackRequestedService;
      const resolvedAmount =
        typeof b.amount === 'number' && b.amount > 0
          ? b.amount
          : Number(resolvedService?.price ?? 0);
      const resolvedCurrency =
        b.currency || resolvedService?.currency || 'USD';

      return {
        _id: b._id.toString(),
        startAt: b.startAt.toISOString(),
        endAt: b.endAt.toISOString(),
        ...this.buildBookingDisplayFields(b.startAt, b.endAt, timezone),
        service: serviceId,
        serviceName: resolvedService?.name,
        provider: providerId,
        providerName: providerId
          ? providerNameLookup.get(providerId)
          : undefined,
        amount: resolvedAmount,
        currency: resolvedCurrency,
        status: b.status,
        source: b.source,
        squareBookingId,
      };
    });
    const providerNames = Array.from(
      new Set(
        mappedBookings
          .map((booking) => booking.providerName)
          .filter((value): value is string => Boolean(value)),
      ),
    );

    return {
      bookings: mappedBookings,
      requestedServiceIds: requestedServices.map((service) => service.id),
      requestedServices,
      combinedStartAt: bookings[0]?.startAt?.toISOString(),
      combinedEndAt: bookings[bookings.length - 1]?.endAt?.toISOString(),
      ...(bookings[0]
        ? {
            combinedDisplayDate: this.formatBookingDisplayDate(
              bookings[0].startAt,
              timezone,
            ),
            combinedDisplayStartTime: this.formatBookingDisplayTime(
              bookings[0].startAt,
              timezone,
            ),
            combinedDisplayEndTime: this.formatBookingDisplayTime(
              bookings[bookings.length - 1].endAt,
              timezone,
            ),
          }
        : {}),
      multiService: requestedServices.length > 1,
      providerNames,
      singleProviderName:
        providerNames.length === 1 ? providerNames[0] : undefined,
    };
  }

  buildBookingActionPresentationData(
    bookingSummary: {
      bookings: Array<Record<string, unknown>>;
      requestedServiceIds: string[];
      requestedServices: Array<{
        id: string;
        name: string;
        price: number;
        currency: string;
        durationMins: number;
      }>;
      combinedDisplayDate?: string;
      combinedDisplayStartTime?: string;
      combinedDisplayEndTime?: string;
      multiService: boolean;
      providerNames: string[];
      singleProviderName?: string;
    },
    options: {
      action: 'confirmed' | 'rescheduled' | 'cancelled' | 'pending_payment';
      paymentRequired?: boolean;
      paymentFlow?: string;
      paymentStatus?: string;
      chargedSavedCard?: boolean;
      requiresSavedCardConfirmation?: boolean;
      paymentLink?: string | null;
    },
  ): Record<string, unknown> {
    return {
      kind: 'booking_action',
      action: options.action,
      bookings: bookingSummary.bookings,
      requestedServiceIds: bookingSummary.requestedServiceIds,
      requestedServices: bookingSummary.requestedServices,
      combinedDisplayDate: bookingSummary.combinedDisplayDate,
      combinedDisplayStartTime: bookingSummary.combinedDisplayStartTime,
      combinedDisplayEndTime: bookingSummary.combinedDisplayEndTime,
      multiService: bookingSummary.multiService,
      providerNames: bookingSummary.providerNames,
      singleProviderName: bookingSummary.singleProviderName,
      paymentRequired: options.paymentRequired === true,
      paymentFlow: options.paymentFlow,
      paymentStatus: options.paymentStatus,
      chargedSavedCard: options.chargedSavedCard === true,
      requiresSavedCardConfirmation:
        options.requiresSavedCardConfirmation === true,
      paymentLink: options.paymentLink ?? null,
    };
  }

  buildBookingDisplayFields(
    startAt: Date,
    endAt: Date,
    timezone?: string,
  ): {
    displayDate: string;
    displayStartTime: string;
    displayEndTime: string;
  } {
    return {
      displayDate: this.formatBookingDisplayDate(startAt, timezone),
      displayStartTime: this.formatBookingDisplayTime(startAt, timezone),
      displayEndTime: this.formatBookingDisplayTime(endAt, timezone),
    };
  }

  formatBookingDisplayDate(value: Date, timezone?: string): string {
    try {
      return new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: timezone || 'UTC',
      }).format(value);
    } catch {
      return value.toISOString();
    }
  }

  formatBookingDisplayTime(value: Date, timezone?: string): string {
    try {
      return new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: timezone || 'UTC',
      })
        .format(value)
        .replace(' ', '')
        .toLowerCase();
    } catch {
      return value.toISOString();
    }
  }

  async buildProviderNameLookup(
    businessId: Types.ObjectId,
    customerId?: unknown,
  ): Promise<Map<string, string>> {
    try {
      const customerObjectId =
        typeof customerId === 'string' && Types.ObjectId.isValid(customerId)
          ? new Types.ObjectId(customerId)
          : undefined;
      const context = await this.contextService.buildContext(
        businessId,
        customerObjectId,
      );
      const lookup = new Map<string, string>();

      for (const provider of context.providers ?? []) {
        lookup.set(provider._id, provider.name);

        if (provider.squareTeamMemberId) {
          lookup.set(provider.squareTeamMemberId, provider.name);
        }
      }

      return lookup;
    } catch (error) {
      this.logger.log(
        'Failed building provider name lookup for booking summary',
        error,
      );
      return new Map();
    }
  }

  extractSavedCard(customer: {
    stripe?: {
      customerId?: string;
      defaultPaymentMethodId?: string;
      brand?: string;
      last4?: string;
    };
  }): {
    available: boolean;
    customerId?: string;
    paymentMethodId?: string;
    brand?: string;
    last4?: string;
  } {
    const customerId = this.extractText(customer.stripe?.customerId);
    const paymentMethodId = this.extractText(
      customer.stripe?.defaultPaymentMethodId,
    );
    return {
      available: Boolean(customerId && paymentMethodId),
      customerId,
      paymentMethodId,
      brand: this.extractText(customer.stripe?.brand),
      last4: this.extractText(customer.stripe?.last4),
    };
  }

  getMissingIdentityFields(customer: { name?: string; email?: string }): string[] {
    const missing: string[] = [];
    const name = this.extractText(customer.name);

    if (!name || name.toLowerCase() === 'guest') {
      missing.push('name');
    }

    return missing;
  }

  async ensureStripeCustomerForBooking(
    customer: {
      _id: Types.ObjectId | string;
      name?: string;
      email?: string;
      stripe?: { customerId?: string };
    },
    businessId: Types.ObjectId,
    stripeAccountId: string,
  ): Promise<string> {
    const existingCustomerId = this.extractText(customer.stripe?.customerId);
    if (existingCustomerId) {
      return existingCustomerId;
    }

    const created = await this.stripeService.createCustomer({
      email: this.extractText(customer.email),
      name: this.extractText(customer.name),
      metadata: {
        localCustomerId: this.extractObjectIdString(customer._id) || '',
        businessId: businessId.toString(),
      },
      stripeAccountId,
    });

    await this.customerModel
      .updateOne(
        { _id: customer._id, business: businessId },
        { $set: { 'stripe.customerId': created.customerId } },
      )
      .exec();
    const localCustomerId = this.extractObjectIdString(customer._id);
    if (localCustomerId && Types.ObjectId.isValid(localCustomerId)) {
      this.contextService.clearCache(
        businessId,
        new Types.ObjectId(localCustomerId),
      );
    }

    return created.customerId;
  }

  async findOrCreatePendingPayments(
    bookings: BookingDocument[],
    customerId: string,
    businessId: Types.ObjectId,
  ): Promise<PaymentDocument[]> {
    const payments: PaymentDocument[] = [];

    for (const b of bookings) {
      const bookingIdStr = b._id.toString();
      const existing = await this.paymentModel
        .findOne({ booking: bookingIdStr, business: businessId })
        .exec();

      if (existing) {
        payments.push(existing);
        continue;
      }

      const created = await this.paymentsService.create(
        {
          booking: bookingIdStr,
          customer: customerId,
          amount: b.amount,
          currency: b.currency || 'USD',
          status: 'pending',
        },
        businessId,
      );
      payments.push(created);
    }

    return payments;
  }

  async createPaymentLinksForBookings(params: {
    bookings: BookingDocument[];
    businessId: Types.ObjectId;
    customerId: string;
    stripeAccountId: string;
    stripeCustomerId: string;
  }): Promise<{
    paymentLinks: Array<{
      bookingId: string;
      paymentLink: string;
      amount: number;
      currency: string;
    }>;
  }> {
    const paymentRecords = await this.findOrCreatePendingPayments(
      params.bookings,
      params.customerId,
      params.businessId,
    );

    const paymentLinks: Array<{
      bookingId: string;
      paymentLink: string;
      amount: number;
      currency: string;
    }> = [];

    for (let index = 0; index < params.bookings.length; index++) {
      const b = params.bookings[index];
      const pay = paymentRecords[index];
      const amountCents = Math.max(50, Math.round((pay.amount || 0) * 100));
      const { url, sessionId } = await this.stripeService.createCheckoutSession(
        {
          amountCents,
          currency: (pay.currency || 'USD').toLowerCase(),
          stripeAccountId: params.stripeAccountId,
          customerId: params.stripeCustomerId,
          setupFutureUsage: 'off_session',
          metadata: {
            bookingId: b._id.toString(),
            paymentId: String(pay._id),
          },
        },
      );

      await this.paymentModel
        .findOneAndUpdate(
          { _id: pay._id, business: params.businessId },
          {
            $set: {
              status: 'pending',
              'stripe.checkoutSessionId': sessionId,
              'stripe.customerId': params.stripeCustomerId,
            },
          },
        )
        .exec();

      await this.bookingModel
        .updateOne(
          { _id: b._id, business: params.businessId },
          {
            $set: {
              paymentStatus: 'requires_payment',
            },
          },
        )
        .exec();

      paymentLinks.push({
        bookingId: b._id.toString(),
        paymentLink: url,
        amount: b.amount,
        currency: b.currency || 'USD',
      });
    }

    return { paymentLinks };
  }

  async createSquareBooking(
    args: any,
    businessId: Types.ObjectId,
    business: any,
    serviceIdOrIds: string | string[],
  ): Promise<{
    success: boolean;
    squareBookingId?: string;
    squareSlotId?: string;
    error?: string;
  }> {
    const context = this.squareApiClient.buildContextFromBusiness(business);
    if (!context) {
      this.logger.warn(`Business ${businessId} missing Square credentials`);
      return { success: false, error: 'Square integration not configured' };
    }

    const squareCustomerId =
      await this.squareCustomerService.ensureSquareCustomer(
        new Types.ObjectId(args.customerId),
        businessId,
      );
    if (!squareCustomerId) {
      return { success: false, error: 'Failed to create customer in Square' };
    }

    const serviceIds = Array.isArray(serviceIdOrIds)
      ? serviceIdOrIds
      : [serviceIdOrIds];
    const appointmentSegments: Array<{
      service_variation_version?: number;
      duration_minutes: number;
      team_member_id: string;
      service_variation_id: string;
    }> = [];

    for (const serviceId of serviceIds) {
      const service = await this.servicesService.findOne(serviceId, businessId);
      if (!service?.squareServiceId) {
        this.logger.warn(`Service ${serviceId} not synced with Square`);
        return { success: false, error: 'Service not synced with Square' };
      }

      const teamMembersResponse =
        await this.squareApiClient.searchTeamMembers(context);

      const profiles =
        teamMembersResponse.data?.team_member_booking_profiles ?? [];

      const bookableProfile = profiles.find((p) => p.is_bookable);

      appointmentSegments.push({
        service_variation_id: service.squareServiceId,
        service_variation_version: service.squareServiceVersion,
        duration_minutes: service.durationMins || 30,
        team_member_id: bookableProfile?.team_member_id || '',
      });
    }

    const response = await this.squareApiClient.createBooking(
      context,
      {
        start_at: args.startAt,
        location_id: context.locationId,
        customer_id: squareCustomerId,
        customer_note: args?.notes,
        appointment_segments: appointmentSegments,
      },
      `booking-${args?.customerId}-${Date.now()}`,
    );

    if (response.errors || !response.data?.booking) {
      this.logger.error('Failed to create Square booking', response.errors);
      return {
        success: false,
        error:
          response.errors?.[0]?.detail || 'Failed to create Square booking',
      };
    }

    return {
      success: true,
      squareBookingId: response.data.booking.id,
      squareSlotId: response.data.booking.id,
    };
  }

  async updateSquareBooking(
    args: any,
    businessId: Types.ObjectId,
    business: any,
    booking: any,
  ): Promise<{ success: boolean; error?: string }> {
    const context = this.squareApiClient.buildContextFromBusiness(business);
    if (!context) {
      return { success: false, error: 'Square integration not configured' };
    }

    const getResponse = await this.squareApiClient.getBooking(
      context,
      booking.squareBookingId,
    );
    if (getResponse.errors || !getResponse.data?.booking) {
      return { success: false, error: 'Failed to get Square booking' };
    }

    const squareBooking = getResponse.data.booking;

    const response = await this.squareApiClient.updateBooking(
      context,
      booking.squareBookingId,
      { start_at: args.newStartAt },
      squareBooking.version,
    );

    if (response.errors) {
      this.logger.error('Failed to update Square booking', response.errors);
      return {
        success: false,
        error: response.errors[0]?.detail || 'Failed to update Square booking',
      };
    }

    return { success: true };
  }

  async cancelSquareBooking(
    args: any,
    businessId: Types.ObjectId,
    business: any,
    booking: any,
  ): Promise<{ success: boolean; error?: string }> {
    const context = this.squareApiClient.buildContextFromBusiness(business);
    if (!context) {
      return { success: false, error: 'Square integration not configured' };
    }

    const getResponse = await this.squareApiClient.getBooking(
      context,
      booking.squareBookingId,
    );
    if (getResponse.errors || !getResponse.data?.booking) {
      if (getResponse.errors?.[0]?.code === 'NOT_FOUND') {
        return { success: true };
      }
      return { success: false, error: 'Failed to get Square booking' };
    }

    const squareBooking = getResponse.data.booking;

    const response = await this.squareApiClient.cancelBooking(
      context,
      booking.squareBookingId,
      squareBooking.version,
      args.reason,
    );

    if (response.errors) {
      this.logger.error('Failed to cancel Square booking', response.errors);
      return {
        success: false,
        error: response.errors[0]?.detail || 'Failed to cancel Square booking',
      };
    }

    return { success: true };
  }

  async tryAutoBookWaitlistForOpenedSlot(params: {
    businessId: Types.ObjectId;
    business: any;
    serviceId: string;
    providerId?: string;
    slotStartAt: Date;
    slotEndAt: Date;
    reason: 'cancelled' | 'rescheduled';
  }): Promise<void> {
    if (params.slotStartAt.getTime() <= Date.now()) {
      return;
    }

    const dayStart = new Date(params.slotStartAt);
    dayStart.setUTCHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

    const query: Record<string, unknown> = {
      business: params.businessId,
      status: 'waiting',
      service: new Types.ObjectId(params.serviceId),
      preferredDate: { $gte: dayStart, $lt: dayEnd },
    };
    if (params.providerId && Types.ObjectId.isValid(params.providerId)) {
      query.$or = [
        { provider: { $exists: false } },
        { provider: null },
        { provider: new Types.ObjectId(params.providerId) },
      ];
    }

    const waitlistEntries = await this.waitlistModel
      .find(query)
      .populate('customer', 'name mobile_number')
      .sort({ order: 1, createdAt: 1 })
      .exec();

    if (waitlistEntries.length === 0) {
      return;
    }

    let serviceName = 'appointment';
    try {
      const service = await this.servicesService.findOne(
        params.serviceId,
        params.businessId,
      );
      serviceName = service.name || serviceName;
    } catch {
      // Keep default label if service lookup fails.
    }

    for (const entry of waitlistEntries) {
      const customerId = this.extractObjectIdString(entry.customer);
      if (!customerId) {
        continue;
      }

      try {
        let squareBookingId: string | undefined;
        let squareSlotId: string | undefined;

        if (params.business.calendar_provider === 'square') {
          const squareResult = await this.createSquareBooking(
            {
              customerId,
              startAt: params.slotStartAt.toISOString(),
              notes: entry.note,
            },
            params.businessId,
            params.business,
            params.serviceId,
          );
          if (!squareResult.success) {
            this.logger.warn(
              `Failed to auto-book waitlist entry ${entry._id.toString()} in Square: ${squareResult.error ?? 'unknown error'}`,
            );
            continue;
          }
          squareBookingId = squareResult.squareBookingId;
          squareSlotId = squareResult.squareSlotId;
        }

        await this.miraDemoLimitService.assertCanConfirmBooking({
          businessId: params.businessId,
          customerId,
        });

        const created = await this.bookingsService.create(
          {
            customer: customerId,
            provider: params.providerId || 'any',
            service: params.serviceId,
            startAt: new Date(params.slotStartAt),
            source: 'ai',
            notes: entry.note,
          },
          params.businessId,
        );

        const createdBookings = Array.isArray(created) ? created : [created];
        for (const createdBooking of createdBookings) {
          const setPayload: Record<string, unknown> = {
            status: 'confirmed',
          };
          if (squareBookingId) {
            setPayload.squareBookingId = squareBookingId;
            setPayload.squareSlotId = squareSlotId;
            setPayload.syncStatus = 'in_sync';
            setPayload.lastSyncedAt = new Date();
          }
          await this.bookingModel
            .updateOne(
              { _id: createdBooking._id, business: params.businessId },
              { $set: setPayload },
            )
            .exec();
        }
        await this.customerBookingInsightsService.refreshCustomerInsightsSafe(
          customerId,
          params.businessId,
        );

        await this.waitlistModel
          .updateOne(
            { _id: entry._id, business: params.businessId },
            { $set: { status: 'booked' } },
          )
          .exec();

        const customerMobile = this.extractText(
          (entry.customer as { mobile_number?: string })?.mobile_number,
        );
        const customerName =
          this.extractText((entry.customer as { name?: string })?.name) ||
          'there';

        await this.sendWaitlistAutoBookedSms({
          business: params.business,
          to: customerMobile,
          customerName,
          serviceName,
          startAt: params.slotStartAt,
        });

        this.logger.log(
          `Auto-booked waitlist entry ${entry._id.toString()} after slot ${params.reason} for business ${params.businessId.toString()}`,
        );
        return;
      } catch (error) {
        this.logger.warn(
          `Failed processing waitlist entry ${entry._id.toString()} for auto-booking`,
          error,
        );
      }
    }
  }

  async sendWaitlistAutoBookedSms(params: {
    business: any;
    to?: string;
    customerName: string;
    serviceName: string;
    startAt: Date;
  }): Promise<void> {
    const messagingServiceSid =
      this.twilioService.getDefaultMessagingServiceSid();
    const fromNumber =
      this.extractText(params.business?.twilioMobileNumber) ||
      this.extractText(params.business?.mobile_number);
    const to = this.extractText(params.to);

    if (!to || (!messagingServiceSid && !fromNumber)) {
      return;
    }

    const when = this.formatSlotLabel(
      params.startAt,
      this.extractText(params.business?.timezone),
    );
    const body = `Hi ${params.customerName}, good news. A ${params.serviceName} slot opened up and your booking is now confirmed for ${when}. Reply if you need to reschedule.`;

    try {
      await this.twilioService.sendSmsViaMainAccount(
        fromNumber || '',
        to,
        body,
        messagingServiceSid || undefined,
      );
    } catch (error) {
      if (messagingServiceSid && fromNumber) {
        try {
          await this.twilioService.sendSmsViaMainAccount(
            fromNumber,
            to,
            body,
          );
          return;
        } catch (fallbackError) {
          this.logger.warn(
            `Failed to send auto-booked waitlist SMS fallback to ${to}`,
            fallbackError,
          );
          return;
        }
      }

      this.logger.warn(
        `Failed to send auto-booked waitlist SMS to ${to}`,
        error,
      );
    }
  }

  extractObjectIdString(value: unknown): string | null {
    if (!value) return null;

    if (value instanceof Types.ObjectId) {
      return value.toString();
    }

    if (typeof value === 'string') {
      return value;
    }

    if (typeof value === 'object' && value !== null && '_id' in value) {
      const nested = (value as { _id?: unknown })._id;
      return this.extractObjectIdString(nested);
    }

    if (
      typeof value === 'object' &&
      value !== null &&
      typeof (value as { toString?: unknown }).toString === 'function'
    ) {
      return (value as { toString: () => string }).toString();
    }

    return null;
  }

  extractText(value: unknown): string | undefined {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  }

  extractProviderId(value: unknown): string | undefined {
    const providerId = this.extractText(value);
    if (!providerId || providerId.toLowerCase() === 'any') {
      return undefined;
    }
    return providerId;
  }

  normalizeBookingSegments(value: unknown): Array<{
    serviceId: string;
    providerId: string;
    startAt: string;
    endAt?: string;
  }> {
    if (!Array.isArray(value)) {
      return [];
    }

    return value
      .map((segment) => {
        if (!segment || typeof segment !== 'object') {
          return null;
        }
        const source = segment as Record<string, unknown>;
        const serviceId = this.extractText(source.serviceId ?? source.service);
        const providerId = this.extractText(
          source.providerId ?? source.provider,
        );
        const startAt = this.extractText(source.startAt);
        const endAt = this.extractText(source.endAt);

        if (!serviceId || !providerId || !startAt) {
          return null;
        }

        return {
          serviceId,
          providerId,
          startAt,
          ...(endAt ? { endAt } : {}),
        };
      })
      .filter(
        (
          segment,
        ): segment is {
          serviceId: string;
          providerId: string;
          startAt: string;
          endAt?: string;
        } => Boolean(segment),
      );
  }

  extractDateInTimezone(value: unknown, timezone?: string): string | undefined {
    const date =
      value instanceof Date
        ? value
        : typeof value === 'string'
          ? new Date(value)
          : undefined;
    if (!date || Number.isNaN(date.getTime())) {
      return undefined;
    }

    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone || 'UTC',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(date);

      const year = parts.find((part) => part.type === 'year')?.value;
      const month = parts.find((part) => part.type === 'month')?.value;
      const day = parts.find((part) => part.type === 'day')?.value;
      if (!year || !month || !day) {
        return undefined;
      }

      return `${year}-${month}-${day}`;
    } catch {
      return undefined;
    }
  }

  resolveRequestedStartAt(
    input: {
      startAt?: unknown;
      appointmentDate?: unknown;
      appointmentTime?: unknown;
    },
    timezone?: string,
  ): string | undefined {
    const explicitStartAt = this.extractText(input.startAt);
    if (explicitStartAt) {
      const normalized = this.normalizeExplicitStartAt(
        explicitStartAt,
        timezone,
      );
      if (normalized) {
        return normalized;
      }
    }

    const appointmentDate = this.extractText(input.appointmentDate);
    const appointmentTime = this.extractText(input.appointmentTime);
    if (appointmentDate && appointmentTime) {
      return this.localDateTimeToUtcIso(
        appointmentDate,
        appointmentTime,
        timezone,
      );
    }

    return undefined;
  }

  formatSlotLabel(date: Date, timezone?: string): string {
    try {
      return new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZone: timezone || 'UTC',
      }).format(date);
    } catch {
      return date.toISOString();
    }
  }

  isValidObjectIdString(value: unknown): value is string {
    return typeof value === 'string' && Types.ObjectId.isValid(value.trim());
  }

  private normalizeExplicitStartAt(
    value: string,
    timezone?: string,
  ): string | undefined {
    const trimmed = value.trim();
    if (!trimmed) {
      return undefined;
    }

    if (
      /^\d{4}-\d{2}-\d{2}t\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:z|[+-]\d{2}:\d{2})$/i.test(
        trimmed,
      )
    ) {
      const parsed = new Date(trimmed);
      return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
    }

    const localDateTimeMatch = trimmed.match(
      /^(\d{4}-\d{2}-\d{2})[t\s]+(.+)$/i,
    );
    if (localDateTimeMatch) {
      return this.localDateTimeToUtcIso(
        localDateTimeMatch[1],
        localDateTimeMatch[2],
        timezone,
      );
    }

    return undefined;
  }

  private localDateTimeToUtcIso(
    date: string,
    time: string,
    timezone?: string,
  ): string | undefined {
    const normalizedDate = date.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedDate)) {
      return undefined;
    }

    const normalizedTime = this.normalizeClockTime(time);
    if (!normalizedTime) {
      return undefined;
    }

    const [year, month, day] = normalizedDate.split('-').map(Number);
    const [hour, minute] = normalizedTime.split(':').map(Number);

    try {
      return this.zonedTimeToUtc(
        year,
        month,
        day,
        hour,
        minute,
        0,
        this.resolveTimezone(timezone),
      ).toISOString();
    } catch {
      return undefined;
    }
  }

  private normalizeClockTime(value: string): string | undefined {
    const trimmed = value.trim().toLowerCase().replace(/\./g, '');
    if (!trimmed) {
      return undefined;
    }

    const compact = trimmed.replace(/\s+/g, '');

    const meridiemMatch = compact.match(/^(\d{1,2})(?::(\d{2}))?(am|pm)$/);
    if (meridiemMatch) {
      const hourRaw = Number(meridiemMatch[1]);
      const minuteRaw = Number(meridiemMatch[2] ?? '0');
      if (
        Number.isNaN(hourRaw) ||
        Number.isNaN(minuteRaw) ||
        hourRaw < 1 ||
        hourRaw > 12 ||
        minuteRaw < 0 ||
        minuteRaw > 59
      ) {
        return undefined;
      }

      const suffix = meridiemMatch[3];
      let hour = hourRaw % 12;
      if (suffix === 'pm') {
        hour += 12;
      }

      return `${String(hour).padStart(2, '0')}:${String(minuteRaw).padStart(2, '0')}`;
    }

    const twentyFourHourMatch = compact.match(/^(\d{1,2})(?::(\d{2}))$/);
    if (twentyFourHourMatch) {
      const hour = Number(twentyFourHourMatch[1]);
      const minute = Number(twentyFourHourMatch[2]);
      if (
        Number.isNaN(hour) ||
        Number.isNaN(minute) ||
        hour < 0 ||
        hour > 23 ||
        minute < 0 ||
        minute > 59
      ) {
        return undefined;
      }

      return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    }

    return undefined;
  }

  private resolveTimezone(timezone?: string): string {
    const candidate = timezone?.trim() || 'UTC';
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: candidate }).format(
        new Date(),
      );
      return candidate;
    } catch {
      return 'UTC';
    }
  }

  private getDatePartsInTimezone(
    date: Date,
    timezone: string,
  ): {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
  } {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const pick = (type: string) =>
      Number(parts.find((part) => part.type === type)?.value ?? '0');

    return {
      year: pick('year'),
      month: pick('month'),
      day: pick('day'),
      hour: pick('hour'),
      minute: pick('minute'),
      second: pick('second'),
    };
  }

  private getTimezoneOffsetMs(date: Date, timezone: string): number {
    const parts = this.getDatePartsInTimezone(date, timezone);
    const asUtc = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    );
    return asUtc - date.getTime();
  }

  private zonedTimeToUtc(
    year: number,
    month: number,
    day: number,
    hour: number,
    minute: number,
    second: number,
    timezone: string,
  ): Date {
    const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
    const offset = this.getTimezoneOffsetMs(new Date(utcGuess), timezone);
    return new Date(utcGuess - offset);
  }
}
