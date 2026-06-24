import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { SupportTicketsService } from '../../support-tickets/support-tickets.service';
import {
  SupportTicket,
  SupportTicketDocument,
} from '../../support-tickets/schemas/support-ticket.schema';
import {
  SupportTicketMessage,
  SupportTicketMessageDocument,
} from '../../support-tickets/schemas/support-ticket-message.schema';
import { Business, BusinessDocument } from '../../businesses/schemas/business.schema';
import { Customer, CustomerDocument } from '../../customers/schemas/customer.schema';
import {
  buildAdminPagination,
  normalizeAdminDateRange,
  normalizeAdminSortDirection,
} from '../common/utils';
import {
  AdminSupportNoteDto,
  AdminSupportQueryDto,
  AdminSupportReplyDto,
  AdminSupportSummaryResponseDto,
  AdminSupportTicketDetailResponseDto,
  AdminSupportTicketsResponseDto,
  AdminSupportTicketUpdateDto,
} from './dto';

type UploadedFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer?: Buffer;
};

@Injectable()
export class AdminSupportService {
  constructor(
    @InjectModel(SupportTicket.name)
    private readonly supportTicketModel: Model<SupportTicketDocument>,
    @InjectModel(SupportTicketMessage.name)
    private readonly supportTicketMessageModel: Model<SupportTicketMessageDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
    private readonly supportTicketsService: SupportTicketsService,
  ) {}

  async getSummary(
    query: AdminSupportQueryDto,
  ): Promise<AdminSupportSummaryResponseDto> {
    const match = this.buildMatch(query);
    const [summaryRows, responseRows] = await Promise.all([
      this.supportTicketModel
        .aggregate([
          { $match: match as any },
          {
            $group: {
              _id: null,
              openTickets: {
                $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] },
              },
              criticalTickets: {
                $sum: { $cond: [{ $eq: ['$severity', 'critical'] }, 1, 0] },
              },
              reviewingTickets: {
                $sum: { $cond: [{ $eq: ['$status', 'reviewing'] }, 1, 0] },
              },
              resolvedTickets: {
                $sum: {
                  $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0],
                },
              },
            },
          },
        ])
        .exec(),
      this.supportTicketMessageModel
        .aggregate([
          {
            $lookup: {
              from: 'supporttickets',
              localField: 'ticket',
              foreignField: '_id',
              as: 'ticketDoc',
            },
          },
          {
            $addFields: {
              ticketDoc: { $arrayElemAt: ['$ticketDoc', 0] },
            },
          },
          {
            $match: {
              ...this.mapSupportSummaryMessageMatch(query),
              senderType: { $in: ['support', 'system'] },
            } as any,
          },
          { $sort: { createdAt: 1, _id: 1 } },
          {
            $group: {
              _id: '$ticket',
              firstResponseAt: { $first: '$createdAt' },
              ticketCreatedAt: { $first: '$ticketDoc.createdAt' },
              ticketUpdatedAt: { $first: '$ticketDoc.updatedAt' },
              ticketStatus: { $first: '$ticketDoc.status' },
            },
          },
        ])
        .exec(),
    ]);

    const avgFirstResponseHours =
      responseRows.length > 0
        ? responseRows.reduce((sum: number, row: any) => {
            const createdAt = row.ticketCreatedAt
              ? new Date(row.ticketCreatedAt).getTime()
              : 0;
            const firstResponseAt = row.firstResponseAt
              ? new Date(row.firstResponseAt).getTime()
              : createdAt;
            return sum + Math.max(0, (firstResponseAt - createdAt) / 3600000);
          }, 0) / responseRows.length
        : 0;

    const resolvedRows = responseRows.filter((row: any) =>
      ['resolved', 'closed'].includes(row.ticketStatus),
    );
    const avgResolutionHours =
      resolvedRows.length > 0
        ? resolvedRows.reduce((sum: number, row: any) => {
            const createdAt = row.ticketCreatedAt
              ? new Date(row.ticketCreatedAt).getTime()
              : 0;
            const updatedAt = row.ticketUpdatedAt
              ? new Date(row.ticketUpdatedAt).getTime()
              : createdAt;
            return sum + Math.max(0, (updatedAt - createdAt) / 3600000);
          }, 0) / resolvedRows.length
        : 0;

    const summary = summaryRows[0];
    return {
      openTickets: Number(summary?.openTickets ?? 0),
      criticalTickets: Number(summary?.criticalTickets ?? 0),
      reviewingTickets: Number(summary?.reviewingTickets ?? 0),
      resolvedTickets: Number(summary?.resolvedTickets ?? 0),
      averageFirstResponseTimeHours: avgFirstResponseHours,
      averageResolutionTimeHours: avgResolutionHours,
      generatedAt: new Date().toISOString(),
    };
  }

  async getTickets(
    query: AdminSupportQueryDto,
  ): Promise<AdminSupportTicketsResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'createdAt';

    const pipeline = this.buildTicketsPipeline(query);
    const countRows = await this.supportTicketModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countRows[0]?.total ?? 0);

    const rows = await this.supportTicketModel
      .aggregate([
        ...pipeline,
        { $sort: { [sortField]: sortDirection, _id: -1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: (rows as any[]).map((row) => ({
        id: String(row._id),
        business: {
          id: row.businessDoc?._id ? String(row.businessDoc._id) : null,
          name: row.businessDoc?.name ?? null,
        },
        customer: {
          id: row.customerDoc?._id ? String(row.customerDoc._id) : null,
          name: row.customerDoc?.name ?? null,
        },
        title: row.title,
        issueType: row.issueType,
        severity: row.severity,
        status: row.status,
        reportedByType: row.reportedByType,
        tags: Array.isArray(row.tags) ? row.tags : [],
        attachmentCount: Array.isArray(row.attachments) ? row.attachments.length : 0,
        messageCount: Number(row.messageCount ?? 0),
        createdAt: this.toIsoOrNull(row.createdAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async getTicket(
    ticketId: string,
  ): Promise<AdminSupportTicketDetailResponseDto> {
    const ticket = await this.requireTicket(ticketId);
    const [business, customer, messages] = await Promise.all([
      ticket.business
        ? this.businessModel.findById(ticket.business).select('name').lean().exec()
        : Promise.resolve(null),
      ticket.customer
        ? this.customerModel.findById(ticket.customer).select('name').lean().exec()
        : Promise.resolve(null),
      this.supportTicketMessageModel
        .find({ ticket: ticket._id })
        .sort({ createdAt: 1, _id: 1 })
        .lean()
        .exec(),
    ]);

    return {
      id: String(ticket._id),
      business: {
        id: business?._id ? String(business._id) : this.toStringOrNull(ticket.business),
        name: business?.name ?? null,
      },
      customer: {
        id: customer?._id ? String(customer._id) : this.toStringOrNull(ticket.customer),
        name: customer?.name ?? null,
      },
      conversationId: this.toStringOrNull(ticket.conversation),
      title: ticket.title,
      description: ticket.description,
      issueType: ticket.issueType,
      severity: ticket.severity,
      status: ticket.status,
      reportedByType: ticket.reportedByType,
      tags: Array.isArray(ticket.tags) ? ticket.tags : [],
      sourcePage: ticket.sourcePage ?? null,
      context: ticket.context ?? {},
      internalNotes: (ticket.internalNotes ?? []).map((note: any) => ({
        note: note.note,
        createdBy: this.toStringOrNull(note.createdBy),
        createdAt: this.toIsoOrNull(note.createdAt),
      })),
      attachments: this.mapAttachments(ticket.attachments ?? []),
      messages: messages.map((message: any) => ({
        id: String(message._id),
        senderType: message.senderType,
        senderUserId: this.toStringOrNull(message.senderUser),
        senderCustomerId: this.toStringOrNull(message.senderCustomer),
        message: message.message,
        isInternal: message.isInternal === true,
        attachments: this.mapAttachments(message.attachments ?? []),
        createdAt: this.toIsoOrNull(message.createdAt),
      })),
      createdAt: this.toIsoOrNull((ticket as any).createdAt),
      updatedAt: this.toIsoOrNull((ticket as any).updatedAt),
    };
  }

  async updateTicket(
    ticketId: string,
    body: AdminSupportTicketUpdateDto,
  ): Promise<AdminSupportTicketDetailResponseDto> {
    await this.supportTicketsService.updateSupportTicket(ticketId, body as any);
    return this.getTicket(ticketId);
  }

  async replyToTicket(
    ticketId: string,
    body: AdminSupportReplyDto,
    actorUserId?: string,
  ): Promise<AdminSupportTicketDetailResponseDto> {
    const ticket = await this.requireTicket(ticketId);
    if (!ticket.business) {
      throw new BadRequestException('Support ticket is missing a business');
    }
    if (!actorUserId || !Types.ObjectId.isValid(actorUserId)) {
      throw new BadRequestException('Admin user is required for replies');
    }

    await this.supportTicketMessageModel.create({
      ticket: ticket._id,
      business: ticket.business,
      senderType: 'support',
      senderUser: new Types.ObjectId(actorUserId),
      message: body.message,
      isInternal: body.isInternal === true,
    });

    return this.getTicket(ticketId);
  }

  async addNote(
    ticketId: string,
    body: AdminSupportNoteDto,
    actorUserId?: string,
  ): Promise<AdminSupportTicketDetailResponseDto> {
    const ticket = await this.requireTicket(ticketId);
    const createdBy =
      actorUserId && Types.ObjectId.isValid(actorUserId)
        ? new Types.ObjectId(actorUserId)
        : undefined;

    await this.supportTicketModel
      .updateOne(
        { _id: ticket._id },
        {
          $push: {
            internalNotes: {
              note: body.note,
              ...(createdBy ? { createdBy } : {}),
              createdAt: new Date(),
            },
          },
        },
      )
      .exec();

    return this.getTicket(ticketId);
  }

  async addAttachments(
    ticketId: string,
    files: UploadedFile[],
  ): Promise<AdminSupportTicketDetailResponseDto> {
    await this.supportTicketsService.addAttachments(
      'support-ticket',
      ticketId,
      files,
      'internal',
    );
    return this.getTicket(ticketId);
  }

  private buildMatch(query: AdminSupportQueryDto): Record<string, unknown> {
    const match: Record<string, unknown> = {};
    if (query.businessId) {
      match.business = this.toObjectIdOrThrow(query.businessId, 'businessId');
    }
    if (query.customerId) {
      match.customer = this.toObjectIdOrThrow(query.customerId, 'customerId');
    }
    if (query.status) {
      match.status = query.status;
    }
    if (query.severity) {
      match.severity = query.severity;
    }
    if (query.issueType) {
      match.issueType = query.issueType;
    }

    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });
    if (dateRange.from || dateRange.to) {
      match.createdAt = {};
      if (dateRange.from) {
        (match.createdAt as Record<string, unknown>).$gte = dateRange.from;
      }
      if (dateRange.to) {
        (match.createdAt as Record<string, unknown>).$lt = dateRange.to;
      }
    }

    return match;
  }

  private mapSupportSummaryMessageMatch(
    query: AdminSupportQueryDto,
  ): Record<string, unknown> {
    const match: Record<string, unknown> = {};
    if (query.businessId) {
      match['ticketDoc.business'] = this.toObjectIdOrThrow(
        query.businessId,
        'businessId',
      );
    }
    if (query.customerId) {
      match['ticketDoc.customer'] = this.toObjectIdOrThrow(
        query.customerId,
        'customerId',
      );
    }
    if (query.status) {
      match['ticketDoc.status'] = query.status;
    }
    if (query.severity) {
      match['ticketDoc.severity'] = query.severity;
    }
    if (query.issueType) {
      match['ticketDoc.issueType'] = query.issueType;
    }
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });
    if (dateRange.from || dateRange.to) {
      match['ticketDoc.createdAt'] = {};
      if (dateRange.from) {
        (match['ticketDoc.createdAt'] as Record<string, unknown>).$gte =
          dateRange.from;
      }
      if (dateRange.to) {
        (match['ticketDoc.createdAt'] as Record<string, unknown>).$lt =
          dateRange.to;
      }
    }
    return match;
  }

  private buildTicketsPipeline(query: AdminSupportQueryDto): PipelineStage[] {
    const match = this.buildMatch(query);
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
          from: 'supportticketmessages',
          localField: '_id',
          foreignField: 'ticket',
          as: 'messageDocs',
        },
      },
      {
        $addFields: {
          businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
          messageCount: { $size: { $ifNull: ['$messageDocs', []] } },
        },
      },
    ];

    if (query.search?.trim()) {
      const regex = new RegExp(this.escapeRegex(query.search.trim()), 'i');
      pipeline.push({
        $match: {
          $or: [
            { title: regex },
            { description: regex },
            { issueType: regex },
            { status: regex },
            { 'businessDoc.name': regex },
            { 'customerDoc.name': regex },
          ],
        } as any,
      });
    }

    return pipeline;
  }

  private async requireTicket(ticketId: string): Promise<SupportTicketDocument> {
    if (!Types.ObjectId.isValid(ticketId)) {
      throw new BadRequestException('Invalid ticketId');
    }
    const ticket = await this.supportTicketModel.findById(ticketId).exec();
    if (!ticket) {
      throw new NotFoundException('Support ticket not found');
    }
    return ticket;
  }

  private mapAttachments(items: Array<Record<string, any>>) {
    return items.map((item) => ({
      fileName: item.fileName,
      mimeType: item.mimeType,
      sizeBytes: Number(item.sizeBytes ?? 0),
      url: item.url,
      storageKey: item.storageKey,
      uploadedByType: item.uploadedByType,
      uploadedAt: this.toIsoOrNull(item.uploadedAt),
    }));
  }

  private toStringOrNull(value: unknown): string | null {
    if (!value) {
      return null;
    }
    return String(value);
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
