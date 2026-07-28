import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BookingsService } from '../../../bookings/bookings.service';
import { CreateBookingDto } from '../../../bookings/dto/create-booking.dto';
import {
  Booking,
  BookingDocument,
} from '../../../bookings/schemas/booking.schema';
import { CustomerBookingInsightsService } from '../../../customers/customer-booking-insights.service';
import {
  Customer,
  CustomerDocument,
} from '../../../customers/schemas/customer.schema';
import { BusinessesService } from '../../../businesses/businesses.service';
import { MiraDemoLimitService } from '../../../businesses/mira-demo-limit.service';
import {
  Payment,
  PaymentDocument,
} from '../../../payments/schemas/payment.schema';
import {
  IToolHandler,
  ToolDefinition,
  ToolResult,
} from '../interfaces/tool.interface';
import { ToolContext } from '../interfaces/tool-context.interface';
import { BookingToolSupportService } from './booking-tool-support.service';
import { StripeService } from '../../../../integrations/stripe/stripe.service';

@Injectable()
export class ScheduleBookingTool implements IToolHandler {
  private readonly logger = new Logger(ScheduleBookingTool.name);

  name = 'schedule_booking';
  definition: ToolDefinition = {
    type: 'function',
    function: {
      name: 'schedule_booking',
      description:
        'Create a booking for an exact chosen time. Use it when the guest already chose one exact service and one exact date/time. If payment is required, it can return a payment link or ask for saved-card charge confirmation.',
      parameters: {
        type: 'object',
        properties: {
          customerId: {
            type: 'string',
            description: 'Customer ID. Usually inferred from runtime context.',
          },
          startAt: {
            type: 'string',
            description:
              'Exact booking start time. Prefer ISO 8601 when you already have it. If you are booking from shown openings, you may instead pass appointmentDate plus appointmentTime and let the backend resolve the business timezone.',
          },
          appointmentDate: {
            type: 'string',
            description:
              'Local business date for the selected opening, format YYYY-MM-DD.',
            pattern: '^\\d{4}-\\d{2}-\\d{2}$',
          },
          appointmentTime: {
            type: 'string',
            description:
              'Exact local business time the guest selected, such as 8:30am, 1:00pm, or 17:00. Pass the chosen local clock time as-is.',
          },
          serviceId: {
            type: 'string',
            description: 'One service. Use serviceIds for grouped bookings.',
          },
          serviceIds: {
            type: 'array',
            items: { type: 'string' },
            description:
              'Multiple services when booking a grouped service flow.',
            maxItems: 5,
          },
          providerId: {
            type: 'string',
            description:
              'Provider memberId when the guest selected a specific provider.',
          },
          segments: {
            type: 'array',
            description:
              'For grouped multi-provider bookings. Use the exact segments returned by get_availability.',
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
              'True only after the guest explicitly agrees to use the saved card on file.',
          },
          forcePaymentLink: {
            type: 'boolean',
            description:
              'True when the guest declines the saved card and wants a payment link instead.',
          },
        },
      },
    },
  };

  constructor(
    private readonly bookingsService: BookingsService,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(Payment.name)
    private readonly paymentModel: Model<PaymentDocument>,
    private readonly businessesService: BusinessesService,
    private readonly stripeService: StripeService,
    private readonly customerBookingInsightsService: CustomerBookingInsightsService,
    private readonly miraDemoLimitService: MiraDemoLimitService,
    private readonly support: BookingToolSupportService,
  ) {}

  private buildResponseData(input: {
    businessTimezone: string;
    requestedStartAt?: string;
    requestedServiceIds?: string[];
    requestedServices?: Array<{
      id: string;
      name: string;
      price: number;
      currency: string;
      durationMins: number;
    }>;
    bookingCreated?: boolean;
    status:
      | 'requires_input'
      | 'identity_incomplete'
      | 'payment_confirmation_required'
      | 'confirmed'
      | 'pending_payment'
      | 'failed';
    paymentRequired?: boolean;
    paymentFlow?: string | null;
    requiresSavedCardConfirmation?: boolean;
    bookingSummary?: Record<string, unknown>;
    presentation?: Record<string, unknown> | null;
    paymentLink?: string | null;
    paymentLinks?: Array<Record<string, unknown>>;
    message?: string;
    errorCode?: string;
    missingFields?: string[];
    missingIdentityFields?: string[];
    identityComplete?: boolean;
    amount?: number;
    currency?: string;
    multiService?: boolean;
    savedCard?: Record<string, unknown>;
    chargedSavedCard?: boolean;
    paymentStatus?: string;
    bookingRows?: Array<Record<string, unknown>>;
    extra?: Record<string, unknown>;
  }): Record<string, unknown> {
    return {
      kind: 'schedule_booking_result',
      status: input.status,
      bookingCreated: input.bookingCreated === true,
      requestedStartAt: input.requestedStartAt ?? null,
      resolvedTimezone: input.businessTimezone,
      requestedServiceIds: input.requestedServiceIds ?? [],
      requestedServices: input.requestedServices ?? [],
      paymentRequired: input.paymentRequired === true,
      paymentFlow: input.paymentFlow ?? null,
      requiresSavedCardConfirmation:
        input.requiresSavedCardConfirmation === true,
      bookingSummary: input.bookingSummary ?? null,
      presentation: input.presentation ?? null,
      paymentLink: input.paymentLink ?? null,
      paymentLinks: input.paymentLinks ?? [],
      missingFields: input.missingFields ?? [],
      missingIdentityFields: input.missingIdentityFields ?? [],
      identityComplete:
        input.identityComplete === undefined ? true : input.identityComplete,
      errorCode: input.errorCode ?? null,
      amount: input.amount ?? null,
      currency: input.currency ?? null,
      multiService: input.multiService === true,
      savedCard: input.savedCard ?? null,
      chargedSavedCard: input.chargedSavedCard === true,
      paymentStatus: input.paymentStatus ?? null,
      bookings: input.bookingRows ?? [],
      ...(input.message ? { message: input.message } : {}),
      ...(input.extra ?? {}),
    };
  }

  private buildFailureResult(input: {
    businessTimezone: string;
    error: string;
    errorCode: string;
    requestedStartAt?: string;
    requestedServiceIds?: string[];
    requestedServices?: Array<{
      id: string;
      name: string;
      price: number;
      currency: string;
      durationMins: number;
    }>;
    missingFields?: string[];
    missingIdentityFields?: string[];
    identityComplete?: boolean;
    message?: string;
    extra?: Record<string, unknown>;
  }): ToolResult {
    return {
      success: false,
      error: input.error,
      data: this.buildResponseData({
        businessTimezone: input.businessTimezone,
        requestedStartAt: input.requestedStartAt,
        requestedServiceIds: input.requestedServiceIds,
        requestedServices: input.requestedServices,
        status:
          input.errorCode === 'MISSING_IDENTITY'
            ? 'identity_incomplete'
            : 'failed',
        paymentRequired: false,
        bookingCreated: false,
        errorCode: input.errorCode,
        missingFields: input.missingFields,
        missingIdentityFields: input.missingIdentityFields,
        identityComplete: input.identityComplete,
        message: input.message,
        extra: input.extra,
      }),
    };
  }

  async execute(args: any, context: ToolContext): Promise<ToolResult> {
    try {
      const businessId = new Types.ObjectId(context.businessId);
      const business = await this.businessesService.findOne(businessId);
      const businessTimezone =
        this.support.extractText(business?.timezone) || 'UTC';
      const providerSegments = this.support.normalizeBookingSegments(
        args.segments,
      );
      const firstSegmentStartAt = providerSegments[0]?.startAt;
      const requestedStartAt =
        this.support.resolveRequestedStartAt(
          {
            startAt: args.startAt,
            appointmentDate: args.appointmentDate,
            appointmentTime: args.appointmentTime,
          },
          businessTimezone,
        ) || firstSegmentStartAt;
      const effectiveCustomerId =
        args.customerId || context.customerId?.toString();
      const normalizedArgs = {
        ...args,
        customerId: effectiveCustomerId,
        ...(requestedStartAt ? { startAt: requestedStartAt } : {}),
      };
      const missingFields: string[] = [];

      if (!effectiveCustomerId) {
        missingFields.push('customerId');
      }
      if (!requestedStartAt) {
        missingFields.push('startAt');
      }

      if (missingFields.length > 0) {
        const error =
          missingFields.length === 1
            ? missingFields[0] === 'startAt'
              ? 'An exact appointment start time is required for scheduling.'
              : 'A customer ID is required for scheduling.'
            : 'customerId and startAt are required for scheduling. Grouped bookings may provide segment startAt values instead.';

        return this.buildFailureResult({
          businessTimezone,
          error,
          errorCode: 'MISSING_REQUIRED_FIELDS',
          requestedStartAt,
          missingFields,
          extra: {
            appointmentDate:
              this.support.extractText(args.appointmentDate) || null,
            appointmentTime:
              this.support.extractText(args.appointmentTime) || null,
          },
        });
      }

      const serviceIdOrIds =
        providerSegments.length > 0
          ? providerSegments.map((segment) => segment.serviceId)
          : args.serviceIds || args.serviceId;
      if (!serviceIdOrIds) {
        return this.buildFailureResult({
          businessTimezone,
          error: 'Either serviceId or serviceIds is required',
          errorCode: 'MISSING_SERVICE',
          requestedStartAt,
        });
      }
      const selectedServiceIds = Array.isArray(serviceIdOrIds)
        ? serviceIdOrIds
        : [serviceIdOrIds];
      this.logger.log(
        `schedule_booking received ${selectedServiceIds.length} service(s)`,
      );

      const customer = await this.customerModel
        .findOne({ _id: effectiveCustomerId, business: businessId })
        .lean()
        .exec();
      if (!customer) {
        return this.buildFailureResult({
          businessTimezone,
          error: 'Customer not found for this business',
          errorCode: 'CUSTOMER_NOT_FOUND',
          requestedStartAt,
          requestedServiceIds: selectedServiceIds,
        });
      }

      const missingIdentityFields =
        this.support.getMissingIdentityFields(customer);
      if (missingIdentityFields.length > 0) {
        return this.buildFailureResult({
          businessTimezone,
          error: `Customer identity is incomplete. Collect ${missingIdentityFields.join(' and ')} with update_customer_identity before scheduling.`,
          errorCode: 'MISSING_IDENTITY',
          requestedStartAt,
          requestedServiceIds: selectedServiceIds,
          missingIdentityFields,
          identityComplete: false,
        });
      }

      const pricing = await this.support.summarizeRequestedServices(
        selectedServiceIds,
        businessId,
      );
      const resolvedProviderId =
        providerSegments.length > 0
          ? providerSegments[0].providerId
          : await this.support.resolveDefaultProviderId(
              normalizedArgs.providerId,
              businessId,
              selectedServiceIds,
              requestedStartAt,
              businessTimezone,
            );

      const aiSettings =
        await this.businessesService.getOrCreateAISettings(businessId);
      const askForPaymentBeforeConfirm =
        aiSettings.askForPaymentBeforeConfirm === true;
      const savedCard = this.support.extractSavedCard(customer);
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
                data: this.buildResponseData({
                  businessTimezone,
                  requestedStartAt: new Date(requestedStartAt).toISOString(),
                  requestedServiceIds: selectedServiceIds,
                  requestedServices: pricing.services,
                  bookingCreated: false,
                  status: 'payment_confirmation_required',
                  paymentRequired: true,
                  paymentFlow: 'saved_card_confirmation_required',
                  requiresSavedCardConfirmation: true,
                  amount: pricing.totalAmount,
                  currency: pricing.currency,
                  multiService: pricing.services.length > 1,
                  savedCard: {
                    brand: savedCard.brand,
                    last4: savedCard.last4,
                  },
                  message:
                    'A saved card is available for this customer. Ask for approval before charging it.',
                }),
              };
            }
          }
        }
      }

      let squareBookingId: string | undefined;
      let squareSlotId: string | undefined;

      if (
        business.calendar_provider === 'square' &&
        providerSegments.length > 0
      ) {
        return this.buildFailureResult({
          businessTimezone,
          error:
            'Grouped multi-provider booking is not supported for Square calendar yet.',
          errorCode: 'SQUARE_GROUPED_UNSUPPORTED',
          requestedStartAt,
          requestedServiceIds: selectedServiceIds,
          requestedServices: pricing.services,
        });
      }

      if (business.calendar_provider === 'square') {
        const squareResult = await this.support.createSquareBooking(
          normalizedArgs,
          businessId,
          business,
          serviceIdOrIds,
        );
        if (!squareResult.success) {
          return this.buildFailureResult({
            businessTimezone,
            error: squareResult.error || 'Failed to create Square booking',
            errorCode: 'SQUARE_BOOKING_FAILED',
            requestedStartAt,
            requestedServiceIds: selectedServiceIds,
            requestedServices: pricing.services,
          });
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
          customerId: effectiveCustomerId,
        });
      }

      const createDto: CreateBookingDto = {
        customer: effectiveCustomerId,
        provider: resolvedProviderId || 'any',
        startAt: new Date(requestedStartAt),
        source: 'ai',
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
      const providerNameLookup = await this.support.buildProviderNameLookup(
        businessId,
        effectiveCustomerId,
      );
      const bookingSummary = this.support.buildBookingSummaryData(
        bookings,
        pricing.services,
        squareBookingId,
        providerNameLookup,
        businessTimezone,
      );
      const confirmedPresentation =
        this.support.buildBookingActionPresentationData(bookingSummary, {
          action: 'confirmed',
          paymentRequired: false,
          paymentFlow: 'not_required',
          paymentStatus: 'due_at_appointment',
        });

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
          effectiveCustomerId,
          businessId,
        );

        return {
          success: true,
          data: this.buildResponseData({
            businessTimezone,
            requestedStartAt,
            requestedServiceIds: bookingSummary.requestedServiceIds,
            requestedServices: pricing.services,
            bookingCreated: true,
            status: 'confirmed',
            paymentRequired: false,
            paymentFlow: 'not_required',
            bookingSummary,
            presentation: confirmedPresentation,
            bookingRows: bookingSummary.bookings.map((booking) => ({
              ...booking,
              status: 'confirmed',
            })),
            message,
          }),
        };
      };

      if (!askForPaymentBeforeConfirm) {
        return confirmBookingsWithoutPayment();
      }

      if (!stripeReadyForUpfrontPayment || !stripeAccountId) {
        return confirmBookingsWithoutPayment(paymentBypassMessage);
      }

      const stripeCustomerId =
        await this.support.ensureStripeCustomerForBooking(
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
          const paymentRecords = await this.support.findOrCreatePendingPayments(
            bookings,
            effectiveCustomerId,
            businessId,
          );

          for (let index = 0; index < bookings.length; index++) {
            const b = bookings[index];
            const pay = paymentRecords[index];
            const amountCents = Math.max(
              50,
              Math.round((pay.amount || 0) * 100),
            );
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
            effectiveCustomerId,
            businessId,
          );

          return {
            success: true,
            data: this.buildResponseData({
              businessTimezone,
              requestedStartAt,
              requestedServiceIds: bookingSummary.requestedServiceIds,
              requestedServices: pricing.services,
              bookingCreated: true,
              status: 'confirmed',
              paymentRequired: false,
              paymentFlow: 'saved_card_charged',
              bookingSummary,
              presentation: this.support.buildBookingActionPresentationData(
                bookingSummary,
                {
                  action: 'confirmed',
                  paymentRequired: false,
                  paymentFlow: 'saved_card_charged',
                  paymentStatus: 'paid',
                  chargedSavedCard: true,
                },
              ),
              bookingRows: bookingSummary.bookings.map((booking) => ({
                ...booking,
                status: 'confirmed',
                paymentStatus: 'paid',
              })),
              chargedSavedCard: true,
              paymentStatus: 'paid',
              savedCard: {
                brand: savedCard.brand,
                last4: savedCard.last4,
              },
            }),
          };
        } catch (error) {
          const fallback = await this.support.createPaymentLinksForBookings({
            bookings,
            businessId,
            customerId: effectiveCustomerId,
            stripeAccountId,
            stripeCustomerId,
          });

          return {
            success: true,
            data: this.buildResponseData({
              businessTimezone,
              requestedStartAt,
              requestedServiceIds: bookingSummary.requestedServiceIds,
              requestedServices: pricing.services,
              bookingCreated: true,
              status: 'pending_payment',
              paymentRequired: true,
              paymentFlow: 'checkout_link_fallback',
              bookingSummary,
              presentation: this.support.buildBookingActionPresentationData(
                bookingSummary,
                {
                  action: 'pending_payment',
                  paymentRequired: true,
                  paymentFlow: 'checkout_link_fallback',
                  paymentLink: fallback.paymentLinks[0]?.paymentLink ?? null,
                },
              ),
              paymentLink: fallback.paymentLinks[0]?.paymentLink,
              paymentLinks: fallback.paymentLinks,
              chargedSavedCard: false,
              extra: {
                savedCardChargeFailed: true,
                savedCardChargeError:
                  error instanceof Error
                    ? error.message
                    : 'Saved card charge failed',
              },
            }),
          };
        }
      }

      const checkout = await this.support.createPaymentLinksForBookings({
        bookings,
        businessId,
        customerId: effectiveCustomerId,
        stripeAccountId,
        stripeCustomerId,
      });

      return {
        success: true,
        data: this.buildResponseData({
          businessTimezone,
          requestedStartAt,
          requestedServiceIds: bookingSummary.requestedServiceIds,
          requestedServices: pricing.services,
          bookingCreated: true,
          status: 'pending_payment',
          paymentRequired: true,
          paymentFlow: 'checkout_link',
          bookingSummary,
          presentation: this.support.buildBookingActionPresentationData(
            bookingSummary,
            {
              action: 'pending_payment',
              paymentRequired: true,
              paymentFlow: 'checkout_link',
              paymentLink: checkout.paymentLinks[0]?.paymentLink ?? null,
            },
          ),
          paymentLink: checkout.paymentLinks[0]?.paymentLink,
          paymentLinks: checkout.paymentLinks,
        }),
      };
    } catch (error) {
      this.logger.error('Booking operation failed', error);
      return this.buildFailureResult({
        businessTimezone: 'UTC',
        error:
          error instanceof Error ? error.message : 'Booking operation failed',
        errorCode: 'BOOKING_OPERATION_FAILED',
      });
    }
  }
}
