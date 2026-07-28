import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Waitlist,
  WaitlistDocument,
} from '../../../bookings/schemas/waitlist.schema';
import {
  IToolHandler,
  ToolDefinition,
  ToolResult,
} from '../interfaces/tool.interface';
import { ToolContext } from '../interfaces/tool-context.interface';

@Injectable()
export class WaitlistTool implements IToolHandler {
  name = 'waitlist_management';
  definition: ToolDefinition = {
    type: 'function',
    function: {
      name: 'waitlist_management',
      description: 'Add to waitlist when date/time unavailable, or get_status.',
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['add', 'get_status'],
            description: 'Action',
          },
          customerId: { type: 'string', description: 'Required' },
          serviceId: { type: 'string', description: 'Required for add' },
          preferredDate: {
            type: 'string',
            description: 'YYYY-MM-DD or ISO. For add',
          },
          preferredTimeRanges: {
            type: 'array',
            items: { type: 'string' },
            description: 'e.g. morning, 09:00-12:00',
          },
          providerId: { type: 'string', description: 'For add' },
          note: { type: 'string', description: 'For add' },
          status: {
            type: 'string',
            enum: ['waiting', 'notified', 'booked', 'expired'],
            description: 'Filter get_status',
          },
        },
        required: ['action', 'customerId'],
      },
    },
  };

  constructor(
    @InjectModel(Waitlist.name) private waitlistModel: Model<WaitlistDocument>,
  ) {}

  async execute(args: any, context: ToolContext): Promise<ToolResult> {
    try {
      const businessId = new Types.ObjectId(context.businessId);

      switch (args.action) {
        case 'add': {
          if (!args.serviceId) {
            return {
              success: false,
              error: 'serviceId is required for adding to waitlist',
            };
          }

          const waitlist = new this.waitlistModel({
            business: businessId,
            customer: new Types.ObjectId(args.customerId),
            service: new Types.ObjectId(args.serviceId),
            provider: args.providerId
              ? new Types.ObjectId(args.providerId)
              : undefined,
            preferredDate: args.preferredDate
              ? new Date(args.preferredDate)
              : undefined,
            preferredTimeRanges: args.preferredTimeRanges || [],
            note: args.note,
            status: 'waiting',
          });

          const saved = await waitlist.save();

          return {
            success: true,
            data: {
              _id: saved._id.toString(),
              customerId: saved.customer.toString(),
              serviceId: saved.service.toString(),
              preferredDate: saved.preferredDate?.toISOString(),
              preferredTimeRanges: saved.preferredTimeRanges,
              status: saved.status,
              createdAt: new Date().toISOString(),
            },
          };
        }

        case 'get_status': {
          const query: any = {
            business: businessId,
            customer: new Types.ObjectId(args.customerId),
          };

          if (args.status) {
            query.status = args.status;
          }

          const waitlistEntries = await this.waitlistModel
            .find(query)
            .populate('service', 'name price durationMins')
            .populate({
              path: 'provider',
              select: 'providerDisplayName user',
              populate: { path: 'user', select: 'name email' },
            })
            .sort({ createdAt: 1 })
            .lean()
            .exec();

          return {
            success: true,
            data: {
              entries: waitlistEntries.map((entry) => ({
                _id: entry._id.toString(),
                service: {
                  _id: (entry.service as any)._id.toString(),
                  name: (entry.service as any).name,
                  price: (entry.service as any).price,
                  durationMins: (entry.service as any).durationMins,
                },
                preferredDate: entry.preferredDate?.toISOString(),
                preferredTimeRanges: entry.preferredTimeRanges,
                status: entry.status,
                createdAt: (entry as any).createdAt
                  ? new Date((entry as any).createdAt).toISOString()
                  : new Date().toISOString(),
              })),
            },
          };
        }

        default:
          return {
            success: false,
            error: `Unknown action: ${args.action}`,
          };
      }
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Waitlist operation failed',
      };
    }
  }
}
