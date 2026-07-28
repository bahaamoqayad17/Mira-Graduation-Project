import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BookingsService } from '../../../bookings/bookings.service';
import { UpdateBookingDto } from '../../../bookings/dto/update-booking.dto';
import { Booking, BookingDocument } from '../../../bookings/schemas/booking.schema';
import { BusinessesService } from '../../../businesses/businesses.service';
import {
  IToolHandler,
  ToolDefinition,
  ToolResult,
} from '../interfaces/tool.interface';
import { ToolContext } from '../interfaces/tool-context.interface';
import { BookingToolSupportService } from './booking-tool-support.service';

@Injectable()
export class RescheduleBookingTool implements IToolHandler {
  private readonly logger = new Logger(RescheduleBookingTool.name);

  name = 'reschedule_booking';
  definition: ToolDefinition = {
    type: 'function',
    function: {
      name: 'reschedule_booking',
      description:
        'Move an existing booking to a new exact time once the target booking is clearly identified.',
      parameters: {
        type: 'object',
        properties: {
          customerId: {
            type: 'string',
            description: 'Customer ID. Usually inferred from runtime context.',
          },
          bookingId: {
            type: 'string',
            description: 'The exact booking to reschedule.',
          },
          newStartAt: {
            type: 'string',
            description: 'ISO 8601 new booking start time.',
          },
        },
        required: ['bookingId', 'newStartAt'],
      },
    },
  };

  constructor(
    private readonly bookingsService: BookingsService,
    @InjectModel(Booking.name) private readonly bookingModel: Model<BookingDocument>,
    private readonly businessesService: BusinessesService,
    private readonly support: BookingToolSupportService,
  ) {}

  async execute(args: any, context: ToolContext): Promise<ToolResult> {
    try {
      const businessId = new Types.ObjectId(context.businessId);
      const business = await this.businessesService.findOne(businessId);

      if (!args.bookingId || !args.newStartAt) {
        return {
          success: false,
          error: 'bookingId and newStartAt are required for rescheduling',
        };
      }

      const booking = await this.bookingsService.findOne(
        args.bookingId,
        businessId,
      );
      const oldStartAt = new Date(booking.startAt);
      const oldEndAt = new Date(booking.endAt);
      const oldServiceId = this.support.extractObjectIdString(booking.service);
      const oldProviderId = this.support.extractObjectIdString(booking.provider);
      const effectiveCustomerId =
        args.customerId || context.customerId?.toString();

      if (business.calendar_provider === 'square' && booking.squareBookingId) {
        const squareResult = await this.support.updateSquareBooking(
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
        [updated],
        requestedServices,
        updated.squareBookingId || booking.squareBookingId,
        providerNameLookup,
        this.support.extractText(business?.timezone),
      );
      const presentation = this.support.buildBookingActionPresentationData(
        bookingSummary,
        {
          action: 'rescheduled',
          paymentRequired: false,
          paymentFlow: 'not_required',
          paymentStatus: 'due_at_appointment',
        },
      );

      if (booking.squareBookingId) {
        await this.bookingModel.updateOne(
          { _id: updated._id },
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
          reason: 'rescheduled',
        });
      }

      return {
        success: true,
        data: {
          presentation,
          _id: updated._id.toString(),
          startAt: updated.startAt.toISOString(),
          endAt: updated.endAt.toISOString(),
          status: updated.status,
          bookingSummary,
        },
      };
    } catch (error) {
      this.logger.error('Reschedule booking operation failed', error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Booking operation failed',
      };
    }
  }
}
