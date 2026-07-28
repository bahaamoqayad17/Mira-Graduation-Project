import { Injectable, Logger } from '@nestjs/common';
import { Types } from 'mongoose';
import { BookingsService } from '../../../bookings/bookings.service';
import {
  IToolHandler,
  ToolDefinition,
  ToolResult,
} from '../interfaces/tool.interface';
import { ToolContext } from '../interfaces/tool-context.interface';
import { ContextService } from '../../context/context.service';
import { BookingToolSupportService } from './booking-tool-support.service';

@Injectable()
export class GetCustomerBookingsTool implements IToolHandler {
  private readonly logger = new Logger(GetCustomerBookingsTool.name);

  name = 'get_customer_bookings';
  definition: ToolDefinition = {
    type: 'function',
    function: {
      name: 'get_customer_bookings',
      description:
        'Fetch the customer booking list for lookup, selection, reschedule, or cancellation flows.',
      parameters: {
        type: 'object',
        properties: {
          customerId: {
            type: 'string',
            description: 'Customer ID. Usually inferred from runtime context.',
          },
          upcomingOnly: {
            type: 'boolean',
            description:
              'When true, focus on current and upcoming bookings for the guest.',
          },
          status: {
            type: 'string',
            enum: [
              'pending',
              'confirmed',
              'in_progress',
              'completed',
              'cancelled',
              'no_show',
            ],
            description: 'Optional booking status filter.',
          },
        },
      },
    },
  };

  constructor(
    private readonly bookingsService: BookingsService,
    private readonly contextService: ContextService,
    private readonly support: BookingToolSupportService,
  ) {}

  async execute(args: any, context: ToolContext): Promise<ToolResult> {
    try {
      const businessId = new Types.ObjectId(context.businessId);

      if (
        (!args.customerId || !this.support.isValidObjectIdString(args.customerId)) &&
        context.customerId
      ) {
        args = { ...args, customerId: context.customerId.toString() };
      }
      if (!args.customerId || !this.support.isValidObjectIdString(args.customerId)) {
        return {
          success: false,
          error: 'A valid customerId is required',
        };
      }

      let allBookings = await this.bookingsService.getCustomerBookings(
        args.customerId,
        businessId.toString(),
      );

      if (allBookings.length === 0) {
        const businessBookings = await this.bookingsService.findAll(businessId);
        allBookings = businessBookings.filter(
          (b) => this.support.extractObjectIdString(b.customer) === args.customerId,
        );
      }

      const requestedStatus =
        typeof args.status === 'string' ? args.status.trim().toLowerCase() : '';
      if (requestedStatus) {
        allBookings = allBookings.filter(
          (booking) => String(booking.status).toLowerCase() === requestedStatus,
        );
      }

      if (args.upcomingOnly === true) {
        const now = Date.now();
        allBookings = allBookings.filter((booking) => {
          const startAtMs = new Date(booking.startAt).getTime();
          return (
            startAtMs >= now &&
            !['cancelled', 'completed', 'no_show'].includes(
              String(booking.status).toLowerCase(),
            )
          );
        });
      }

      allBookings = allBookings.sort(
        (left, right) =>
          new Date(left.startAt).getTime() - new Date(right.startAt).getTime(),
      );

      const customerObjectId =
        typeof args.customerId === 'string' && Types.ObjectId.isValid(args.customerId)
          ? new Types.ObjectId(args.customerId)
          : undefined;
      const baseContext = await this.contextService.buildContext(
        businessId,
        customerObjectId,
      );
      const serviceNameById = new Map(
        (baseContext.services ?? []).map((service) => [service._id, service.name]),
      );
      const providerNameLookup = await this.support.buildProviderNameLookup(
        businessId,
        args.customerId,
      );

      const bookings = allBookings.map((b) => {
        const serviceId = this.support.extractObjectIdString(b.service) ?? '';
        const providerId = this.support.extractObjectIdString(b.provider) ?? '';
        const displayFields = this.support.buildBookingDisplayFields(
          b.startAt,
          b.endAt,
          baseContext.business?.timezone,
        );
        return {
          _id: b._id.toString(),
          service: serviceId,
          serviceName: serviceId ? serviceNameById.get(serviceId) : undefined,
          provider: providerId || undefined,
          providerName: providerId
            ? providerNameLookup.get(providerId)
            : undefined,
          startAt: b.startAt.toISOString(),
          endAt: b.endAt.toISOString(),
          ...displayFields,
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
    } catch (error) {
      this.logger.error('Get customer bookings operation failed', error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Booking operation failed',
      };
    }
  }
}
