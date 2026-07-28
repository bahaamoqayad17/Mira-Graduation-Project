import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BookingsService } from '../../../bookings/bookings.service';
import { UpdateBookingDto } from '../../../bookings/dto/update-booking.dto';
import {
  Booking,
  BookingDocument,
} from '../../../bookings/schemas/booking.schema';
import { BusinessesService } from '../../../businesses/businesses.service';
import {
  IToolHandler,
  ToolDefinition,
  ToolResult,
} from '../interfaces/tool.interface';
import { ToolContext } from '../interfaces/tool-context.interface';
import { BookingToolSupportService } from './booking-tool-support.service';

@Injectable()
export class CancelBookingTool implements IToolHandler {
  private readonly logger = new Logger(CancelBookingTool.name);

  name = 'cancel_booking';
  definition: ToolDefinition = {
    type: 'function',
    function: {
      name: 'cancel_booking',
      description:
        'Cancel an existing booking once the target booking is clearly identified.',
      parameters: {
        type: 'object',
        properties: {
          customerId: {
            type: 'string',
            description: 'Customer ID. Usually inferred from runtime context.',
          },
          bookingId: {
            type: 'string',
            description: 'The exact booking to cancel.',
          },
          reason: {
            type: 'string',
            description: 'Optional cancellation reason.',
          },
        },
        required: ['bookingId'],
      },
    },
  };

  constructor(
    private readonly bookingsService: BookingsService,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    private readonly businessesService: BusinessesService,
    private readonly support: BookingToolSupportService,
  ) {}

  async execute(args: any, context: ToolContext): Promise<ToolResult> {
    try {
      const businessId = new Types.ObjectId(context.businessId);
      const business = await this.businessesService.findOne(businessId);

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
      const oldServiceId = this.support.extractObjectIdString(booking.service);
      const oldProviderId = this.support.extractObjectIdString(
        booking.provider,
      );
      const effectiveCustomerId =
        args.customerId || context.customerId?.toString();

      if (business.calendar_provider === 'square' && booking.squareBookingId) {
        const squareResult = await this.support.cancelSquareBooking(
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

      const requestedServices = oldServiceId
        ? (
            await this.support.summarizeRequestedServices([oldServiceId], businessId)
          ).services
        : [];
      const providerNameLookup = await this.support.buildProviderNameLookup(
        businessId,
        effectiveCustomerId,
      );
      const bookingSummary = this.support.buildBookingSummaryData(
        [cancelled],
        requestedServices,
        cancelled.squareBookingId || booking.squareBookingId,
        providerNameLookup,
        this.support.extractText(business?.timezone),
      );
      const presentation = this.support.buildBookingActionPresentationData(
        bookingSummary,
        {
          action: 'cancelled',
          paymentRequired: false,
          paymentFlow: 'not_required',
        },
      );

      if (booking.squareBookingId) {
        await this.bookingModel.updateOne(
          { _id: cancelled._id },
          { $set: { syncStatus: 'in_sync', lastSyncedAt: new Date() } },
        );
      }

      if (oldServiceId) {
        await this.support.tryAutoBookWaitlistForOpenedSlot({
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
          presentation,
          _id: cancelled._id.toString(),
          status: cancelled.status,
          bookingSummary,
        },
      };
    } catch (error) {
      this.logger.error('Cancel booking operation failed', error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Booking operation failed',
      };
    }
  }
}
