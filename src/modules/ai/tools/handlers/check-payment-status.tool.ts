import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Payment,
  PaymentDocument,
} from '../../../payments/schemas/payment.schema';
import {
  Booking,
  BookingDocument,
} from '../../../bookings/schemas/booking.schema';
import { PaymentsService } from '../../../payments/payments.service';
import { BookingsService } from '../../../bookings/bookings.service';
import { StripeService } from '../../../../integrations/stripe/stripe.service';
import { BusinessesService } from '../../../businesses/businesses.service';
import { MiraDemoLimitService } from '../../../businesses/mira-demo-limit.service';
import {
  IToolHandler,
  ToolDefinition,
  ToolResult,
} from '../interfaces/tool.interface';
import { ToolContext } from '../interfaces/tool-context.interface';

@Injectable()
export class CheckPaymentStatusTool implements IToolHandler {
  name = 'check_payment_status';
  definition: ToolDefinition = {
    type: 'function',
    function: {
      name: 'check_payment_status',
      description:
        'Check if booking is paid. Call when customer says paid. Sets booking confirmed if paid. Returns paid: true/false.',
      parameters: {
        type: 'object',
        properties: {
          bookingId: {
            type: 'string',
            description:
              'Pending booking ID. If unsure: use get_customer_bookings first.',
          },
        },
        required: ['bookingId'],
      },
    },
  };

  constructor(
    @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
    @InjectModel(Booking.name) private bookingModel: Model<BookingDocument>,
    private paymentsService: PaymentsService,
    private bookingsService: BookingsService,
    private stripeService: StripeService,
    private businessesService: BusinessesService,
    private miraDemoLimitService: MiraDemoLimitService,
  ) {}

  async execute(
    args: { bookingId: string },
    context: ToolContext,
  ): Promise<ToolResult> {
    try {
      if (!args.bookingId) {
        return { success: false, error: 'bookingId is required' };
      }

      const businessId = new Types.ObjectId(context.businessId);
      const business = await this.businessesService.findOne(businessId);
      const stripeAccountId = business?.stripeConnectAccountId?.trim();

      const payment = await this.paymentModel
        .findOne({ booking: args.bookingId, business: businessId })
        .lean()
        .exec();

      if (!payment) {
        return {
          success: true,
          data: {
            paid: false,
            reason:
              'No payment record found for this booking. Send the payment link first with send_payment_link.',
          },
        };
      }

      if (payment.status === 'succeeded') {
        // Ensure booking is confirmed
        const booking = await this.bookingModel
          .findOne({ _id: args.bookingId, business: businessId })
          .exec();
        if (booking && booking.status !== 'confirmed') {
          await this.miraDemoLimitService.assertCanConfirmBooking({
            businessId,
            customerId: booking.customer,
          });
          await this.bookingsService.update(
            args.bookingId,
            { status: 'confirmed', paymentStatus: 'paid' },
            businessId,
          );
        }
        return {
          success: true,
          data: {
            paid: true,
            bookingStatus: 'confirmed',
            message: 'Payment was already confirmed. The booking is confirmed.',
          },
        };
      }

      const stripe = payment.stripe as
        | { checkoutSessionId?: string }
        | undefined;
      if (stripe?.checkoutSessionId) {
        const session = await this.stripeService.retrieveCheckoutSession(
          stripe.checkoutSessionId,
          stripeAccountId,
        );
        if (session.payment_status === 'paid') {
          const booking = await this.bookingModel
            .findOne({ _id: args.bookingId, business: businessId })
            .select('customer')
            .lean()
            .exec();
          if (!booking?.customer) {
            return {
              success: false,
              error: 'Booking not found for this payment record',
            };
          }

          await this.miraDemoLimitService.assertCanConfirmBooking({
            businessId,
            customerId: booking.customer,
          });

          await this.paymentsService.update(
            (payment as { _id: { toString: () => string } })._id.toString(),
            { status: 'succeeded' },
            businessId,
          );
          await this.bookingsService.update(
            args.bookingId,
            { status: 'confirmed', paymentStatus: 'paid' },
            businessId,
          );
          return {
            success: true,
            data: {
              paid: true,
              bookingStatus: 'confirmed',
              message: 'Payment verified. The booking is now confirmed.',
            },
          };
        }
      }

      return {
        success: true,
        data: {
          paid: false,
          paymentStatus: payment.status,
          message:
            'Payment not yet received. Ask the customer to complete payment at the link you sent, or to try again.',
        },
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to check payment status',
      };
    }
  }
}
