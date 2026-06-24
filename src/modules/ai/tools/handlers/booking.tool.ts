import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BookingsService } from '../../../bookings/bookings.service';
import { CreateBookingDto } from '../../../bookings/dto/create-booking.dto';
import { UpdateBookingDto } from '../../../bookings/dto/update-booking.dto';
import {
  Payment,
  PaymentDocument,
} from '../../../payments/schemas/payment.schema';
import { PaymentsService } from '../../../payments/payments.service';
import { StripeService } from '../../../../integrations/stripe/stripe.service';
import { BusinessesService } from '../../../businesses/businesses.service';
import { ServicesService } from '../../../services/services.service';
import {
  Booking,
  BookingDocument,
} from '../../../bookings/schemas/booking.schema';
import {
  Waitlist,
  WaitlistDocument,
} from '../../../bookings/schemas/waitlist.schema';
import { SquareApiClient } from '../../../../integrations/square/square-api.client';
import { SquareCustomerService } from '../../../../integrations/square/square-customer.service';
import { TwilioService } from '../../../../integrations/twilio/twilio.service';
import { CustomerBookingInsightsService } from '../../../customers/customer-booking-insights.service';
import {
  Customer,
  CustomerDocument,
} from '../../../customers/schemas/customer.schema';
import { MiraDemoLimitService } from '../../../businesses/mira-demo-limit.service';
import { ContextService } from '../../context/context.service';
import {
  IToolHandler,
  ToolDefinition,
  ToolResult,
} from '../interfaces/tool.interface';
import { ToolContext } from '../interfaces/tool-context.interface';
import { AvailabilityService } from '../../../bookings/availability.service';

@Injectable()
export class BookingTool implements IToolHandler {
  private readonly logger = new Logger(BookingTool.name);

  name = 'schedule_booking';
  definition: ToolDefinition = {
    type: 'function',
    function: {
      name: 'schedule_booking',
      description:
        'Schedule, reschedule, cancel, or get_bookings. On schedule: creates booking(s) for an exact requested startAt; use it directly when the guest already chose one exact service and one exact date/time. If that exact time cannot be booked, it returns a failure so you can offer nearby availability. If upfront payment is required, it either returns a direct Stripe payment link for first-time card collection or asks for saved-card charge confirmation when a card is already on file. serviceId or serviceIds (max 2).',
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['schedule', 'reschedule', 'cancel', 'get_bookings'],
            description: 'Action',
          },
          customerId: {
            type: 'string',
            description:
              'Required for schedule, reschedule, cancel, get_bookings',
          },
          bookingId: { type: 'string', description: 'For reschedule, cancel' },
          startAt: {
            type: 'string',
            description: 'ISO 8601. For schedule, reschedule',
          },
          serviceId: {
            type: 'string',
            description: 'One service. OR serviceIds.',
          },
          serviceIds: {
            type: 'array',
            items: { type: 'string' },
            description: 'Max 5. OR serviceId.',
            maxItems: 5,
          },
          providerId: {
            type: 'string',
            description:
              'Provider userId when a specific staff provider is selected.',
          },
          segments: {
            type: 'array',
            description:
              'For grouped multi-provider bookings. Use exact segments returned by get_availability.',
            items: {
              type: 'object',
              properties: {
                serviceId: { type: 'string' },
                providerId: { type: 'string' },
                startAt: { type: 'string', description: 'ISO 8601' },
                endAt: { type: 'string', description: 'ISO 8601' },
              },
              required: ['serviceId', 'providerId', 'startAt'],
            },
            maxItems: 5,
          },
          savedCardChargeConfirmed: {
            type: 'boolean',
            description:
              'For schedule only. True only after the guest explicitly agrees to use the saved card on file.',
          },
          forcePaymentLink: {
            type: 'boolean',
            description:
              'For schedule only. True when the guest declines the saved card and wants a payment link instead.',
          },
          notes: { type: 'string', description: 'Optional' },
          newStartAt: {
            type: 'string',
            description: 'ISO 8601. For reschedule',
          },
          reason: { type: 'string', description: 'Cancel reason' },
          status: {
            type: 'string',
            enum: ['pending', 'confirmed', 'completed', 'cancelled', 'no_show'],
            description: 'Filter get_bookings',
          },
          upcomingOnly: {
            type: 'boolean',
            description: 'Future only for get_bookings',
          },
        },
        required: ['action'],
      },
    },
  };

  constructor(
    private bookingsService: BookingsService,
    @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
    @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
    @InjectModel(Customer.name) private customerModel: Model<CustomerDocument>,
    @InjectModel(Waitlist.name)
    private waitlistModel: Model<WaitlistDocument>,
    private paymentsService: PaymentsService,
    private stripeService: StripeService,
    private businessesService: BusinessesService,
    private servicesService: ServicesService,
    private contextService: ContextService,
    private squareApiClient: SquareApiClient,
    private squareCustomerService: SquareCustomerService,
    private twilioService: TwilioService,
    private customerBookingInsightsService: CustomerBookingInsightsService,
    private availabilityService: AvailabilityService,
    private miraDemoLimitService: MiraDemoLimitService,
  ) {}

  async execute(args: any, context: ToolContext): Promise<ToolResult> {
    try {
      const businessId = new Types.ObjectId(context.businessId);

      // Get business to check calendar provider
      const business = await this.businessesService.findOne(businessId);

      switch (args.action) {
        case 'schedule':
          return this.handleSchedule(args, businessId, business);

        case 'reschedule':
          return this.handleReschedule(args, businessId, business);

        case 'cancel':
          return this.handleCancel(args, businessId, business);

        case 'get_bookings':
          return this.handleGetBookings(args, businessId, context);

        default:
          return {
            success: false,
            error: `Unknown action: ${args.action}`,
          };
      }
    } catch (error) {
      this.logger.error('Booking operation failed', error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Booking operation failed',
      };
    }
  }

  /**
   * Handle schedule booking action
   */
  private async handleSchedule(
    args: any,
    businessId: Types.ObjectId,
    business: any,
  ): Promise<ToolResult> {
    const providerSegments = this.normalizeBookingSegments(args.segments);
    const firstSegmentStartAt = providerSegments[0]?.startAt;
    const requestedStartAt = args.startAt || firstSegmentStartAt;

    if (!args.customerId || !requestedStartAt) {
      return {
        success: false,
        error:
          'customerId and startAt are required for scheduling. Grouped bookings may provide segment startAt values instead.',
      };
    }

    const serviceIdOrIds =
      providerSegments.length > 0
        ? providerSegments.map((segment) => segment.serviceId)
        : args.serviceIds || args.serviceId;
    if (!serviceIdOrIds) {
      return {
        success: false,
        error: 'Either serviceId or serviceIds is required',
      };
    }
    const selectedServiceIds = Array.isArray(serviceIdOrIds)
      ? serviceIdOrIds
      : [serviceIdOrIds];
    this.logger.log(
      `schedule_booking received ${selectedServiceIds.length} service(s)`,
    );

    const customer = await this.customerModel
      .findOne({ _id: args.customerId, business: businessId })
      .lean()
      .exec();
    if (!customer) {
      return {
        success: false,
        error: 'Customer not found for this business',
      };
    }

    const missingIdentityFields = this.getMissingIdentityFields(customer);
    if (missingIdentityFields.length > 0) {
      return {
        success: false,
        error: `Customer identity is incomplete. Collect ${missingIdentityFields.join(' and ')} with update_customer_identity before scheduling.`,
        data: {
          missingIdentityFields,
          identityComplete: false,
        },
      };
    }

    const pricing = await this.summarizeRequestedServices(
      selectedServiceIds,
      businessId,
    );
    const resolvedProviderId =
      providerSegments.length > 0
        ? providerSegments[0].providerId
        : await this.resolveDefaultProviderId(
            args.providerId,
            businessId,
            selectedServiceIds,
            requestedStartAt,
            this.extractText(business?.timezone),
          );

    const aiSettings =
      await this.businessesService.getOrCreateAISettings(businessId);
    const askForPaymentBeforeConfirm =
      aiSettings.askForPaymentBeforeConfirm === true;
    const savedCard = this.extractSavedCard(customer);
    const stripeAccountId = business?.stripeConnectAccountId?.trim();
    let stripeReadyForUpfrontPayment = false;
    let paymentBypassMessage: string | undefined;

    if (askForPaymentBeforeConfirm) {
      if (!stripeAccountId) {
        paymentBypassMessage =
          'Stripe is not connected for this business, so booking was confirmed without requiring upfront payment.';
      } else {
        const stripeStatus =
          await this.stripeService.getConnectAccountStatus(stripeAccountId);
        if (!stripeStatus.isFullyOnboarded) {
          const dueFields = stripeStatus.currentlyDue.slice(0, 5);
          const dueMessage =
            dueFields.length > 0 ? ` Missing: ${dueFields.join(', ')}.` : '';
          const reasonMessage = stripeStatus.disabledReason
            ? ` Stripe reason: ${stripeStatus.disabledReason}.`
            : '';
          paymentBypassMessage = `Stripe Connect is not fully active for this business.${reasonMessage}${dueMessage} Booking was confirmed without requiring upfront payment.`;
        } else {
          stripeReadyForUpfrontPayment = true;

          if (
            savedCard.available &&
            args.forcePaymentLink !== true &&
            args.savedCardChargeConfirmed !== true
          ) {
            return {
              success: true,
              data: {
                bookingCreated: false,
                paymentRequired: true,
                paymentFlow: 'saved_card_confirmation_required',
                requiresSavedCardConfirmation: true,
                requestedStartAt: new Date(requestedStartAt).toISOString(),
                requestedServiceIds: selectedServiceIds,
                requestedServices: pricing.services,
                multiService: pricing.services.length > 1,
                amount: pricing.totalAmount,
                currency: pricing.currency,
                savedCard: {
                  brand: savedCard.brand,
                  last4: savedCard.last4,
                },
                message:
                  'A saved card is available for this customer. Ask for approval before charging it.',
              },
            };
          }
        }
      }
    }

    // If Square calendar, create booking in Square first
    let squareBookingId: string | undefined;
    let squareSlotId: string | undefined;

    if (business.calendar_provider === 'square' && providerSegments.length > 0) {
      return {
        success: false,
        error:
          'Grouped multi-provider booking is not supported for Square calendar yet.',
      };
    }

    if (business.calendar_provider === 'square') {
      const squareResult = await this.createSquareBooking(
        args,
        businessId,
        business,
        serviceIdOrIds,
      );
      if (!squareResult.success) {
        return squareResult;
      }
      squareBookingId = squareResult.squareBookingId;
      squareSlotId = squareResult.squareSlotId;
    }

    const shouldConfirmImmediately =
      !askForPaymentBeforeConfirm ||
      !stripeReadyForUpfrontPayment ||
      !stripeAccountId ||
      (savedCard.available &&
        args.forcePaymentLink !== true &&
        args.savedCardChargeConfirmed === true);

    if (shouldConfirmImmediately) {
      await this.miraDemoLimitService.assertCanConfirmBooking({
        businessId,
        customerId: args.customerId,
      });
    }

    // Create local booking
    const createDto: CreateBookingDto = {
      customer: args.customerId,
      provider: resolvedProviderId || 'any',
      startAt: new Date(requestedStartAt),
      source: 'ai',
      notes: args.notes,
      ...(providerSegments.length > 0
        ? {
            segments: providerSegments.map((segment) => ({
              service: segment.serviceId,
              provider: segment.providerId,
              startAt: new Date(segment.startAt),
              endAt: segment.endAt ? new Date(segment.endAt) : undefined,
            })),
          }
        : Array.isArray(serviceIdOrIds)
        ? { services: serviceIdOrIds }
        : { service: serviceIdOrIds }),
    };

    const booking = await this.bookingsService.create(createDto, businessId);
    const bookings = Array.isArray(booking) ? booking : [booking];
    const providerNameLookup = await this.buildProviderNameLookup(
      businessId,
      args.customerId,
    );
    const bookingSummary = this.buildBookingSummaryData(
      bookings,
      pricing.services,
      squareBookingId,
      providerNameLookup,
    );

    // Update with Square IDs if present
    if (squareBookingId) {
      for (const b of bookings) {
        await this.bookingModel.updateOne(
          { _id: b._id },
          {
            $set: {
              squareBookingId,
              squareSlotId,
              syncStatus: 'in_sync',
              lastSyncedAt: new Date(),
            },
          },
        );
      }
    }

    const confirmBookingsWithoutPayment = async (message?: string) => {
      for (const b of bookings) {
        await this.bookingModel.updateOne(
          { _id: b._id, business: businessId },
          {
            $set: {
              status: 'confirmed',
            },
          },
        );
      }
      await this.customerBookingInsightsService.refreshCustomerInsightsSafe(
        args.customerId,
        businessId,
      );

      return {
        success: true,
        data: {
          ...bookingSummary,
          bookings: bookingSummary.bookings.map((booking) => ({
            ...booking,
            status: 'confirmed',
          })),
          paymentLink: null,
          paymentLinks: [],
          paymentRequired: false,
          paymentFlow: 'not_required',
          ...(message ? { message } : {}),
        },
      };
    };

    if (!askForPaymentBeforeConfirm) {
      return confirmBookingsWithoutPayment();
    }

    if (!stripeReadyForUpfrontPayment || !stripeAccountId) {
      return confirmBookingsWithoutPayment(paymentBypassMessage);
    }

    const stripeCustomerId = await this.ensureStripeCustomerForBooking(
      customer,
      businessId,
      stripeAccountId,
    );

    if (
      savedCard.available &&
      args.forcePaymentLink !== true &&
      args.savedCardChargeConfirmed === true &&
      stripeCustomerId
    ) {
      try {
        const paymentRecords = await this.findOrCreatePendingPayments(
          bookings,
          args.customerId,
          businessId,
        );

        for (let index = 0; index < bookings.length; index++) {
          const b = bookings[index];
          const pay = paymentRecords[index];
          const amountCents = Math.max(50, Math.round((pay.amount || 0) * 100));
          const charged = await this.stripeService.chargeSavedCard({
            amountCents,
            currency: (pay.currency || 'USD').toLowerCase(),
            customerId: stripeCustomerId,
            paymentMethodId: savedCard.paymentMethodId!,
            stripeAccountId,
            metadata: {
              bookingId: b._id.toString(),
              paymentId: String(pay._id),
            },
            description: `Appointment charge for booking ${b._id.toString()}`,
          });

          await this.paymentModel
            .updateOne(
              { _id: pay._id, business: businessId },
              {
                $set: {
                  status: charged.succeeded ? 'succeeded' : 'pending',
                  'stripe.customerId': stripeCustomerId,
                  'stripe.paymentMethodId': savedCard.paymentMethodId,
                  'stripe.paymentIntentId': charged.paymentIntentId,
                },
              },
            )
            .exec();

          await this.bookingModel
            .updateOne(
              { _id: b._id, business: businessId },
              {
                $set: {
                  status: 'confirmed',
                  paymentStatus: 'paid',
                },
              },
            )
            .exec();
        }

        await this.customerBookingInsightsService.refreshCustomerInsightsSafe(
          args.customerId,
          businessId,
        );

        return {
          success: true,
          data: {
            ...bookingSummary,
            bookings: bookingSummary.bookings.map((booking) => ({
              ...booking,
              status: 'confirmed',
              paymentStatus: 'paid',
            })),
            paymentRequired: false,
            paymentFlow: 'saved_card_charged',
            chargedSavedCard: true,
            paymentStatus: 'paid',
            savedCard: {
              brand: savedCard.brand,
              last4: savedCard.last4,
            },
          },
        };
      } catch (error) {
        const fallback = await this.createPaymentLinksForBookings({
          bookings,
          businessId,
          customerId: args.customerId,
          stripeAccountId,
          stripeCustomerId,
        });

        return {
          success: true,
          data: {
            ...bookingSummary,
            paymentLink: fallback.paymentLinks[0]?.paymentLink,
            paymentLinks: fallback.paymentLinks,
            paymentRequired: true,
            paymentFlow: 'checkout_link_fallback',
            chargedSavedCard: false,
            savedCardChargeFailed: true,
            savedCardChargeError:
              error instanceof Error
                ? error.message
                : 'Saved card charge failed',
          },
        };
      }
    }

    const checkout = await this.createPaymentLinksForBookings({
      bookings,
      businessId,
      customerId: args.customerId,
      stripeAccountId,
      stripeCustomerId,
    });

    return {
      success: true,
      data: {
        ...bookingSummary,
        paymentLink: checkout.paymentLinks[0]?.paymentLink,
        paymentLinks: checkout.paymentLinks,
        paymentRequired: true,
        paymentFlow: 'checkout_link',
        bookingCreated: true,
      },
    };
  }

  /**
   * Load service totals so payment and confirmation flows can describe the
   * requested booking before any payment action happens.
   */
  private async summarizeRequestedServices(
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

  private async resolveDefaultProviderId(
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

  private buildBookingSummaryData(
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
    multiService: boolean;
    providerNames: string[];
    singleProviderName?: string;
  } {
    const serviceById = new Map(
      requestedServices.map((service) => [service.id, service]),
    );
    const mappedBookings = bookings.map((b) => {
      const serviceId = this.extractObjectIdString(b.service) ?? undefined;
      const providerId = this.extractObjectIdString(b.provider) ?? undefined;

      return {
        _id: b._id.toString(),
        startAt: b.startAt.toISOString(),
        endAt: b.endAt.toISOString(),
        service: serviceId,
        serviceName: serviceId ? serviceById.get(serviceId)?.name : undefined,
        provider: providerId,
        providerName: providerId
          ? providerNameLookup.get(providerId)
          : undefined,
        amount: b.amount,
        currency: b.currency || 'USD',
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
      multiService: requestedServices.length > 1,
      providerNames,
      singleProviderName:
        providerNames.length === 1 ? providerNames[0] : undefined,
    };
  }

  private async buildProviderNameLookup(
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
        lookup.set(provider.userId, provider.name);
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

  private extractSavedCard(customer: {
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

  private getMissingIdentityFields(customer: {
    name?: string;
    email?: string;
  }): string[] {
    const missing: string[] = [];
    const name = this.extractText(customer.name);

    if (!name || name.toLowerCase() === 'guest') {
      missing.push('name');
    }

    return missing;
  }

  private async ensureStripeCustomerForBooking(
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

  private async findOrCreatePendingPayments(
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

  private async createPaymentLinksForBookings(params: {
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

  /**
   * Create booking in Square
   */
  private async createSquareBooking(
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

    // Ensure customer exists in Square
    const squareCustomerId =
      await this.squareCustomerService.ensureSquareCustomer(
        new Types.ObjectId(args.customerId),
        businessId,
      );
    if (!squareCustomerId) {
      return { success: false, error: 'Failed to create customer in Square' };
    }

    // Get service(s) to build appointment segments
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

    console.log(response);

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

  /**
   * Handle reschedule booking action
   */
  private async handleReschedule(
    args: any,
    businessId: Types.ObjectId,
    business: any,
  ): Promise<ToolResult> {
    if (!args.bookingId || !args.newStartAt) {
      return {
        success: false,
        error: 'bookingId and newStartAt are required for rescheduling',
      };
    }

    // Get booking
    const booking = await this.bookingsService.findOne(
      args.bookingId,
      businessId,
    );
    const oldStartAt = new Date(booking.startAt);
    const oldEndAt = new Date(booking.endAt);
    const oldServiceId = this.extractObjectIdString(booking.service);
    const oldProviderId = this.extractObjectIdString(booking.provider);

    // If Square booking, update in Square first
    if (business.calendar_provider === 'square' && booking.squareBookingId) {
      const squareResult = await this.updateSquareBooking(
        args,
        businessId,
        business,
        booking,
      );
      if (!squareResult.success) {
        return squareResult;
      }
    }

    const duration = booking.endAt.getTime() - booking.startAt.getTime();
    const newStartAt = new Date(args.newStartAt);
    const newEndAt = new Date(newStartAt.getTime() + duration);

    const updateDto: UpdateBookingDto = {
      startAt: newStartAt,
      endAt: newEndAt,
      notes: args.notes || booking.notes,
    };

    const updated = await this.bookingsService.update(
      args.bookingId,
      updateDto,
      businessId,
    );

    // Mark as synced
    if (booking.squareBookingId) {
      await this.bookingModel.updateOne(
        { _id: updated._id },
        { $set: { syncStatus: 'in_sync', lastSyncedAt: new Date() } },
      );
    }

    if (oldServiceId) {
      await this.tryAutoBookWaitlistForOpenedSlot({
        businessId,
        business,
        serviceId: oldServiceId,
        providerId: oldProviderId || undefined,
        slotStartAt: oldStartAt,
        slotEndAt: oldEndAt,
        reason: 'rescheduled',
      });
    }

    return {
      success: true,
      data: {
        _id: updated._id.toString(),
        startAt: updated.startAt.toISOString(),
        endAt: updated.endAt.toISOString(),
        status: updated.status,
      },
    };
  }

  /**
   * Update booking in Square
   */
  private async updateSquareBooking(
    args: any,
    businessId: Types.ObjectId,
    business: any,
    booking: any,
  ): Promise<{ success: boolean; error?: string }> {
    const context = this.squareApiClient.buildContextFromBusiness(business);
    if (!context) {
      return { success: false, error: 'Square integration not configured' };
    }

    // Get the current booking from Square to get version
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

  /**
   * Handle cancel booking action
   */
  private async handleCancel(
    args: any,
    businessId: Types.ObjectId,
    business: any,
  ): Promise<ToolResult> {
    if (!args.bookingId) {
      return {
        success: false,
        error: 'bookingId is required for cancellation',
      };
    }

    const booking = await this.bookingsService.findOne(
      args.bookingId,
      businessId,
    );
    const oldStartAt = new Date(booking.startAt);
    const oldEndAt = new Date(booking.endAt);
    const oldServiceId = this.extractObjectIdString(booking.service);
    const oldProviderId = this.extractObjectIdString(booking.provider);

    // If Square booking, cancel in Square first
    if (business.calendar_provider === 'square' && booking.squareBookingId) {
      const squareResult = await this.cancelSquareBooking(
        args,
        businessId,
        business,
        booking,
      );
      if (!squareResult.success) {
        return squareResult;
      }
    }

    const updateDto: UpdateBookingDto = {
      status: 'cancelled',
      notes: args.reason
        ? `${booking.notes || ''}\nCancellation reason: ${args.reason}`.trim()
        : booking.notes,
    };

    const cancelled = await this.bookingsService.update(
      args.bookingId,
      updateDto,
      businessId,
    );

    // Mark as synced
    if (booking.squareBookingId) {
      await this.bookingModel.updateOne(
        { _id: cancelled._id },
        { $set: { syncStatus: 'in_sync', lastSyncedAt: new Date() } },
      );
    }

    if (oldServiceId) {
      await this.tryAutoBookWaitlistForOpenedSlot({
        businessId,
        business,
        serviceId: oldServiceId,
        providerId: oldProviderId || undefined,
        slotStartAt: oldStartAt,
        slotEndAt: oldEndAt,
        reason: 'cancelled',
      });
    }

    return {
      success: true,
      data: {
        _id: cancelled._id.toString(),
        status: cancelled.status,
      },
    };
  }

  /**
   * Cancel booking in Square
   */
  private async cancelSquareBooking(
    args: any,
    businessId: Types.ObjectId,
    business: any,
    booking: any,
  ): Promise<{ success: boolean; error?: string }> {
    const context = this.squareApiClient.buildContextFromBusiness(business);
    if (!context) {
      return { success: false, error: 'Square integration not configured' };
    }

    // Get the current booking from Square to get version
    const getResponse = await this.squareApiClient.getBooking(
      context,
      booking.squareBookingId,
    );
    if (getResponse.errors || !getResponse.data?.booking) {
      // Booking may already be cancelled in Square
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

  private async tryAutoBookWaitlistForOpenedSlot(params: {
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

  private async sendWaitlistAutoBookedSms(params: {
    business: any;
    to?: string;
    customerName: string;
    serviceName: string;
    startAt: Date;
  }): Promise<void> {
    const twilio = params.business?.twilio;
    const provisionStatus = this.extractText(twilio?.provisionStatus);
    const isProvisionReady = !provisionStatus || provisionStatus === 'ready';
    const subaccountSid = this.extractText(twilio?.sid);
    const subaccountAuthToken = this.extractText(twilio?.authToken);
    const messagingServiceSid = this.extractText(twilio?.messagingServiceSid);
    const fromNumber =
      this.extractText(twilio?.mobileNumber) ||
      this.extractText(params.business?.mobile_number);
    const to = this.extractText(params.to);

    if (
      !to ||
      !subaccountSid ||
      !subaccountAuthToken ||
      !isProvisionReady ||
      (!messagingServiceSid && !fromNumber)
    ) {
      return;
    }

    const when = this.formatSlotLabel(
      params.startAt,
      this.extractText(params.business?.timezone),
    );
    const body = `Hi ${params.customerName}, good news. A ${params.serviceName} slot opened up and your booking is now confirmed for ${when}. Reply if you need to reschedule.`;

    try {
      await this.twilioService.sendSmsViaSubaccount(
        subaccountSid,
        subaccountAuthToken,
        fromNumber || '',
        to,
        body,
        messagingServiceSid || undefined,
      );
    } catch (error) {
      if (messagingServiceSid && fromNumber) {
        try {
          await this.twilioService.sendSmsViaSubaccount(
            subaccountSid,
            subaccountAuthToken,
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

  private extractObjectIdString(value: unknown): string | null {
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

  private extractText(value: unknown): string | undefined {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  }

  private extractProviderId(value: unknown): string | undefined {
    const providerId = this.extractText(value);
    if (!providerId || providerId.toLowerCase() === 'any') {
      return undefined;
    }
    return providerId;
  }

  private normalizeBookingSegments(value: unknown): Array<{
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

  private extractDateInTimezone(
    value: unknown,
    timezone?: string,
  ): string | undefined {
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

  private formatSlotLabel(date: Date, timezone?: string): string {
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

  /**
   * Handle get bookings action
   */
  private async handleGetBookings(
    args: any,
    businessId: Types.ObjectId,
    context: ToolContext,
  ): Promise<ToolResult> {
    if (
      (!args.customerId || !this.isValidObjectIdString(args.customerId)) &&
      context.customerId
    ) {
      args = { ...args, customerId: context.customerId.toString() };
    }
    if (!args.customerId || !this.isValidObjectIdString(args.customerId)) {
      return {
        success: false,
        error: 'A valid customerId is required',
      };
    }

    let allBookings = await this.bookingsService.getCustomerBookings(
      args.customerId,
      businessId.toString(),
    );

    // Fallback: if strict customer match returns nothing, try findAll + filter by customerId string
    if (allBookings.length === 0) {
      const businessBookings = await this.bookingsService.findAll(businessId);
      allBookings = businessBookings.filter(
        (b) => this.extractObjectIdString(b.customer) === args.customerId,
      );
    }

    const bookings = allBookings.map((b) => {
      const serviceId = this.extractObjectIdString(b.service) ?? '';
      return {
        _id: b._id.toString(),
        service: serviceId,
        startAt: b.startAt.toISOString(),
        endAt: b.endAt.toISOString(),
        status: b.status,
        amount: b.amount,
        paymentStatus: b.paymentStatus,
        squareBookingId: b.squareBookingId,
      };
    });

    return {
      success: true,
      data: { bookings },
    };
  }

  private isValidObjectIdString(value: unknown): value is string {
    return typeof value === 'string' && Types.ObjectId.isValid(value.trim());
  }
}
