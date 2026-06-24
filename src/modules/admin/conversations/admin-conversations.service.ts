import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import {
  AUDIT_SOURCES,
} from '../../../shared/constants/audit.constants';
import { AuditLogsService } from '../../../shared/services/audit-logs.service';
import {
  Conversation,
  ConversationDocument,
} from '../../conversations/schemas/conversation.schema';
import { Message, MessageDocument } from '../../messages/schemas/message.schema';
import {
  Business,
  BusinessDocument,
} from '../../businesses/schemas/business.schema';
import { Customer, CustomerDocument } from '../../customers/schemas/customer.schema';
import {
  Booking,
  BookingDocument,
} from '../../bookings/schemas/booking.schema';
import {
  SupportTicket,
  SupportTicketDocument,
} from '../../support-tickets/schemas/support-ticket.schema';
import { User, UserDocument } from '../../users/schemas/user.schema';
import { SupportTicketsService } from '../../support-tickets/support-tickets.service';
import {
  buildAdminPagination,
  normalizeAdminDateRange,
  normalizeAdminSortDirection,
} from '../common/utils';
import {
  AdminConversationDetailResponseDto,
  AdminConversationSupportTicketDto,
  AdminConversationsListResponseDto,
  AdminConversationsQueryDto,
} from './dto';

@Injectable()
export class AdminConversationsService {
  constructor(
    @InjectModel(Conversation.name)
    private readonly conversationModel: Model<ConversationDocument>,
    @InjectModel(Message.name)
    private readonly messageModel: Model<MessageDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    @InjectModel(SupportTicket.name)
    private readonly supportTicketModel: Model<SupportTicketDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    private readonly supportTicketsService: SupportTicketsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(
    query: AdminConversationsQueryDto,
  ): Promise<AdminConversationsListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'lastMessageAt';
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    const match: Record<string, unknown> = {};
    if (query.businessId) {
      match.business = this.toObjectIdOrThrow(query.businessId, 'businessId');
    }
    if (query.customerId) {
      match.customer = this.toObjectIdOrThrow(query.customerId, 'customerId');
    }
    if (query.channel) {
      match.channel = query.channel;
    }
    if (query.status) {
      match.status = query.status;
    }
    if (query.reviewStatus) {
      match['adminReview.status'] = query.reviewStatus;
    }

    const regex = query.search?.trim()
      ? new RegExp(this.escapeRegex(query.search.trim()), 'i')
      : null;

    const pipeline: PipelineStage[] = [
      { $match: match as any },
      {
        $lookup: {
          from: 'businesses',
          localField: 'business',
          foreignField: '_id',
          as: 'businessDoc',
        },
      },
      {
        $lookup: {
          from: 'customers',
          localField: 'customer',
          foreignField: '_id',
          as: 'customerDoc',
        },
      },
      {
        $lookup: {
          from: 'messages',
          let: { conversationId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$conversation', '$$conversationId'] },
              },
            },
            {
              $sort: { createdAt: 1, _id: 1 },
            },
            {
              $group: {
                _id: null,
                aiCostUsd: { $sum: { $ifNull: ['$aiUsage.estimatedCostUsd', 0] } },
                aiTotalTokens: { $sum: { $ifNull: ['$aiUsage.totalTokens', 0] } },
                messageCount: { $sum: 1 },
                lastIntent: { $last: '$meta.intent' },
              },
            },
          ],
          as: 'messageStats',
        },
      },
      {
        $lookup: {
          from: 'supporttickets',
          let: { conversationId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$conversation', '$$conversationId'] },
              },
            },
            {
              $group: {
                _id: null,
                supportTicketCount: { $sum: 1 },
              },
            },
          ],
          as: 'supportStats',
        },
      },
      {
        $lookup: {
          from: 'bookings',
          let: { businessId: '$business', customerId: '$customer' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$business', '$$businessId'] },
                    { $eq: ['$customer', '$$customerId'] },
                  ],
                },
              },
            },
            {
              $group: {
                _id: null,
                bookingCount: { $sum: 1 },
              },
            },
          ],
          as: 'bookingStats',
        },
      },
      {
        $addFields: {
          businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
          messageStats: { $arrayElemAt: ['$messageStats', 0] },
          supportStats: { $arrayElemAt: ['$supportStats', 0] },
          bookingStats: { $arrayElemAt: ['$bookingStats', 0] },
          reviewStatus: {
            $ifNull: ['$adminReview.status', 'unreviewed'],
          },
          aiCostUsd: { $ifNull: ['$messageStats.aiCostUsd', 0] },
          aiTotalTokens: { $ifNull: ['$messageStats.aiTotalTokens', 0] },
          messageCount: { $ifNull: ['$messageStats.messageCount', 0] },
          intentEstimate: '$messageStats.lastIntent',
          escalated: {
            $gt: [{ $ifNull: ['$supportStats.supportTicketCount', 0] }, 0],
          },
          bookingCreated: {
            $gt: [{ $ifNull: ['$bookingStats.bookingCount', 0] }, 0],
          },
          aiResolvedEstimate: { $eq: ['$status', 'resolved'] },
          lastActivityAt: { $ifNull: ['$lastMessageAt', '$createdAt'] },
        },
      },
    ];

    if (dateRange.from || dateRange.to) {
      const dateMatch: Record<string, unknown> = {};
      if (dateRange.from) {
        dateMatch.$gte = dateRange.from;
      }
      if (dateRange.to) {
        dateMatch.$lt = dateRange.to;
      }

      pipeline.push({
        $match: {
          lastActivityAt: dateMatch,
        } as any,
      });
    }

    if (regex) {
      pipeline.push({
        $match: {
          $or: [
            { lastMessagePreview: regex },
            { 'businessDoc.name': regex },
            { 'customerDoc.name': regex },
            { 'customerDoc.mobile_number': regex },
            { 'customerDoc.email': regex },
          ],
        } as any,
      });
    }

    if (typeof query.escalated === 'boolean') {
      pipeline.push({
        $match: {
          escalated: query.escalated,
        } as any,
      });
    }

    const countResult = await this.conversationModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countResult[0]?.total ?? 0);

    const rows = await this.conversationModel
      .aggregate([
        ...pipeline,
        { $sort: { [sortField]: sortDirection, _id: -1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: rows.map((row: any) => ({
        id: String(row._id),
        business: {
          id: row.businessDoc?._id ? String(row.businessDoc._id) : '',
          name: row.businessDoc?.name ?? 'Unknown business',
        },
        customer: {
          id: row.customerDoc?._id ? String(row.customerDoc._id) : '',
          name: row.customerDoc?.name ?? 'Unknown customer',
          mobile_number: row.customerDoc?.mobile_number ?? '',
          email: row.customerDoc?.email ?? null,
        },
        channel: row.channel,
        status: row.status,
        reviewStatus: row.reviewStatus,
        intentEstimate: row.intentEstimate ?? null,
        aiResolvedEstimate: row.aiResolvedEstimate === true,
        escalated: row.escalated === true,
        bookingCreated: row.bookingCreated === true,
        lastMessagePreview: row.lastMessagePreview ?? null,
        createdAt: this.toIsoOrNull(row.createdAt),
        lastActivityAt: this.toIsoOrNull(row.lastActivityAt),
        aiCostUsd: Number(row.aiCostUsd ?? 0),
        aiTotalTokens: Number(row.aiTotalTokens ?? 0),
        messageCount: Number(row.messageCount ?? 0),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async findOne(conversationId: string): Promise<AdminConversationDetailResponseDto> {
    const conversation = await this.requireConversation(conversationId);

    const [business, customer, messages, relatedBookings, relatedSupportTickets, reviewedByUser] =
      await Promise.all([
        this.businessModel.findById(conversation.business).lean().exec(),
        this.customerModel.findById(conversation.customer).lean().exec(),
        this.messageModel
          .find({ conversation: conversation._id })
          .sort({ createdAt: 1, _id: 1 })
          .lean()
          .exec(),
        this.bookingModel
          .find({
            business: conversation.business,
            customer: conversation.customer,
          })
          .sort({ startAt: -1, _id: -1 })
          .limit(5)
          .lean()
          .exec(),
        this.supportTicketModel
          .find({ conversation: conversation._id })
          .sort({ createdAt: -1, _id: -1 })
          .lean()
          .exec(),
        conversation.adminReview?.reviewedBy
          ? this.userModel.findById(conversation.adminReview.reviewedBy).lean().exec()
          : Promise.resolve(null),
      ]);

    const aiUsageSummary = this.aggregateAiUsage(messages as any[]);
    const latestBooking = relatedBookings[0];

    return {
      id: String(conversation._id),
      business: {
        id: business?._id ? String(business._id) : String(conversation.business),
        name: business?.name ?? 'Unknown business',
      },
      customer: {
        id: customer?._id ? String(customer._id) : String(conversation.customer),
        name: customer?.name ?? 'Unknown customer',
        mobile_number: customer?.mobile_number ?? '',
        email: customer?.email ?? null,
      },
      channel: conversation.channel,
      status: conversation.status,
      reviewStatus: conversation.adminReview?.status ?? 'unreviewed',
      reviewedAt: this.toIsoOrNull(conversation.adminReview?.reviewedAt),
      reviewedBy: reviewedByUser?._id ? String(reviewedByUser._id) : null,
      lastMessagePreview: conversation.lastMessagePreview ?? null,
      lastMessageAt: this.toIsoOrNull(conversation.lastMessageAt),
      createdAt: this.toIsoOrNull((conversation as any).createdAt),
      disable_ai_agent: conversation.disable_ai_agent === true,
      escalated: relatedSupportTickets.length > 0,
      relatedBooking: latestBooking
        ? {
            id: String(latestBooking._id),
            status: latestBooking.status,
            startAt: new Date(latestBooking.startAt).toISOString(),
            endAt: new Date(latestBooking.endAt).toISOString(),
            amount: Number(latestBooking.amount ?? 0),
            currency: latestBooking.currency ?? 'USD',
            paymentStatus: latestBooking.paymentStatus ?? 'unpaid',
          }
        : null,
      relatedSupportTickets: relatedSupportTickets.map((ticket: any) => ({
        id: String(ticket._id),
        title: ticket.title,
        severity: ticket.severity,
        status: ticket.status,
        createdAt: this.toIsoOrNull(ticket.createdAt) ?? new Date().toISOString(),
      })),
      internalNotes: (conversation.internalNotes ?? []).map((note: any) => ({
        note: note.note,
        createdBy: note.createdBy ? String(note.createdBy) : null,
        createdAt: this.toIsoOrNull(note.createdAt) ?? new Date().toISOString(),
      })),
      aiUsageSummary,
      aiUsageByMessage: messages.map((message: any) => ({
        id: String(message._id),
        direction: message.direction,
        content: message.content ?? null,
        senderKind: message.sender?.kind ?? null,
        createdAt: this.toIsoOrNull(message.createdAt),
        aiStartedAt: this.toIsoOrNull(message.aiUsage?.startedAt),
        aiFinishedAt: this.toIsoOrNull(message.aiUsage?.finishedAt),
        aiDurationMs:
          message.aiUsage?.durationMs != null
            ? Number(message.aiUsage.durationMs)
            : null,
        intent: message.meta?.intent ?? null,
        responseKind: message.meta?.responseKind ?? null,
        pathTier: message.meta?.pathTier ?? null,
        aiCostUsd: Number(message.aiUsage?.estimatedCostUsd ?? 0),
        aiTotalTokens: Number(message.aiUsage?.totalTokens ?? 0),
        modelCallCount: Number(message.aiUsage?.modelCallCount ?? 0),
        toolCallCount: Number(message.aiUsage?.toolCallCount ?? 0),
        calls: (message.aiUsage?.calls ?? []).map((call: any) => ({
          agent: call.agent ?? null,
          phase: call.phase ?? null,
          provider: call.provider ?? null,
          model: call.model ?? null,
          startedAt: this.toIsoOrNull(call.startedAt),
          finishedAt: this.toIsoOrNull(call.finishedAt),
          durationMs:
            call.durationMs != null ? Number(call.durationMs) : null,
          totalTokens: Number(call.totalTokens ?? 0),
          estimatedCostUsd: Number(call.estimatedCostUsd ?? 0),
          finishReason: call.finishReason ?? null,
          status: call.status ?? null,
          error: call.error ?? null,
        })),
      })),
      messages: messages.map((message: any) => ({
        id: String(message._id),
        direction: message.direction,
        senderKind: message.sender?.kind ?? null,
        senderLabel: message.sender?.label ?? null,
        content: message.content,
        createdAt: this.toIsoOrNull(message.createdAt),
        twilioStatus: message.twilio?.status ?? null,
        aiCostUsd: Number(message.aiUsage?.estimatedCostUsd ?? 0),
        aiTotalTokens: Number(message.aiUsage?.totalTokens ?? 0),
      })),
    };
  }

  async updateReviewStatus(
    conversationId: string,
    status: 'unreviewed' | 'reviewed' | 'needs_follow_up',
    userId?: string,
  ): Promise<AdminConversationDetailResponseDto> {
    const conversation = await this.requireConversation(conversationId);
    const update: Record<string, unknown> = {
      'adminReview.status': status,
      'adminReview.reviewedAt': new Date(),
    };

    if (userId && Types.ObjectId.isValid(userId)) {
      update['adminReview.reviewedBy'] = new Types.ObjectId(userId);
    }

    await this.conversationModel
      .updateOne({ _id: conversation._id }, { $set: update })
      .exec();

    this.auditLogsService.log({
      business: conversation.business,
      user: userId,
      actorType: userId ? 'user' : 'system',
      action: 'admin.conversation.review_status.updated',
      resource: 'conversation',
      resourceId: conversation._id,
      before: {
        reviewStatus: conversation.adminReview?.status ?? 'unreviewed',
        reviewedAt: conversation.adminReview?.reviewedAt ?? null,
        reviewedBy: conversation.adminReview?.reviewedBy ?? null,
      },
      after: {
        reviewStatus: status,
        reviewedAt: update['adminReview.reviewedAt'],
        reviewedBy: update['adminReview.reviewedBy'] ?? null,
      },
      source: AUDIT_SOURCES.api,
    });

    return this.findOne(conversationId);
  }

  async addNote(
    conversationId: string,
    note: string,
    userId?: string,
  ): Promise<AdminConversationDetailResponseDto> {
    const conversation = await this.requireConversation(conversationId);
    const trimmed = note.trim();
    if (!trimmed) {
      throw new BadRequestException('Note is required');
    }

    await this.conversationModel
      .updateOne(
        { _id: conversation._id },
        {
          $push: {
            internalNotes: {
              note: trimmed,
              createdBy:
                userId && Types.ObjectId.isValid(userId)
                  ? new Types.ObjectId(userId)
                  : undefined,
              createdAt: new Date(),
            },
          },
        },
      )
      .exec();

    this.auditLogsService.log({
      business: conversation.business,
      user: userId,
      actorType: userId ? 'user' : 'system',
      action: 'admin.conversation.note.added',
      resource: 'conversation',
      resourceId: conversation._id,
      before: {
        internalNoteCount: conversation.internalNotes?.length ?? 0,
      },
      after: {
        internalNoteCount: (conversation.internalNotes?.length ?? 0) + 1,
        notePreview: trimmed.slice(0, 200),
      },
      source: AUDIT_SOURCES.api,
    });

    return this.findOne(conversationId);
  }

  async createSupportTicketFromConversation(
    conversationId: string,
    dto: AdminConversationSupportTicketDto,
    userId?: string,
  ): Promise<AdminConversationDetailResponseDto> {
    const conversation = await this.requireConversation(conversationId);
    if (!userId || !Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Valid admin user is required');
    }

    const business = await this.businessModel.findById(conversation.business).lean().exec();
    const customer = await this.customerModel.findById(conversation.customer).lean().exec();
    const recentMessages = await this.messageModel
      .find({ conversation: conversation._id })
      .sort({ createdAt: -1, _id: -1 })
      .limit(3)
      .lean()
      .exec();

    const title =
      dto.title?.trim() ||
      `Admin escalation: ${customer?.name ?? 'Customer'} conversation`;
    const description =
      dto.description?.trim() ||
      `Admin escalated conversation ${conversation._id.toString()} for ${customer?.name ?? 'customer'}.\n\nRecent context:\n${recentMessages
        .reverse()
        .map((message) => `${message.direction}: ${message.content}`)
        .join('\n')}`;

    const createdTicket = await this.supportTicketsService.createSupportTicket(
      {
        customer: String(conversation.customer),
        conversation: String(conversation._id),
        reportedByType: 'internal',
        title,
        description,
        issueType: dto.issueType ?? 'other',
        severity: dto.severity ?? 'medium',
        tags: dto.tags ?? ['admin', 'conversation'],
        sourcePage: 'admin/conversations',
        context: {
          conversationId: String(conversation._id),
          businessId: String(conversation.business),
          businessName: business?.name ?? null,
          customerId: String(conversation.customer),
          customerName: customer?.name ?? null,
          lastMessageAt: conversation.lastMessageAt ?? null,
          reviewStatus: conversation.adminReview?.status ?? 'unreviewed',
        },
      },
      [],
      {
        businessId: this.toObjectIdOrThrow(String(conversation.business), 'businessId'),
        userId: this.toObjectIdOrThrow(userId, 'userId'),
        defaultSenderType: 'internal',
      },
    );

    this.auditLogsService.log({
      business: conversation.business,
      user: userId,
      actorType: 'user',
      action: 'admin.conversation.support_ticket.created',
      resource: 'conversation',
      resourceId: conversation._id,
      after: {
        supportTicketId: createdTicket?._id ?? null,
        severity: dto.severity ?? 'medium',
        issueType: dto.issueType ?? 'other',
      },
      source: AUDIT_SOURCES.api,
    });

    return this.findOne(conversationId);
  }

  private aggregateAiUsage(messages: Array<Record<string, any>>) {
    const toolNames = new Set<string>();
    const models = new Set<string>();
    let totalAiCostUsd = 0;
    let totalAiTokens = 0;
    let modelCallCount = 0;
    let toolCallCount = 0;
    let failedAiCalls = 0;
    let fallbackResponses = 0;

    for (const message of messages) {
      totalAiCostUsd += Number(message.aiUsage?.estimatedCostUsd ?? 0);
      totalAiTokens += Number(message.aiUsage?.totalTokens ?? 0);
      modelCallCount += Number(message.aiUsage?.modelCallCount ?? 0);
      toolCallCount += Number(message.aiUsage?.toolCallCount ?? 0);

      if (message.aiUsage?.status === 'failed' || message.aiUsage?.status === 'partial') {
        fallbackResponses += 1;
      }

      for (const toolName of message.aiUsage?.toolNames ?? []) {
        if (toolName) {
          toolNames.add(toolName);
        }
      }

      for (const call of message.aiUsage?.calls ?? []) {
        if (call.model) {
          models.add(call.model);
        }
        if (call.status === 'failed') {
          failedAiCalls += 1;
        }
      }
    }

    return {
      totalAiCostUsd,
      totalAiTokens,
      modelCallCount,
      toolCallCount,
      failedAiCalls,
      fallbackResponses,
      toolNames: Array.from(toolNames),
      models: Array.from(models),
    };
  }

  private async requireConversation(
    conversationId: string,
  ): Promise<ConversationDocument> {
    if (!Types.ObjectId.isValid(conversationId)) {
      throw new BadRequestException('Invalid conversationId');
    }

    const conversation = await this.conversationModel.findById(conversationId).exec();
    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    return conversation;
  }

  private toObjectIdOrThrow(value: string, fieldName: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(value)) {
      throw new BadRequestException(`Invalid ${fieldName}`);
    }

    return new Types.ObjectId(value);
  }

  private toIsoOrNull(value?: Date | string | null): string | null {
    if (!value) {
      return null;
    }

    return new Date(value).toISOString();
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
