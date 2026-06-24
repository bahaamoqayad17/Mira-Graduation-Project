import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { Message, MessageDocument } from '../../messages/schemas/message.schema';
import {
  buildAdminPagination,
  normalizeAdminDateRange,
  normalizeAdminSortDirection,
} from '../common/utils';
import {
  AdminMessagingBusinessesQueryDto,
  AdminMessagingBusinessesResponseDto,
  AdminMessagingCostsResponseDto,
  AdminMessagingFailuresResponseDto,
  AdminMessagingMessagesQueryDto,
  AdminMessagingMessagesResponseDto,
  AdminMessagingProvidersResponseDto,
  AdminMessagingQueryDto,
  AdminMessagingSummaryResponseDto,
} from './dto';

@Injectable()
export class AdminMessagingService {
  constructor(
    @InjectModel(Message.name)
    private readonly messageModel: Model<MessageDocument>,
  ) {}

  async getSummary(
    query: AdminMessagingQueryDto,
  ): Promise<AdminMessagingSummaryResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const basePipeline = this.buildMessagingPipeline(query, start, end, {
      includeSearch: true,
    });

    const [
      summaryRows,
      activeBusinessRows,
      activeConversationRows,
      channelRows,
      providerRows,
    ] = await Promise.all([
      this.messageModel
        .aggregate([
          ...basePipeline,
          {
            $group: {
              _id: null,
              totalMessages: { $sum: 1 },
              inboundMessages: {
                $sum: { $cond: [{ $eq: ['$direction', 'inbound'] }, 1, 0] },
              },
              outboundMessages: {
                $sum: { $cond: [{ $eq: ['$direction', 'outbound'] }, 1, 0] },
              },
              deliveredOutboundMessages: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$direction', 'outbound'] },
                        { $eq: ['$messagingStatus', 'delivered'] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              failedOutboundMessages: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$direction', 'outbound'] },
                        { $eq: ['$messagingStatus', 'failed'] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              pendingOutboundMessages: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$direction', 'outbound'] },
                        { $eq: ['$messagingStatus', 'pending'] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              totalCostUsd: { $sum: '$costUsd' },
              lastMessageAt: { $max: '$createdAt' },
            },
          },
        ])
        .exec(),
      this.messageModel
        .aggregate([
          ...basePipeline,
          { $group: { _id: '$business' } },
          { $count: 'total' },
        ])
        .exec(),
      this.messageModel
        .aggregate([
          ...basePipeline,
          { $group: { _id: '$conversation' } },
          { $count: 'total' },
        ])
        .exec(),
      this.messageModel
        .aggregate([
          ...basePipeline,
          {
            $group: {
              _id: '$messagingChannel',
              totalMessages: { $sum: 1 },
              inboundMessages: {
                $sum: { $cond: [{ $eq: ['$direction', 'inbound'] }, 1, 0] },
              },
              outboundMessages: {
                $sum: { $cond: [{ $eq: ['$direction', 'outbound'] }, 1, 0] },
              },
            },
          },
          { $sort: { totalMessages: -1, _id: 1 } },
        ])
        .exec(),
      this.messageModel
        .aggregate([
          ...basePipeline,
          {
            $group: {
              _id: '$messagingProvider',
              totalMessages: { $sum: 1 },
              inboundMessages: {
                $sum: { $cond: [{ $eq: ['$direction', 'inbound'] }, 1, 0] },
              },
              outboundMessages: {
                $sum: { $cond: [{ $eq: ['$direction', 'outbound'] }, 1, 0] },
              },
            },
          },
          { $sort: { totalMessages: -1, _id: 1 } },
        ])
        .exec(),
    ]);

    const summary = summaryRows[0];
    const outboundMessages = Number(summary?.outboundMessages ?? 0);
    const totalCostUsd = Number(summary?.totalCostUsd ?? 0);

    return {
      metrics: {
        totalMessages: Number(summary?.totalMessages ?? 0),
        inboundMessages: Number(summary?.inboundMessages ?? 0),
        outboundMessages,
        deliveredOutboundMessages: Number(
          summary?.deliveredOutboundMessages ?? 0,
        ),
        failedOutboundMessages: Number(summary?.failedOutboundMessages ?? 0),
        pendingOutboundMessages: Number(summary?.pendingOutboundMessages ?? 0),
        activeBusinesses: Number(activeBusinessRows[0]?.total ?? 0),
        activeConversations: Number(activeConversationRows[0]?.total ?? 0),
        deliveryRate:
          outboundMessages > 0
            ? Number(summary?.deliveredOutboundMessages ?? 0) / outboundMessages
            : 0,
        totalCostUsd,
        averageCostPerOutboundMessageUsd:
          outboundMessages > 0 ? totalCostUsd / outboundMessages : 0,
        lastMessageAt: this.toIsoOrNull(summary?.lastMessageAt),
      },
      messagesByChannel: (channelRows as any[]).map((row) => ({
        key: row._id ?? 'unknown',
        label: this.labelize(row._id ?? 'unknown'),
        totalMessages: Number(row.totalMessages ?? 0),
        inboundMessages: Number(row.inboundMessages ?? 0),
        outboundMessages: Number(row.outboundMessages ?? 0),
      })),
      messagesByProvider: (providerRows as any[]).map((row) => ({
        key: row._id ?? 'unknown',
        label: this.labelize(row._id ?? 'unknown'),
        totalMessages: Number(row.totalMessages ?? 0),
        inboundMessages: Number(row.inboundMessages ?? 0),
        outboundMessages: Number(row.outboundMessages ?? 0),
      })),
      generatedAt: new Date().toISOString(),
      periodStart: start.toISOString(),
      periodEnd: end.toISOString(),
    };
  }

  async getProviders(
    query: AdminMessagingQueryDto,
  ): Promise<AdminMessagingProvidersResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const basePipeline = this.buildMessagingPipeline(query, start, end, {
      includeSearch: true,
    });

    const rows = await this.messageModel
      .aggregate([
        ...basePipeline,
        {
          $group: {
            _id: '$messagingProvider',
            totalMessages: { $sum: 1 },
            inboundMessages: {
              $sum: { $cond: [{ $eq: ['$direction', 'inbound'] }, 1, 0] },
            },
            outboundMessages: {
              $sum: { $cond: [{ $eq: ['$direction', 'outbound'] }, 1, 0] },
            },
            deliveredOutboundMessages: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$direction', 'outbound'] },
                      { $eq: ['$messagingStatus', 'delivered'] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            failedOutboundMessages: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$direction', 'outbound'] },
                      { $eq: ['$messagingStatus', 'failed'] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            pendingOutboundMessages: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$direction', 'outbound'] },
                      { $eq: ['$messagingStatus', 'pending'] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            totalCostUsd: { $sum: '$costUsd' },
            channels: { $addToSet: '$messagingChannel' },
            lastMessageAt: { $max: '$createdAt' },
          },
        },
        { $sort: { totalMessages: -1, _id: 1 } },
      ])
      .exec();

    return {
      data: (rows as any[]).map((row) => {
        const outboundMessages = Number(row.outboundMessages ?? 0);
        const totalCostUsd = Number(row.totalCostUsd ?? 0);

        return {
          provider: row._id ?? 'unknown',
          totalMessages: Number(row.totalMessages ?? 0),
          inboundMessages: Number(row.inboundMessages ?? 0),
          outboundMessages,
          deliveredOutboundMessages: Number(
            row.deliveredOutboundMessages ?? 0,
          ),
          failedOutboundMessages: Number(row.failedOutboundMessages ?? 0),
          pendingOutboundMessages: Number(row.pendingOutboundMessages ?? 0),
          deliveryRate:
            outboundMessages > 0
              ? Number(row.deliveredOutboundMessages ?? 0) / outboundMessages
              : 0,
          totalCostUsd,
          averageCostPerOutboundMessageUsd:
            outboundMessages > 0 ? totalCostUsd / outboundMessages : 0,
          channels: Array.isArray(row.channels)
            ? row.channels.filter((value: unknown) => typeof value === 'string')
            : [],
          lastMessageAt: this.toIsoOrNull(row.lastMessageAt),
        };
      }),
      generatedAt: new Date().toISOString(),
      periodStart: start.toISOString(),
      periodEnd: end.toISOString(),
    };
  }

  async getFailures(
    query: AdminMessagingMessagesQueryDto,
  ): Promise<AdminMessagingFailuresResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sort = this.resolveMessageSort(query.sortBy, sortDirection);

    const pipeline = this.buildMessagingPipeline(query, start, end, {
      includeCustomer: true,
      includeSearch: true,
    });
    pipeline.push({
      $match: {
        direction: 'outbound',
        messagingStatus: 'failed',
      } as any,
    });

    const countRows = await this.messageModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countRows[0]?.total ?? 0);

    const rows = await this.messageModel
      .aggregate([
        ...pipeline,
        { $sort: sort },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: (rows as any[]).map((row) => ({
        messageId: String(row._id),
        conversationId: row.conversation ? String(row.conversation) : '',
        business: {
          id: row.businessDoc?._id ? String(row.businessDoc._id) : '',
          name: row.businessDoc?.name ?? 'Unknown business',
        },
        customer: {
          id: row.customerDoc?._id ? String(row.customerDoc._id) : null,
          name: row.customerDoc?.name ?? null,
          mobile_number: row.customerDoc?.mobile_number ?? null,
        },
        direction: row.direction,
        provider: row.messagingProvider ?? 'unknown',
        channel: row.messagingChannel ?? 'unknown',
        status: row.messagingStatus ?? 'failed',
        providerStatus: row.providerStatus ?? null,
        providerMessageId: row.providerMessageId ?? null,
        costUsd:
          typeof row.costUsd === 'number' ? Number(row.costUsd) : null,
        errorCode: null,
        errorMessage: null,
        contentPreview: this.buildContentPreview(row.content),
        createdAt: this.toIsoOrNull(row.createdAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async getBusinesses(
    query: AdminMessagingBusinessesQueryDto,
  ): Promise<AdminMessagingBusinessesResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sortField = query.sortBy ?? 'messageCount';

    const pipeline = this.buildMessagingPipeline(query, start, end, {
      includeSearch: true,
    });
    pipeline.push(
      {
        $group: {
          _id: '$business',
          messageCount: { $sum: 1 },
          inboundMessages: {
            $sum: { $cond: [{ $eq: ['$direction', 'inbound'] }, 1, 0] },
          },
          outboundMessages: {
            $sum: { $cond: [{ $eq: ['$direction', 'outbound'] }, 1, 0] },
          },
          deliveredOutboundMessages: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$direction', 'outbound'] },
                    { $eq: ['$messagingStatus', 'delivered'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          failedOutboundMessages: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$direction', 'outbound'] },
                    { $eq: ['$messagingStatus', 'failed'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          pendingOutboundMessages: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$direction', 'outbound'] },
                    { $eq: ['$messagingStatus', 'pending'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          uniqueConversationIds: { $addToSet: '$conversation' },
          totalCostUsd: { $sum: '$costUsd' },
          lastMessageAt: { $max: '$createdAt' },
          businessDoc: { $first: '$businessDoc' },
        },
      },
    );

    const countRows = await this.messageModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countRows[0]?.total ?? 0);

    const rows = await this.messageModel
      .aggregate([
        ...pipeline,
        { $sort: { [sortField]: sortDirection, _id: 1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: (rows as any[]).map((row) => ({
        id: String(row._id),
        name: row.businessDoc?.name ?? 'Unknown business',
        messagingServiceSid: row.businessDoc?.twilio?.messagingServiceSid ?? null,
        phoneNumber: row.businessDoc?.twilio?.mobileNumber ?? null,
        totalMessages: Number(row.messageCount ?? 0),
        inboundMessages: Number(row.inboundMessages ?? 0),
        outboundMessages: Number(row.outboundMessages ?? 0),
        deliveredOutboundMessages: Number(
          row.deliveredOutboundMessages ?? 0,
        ),
        failedOutboundMessages: Number(row.failedOutboundMessages ?? 0),
        pendingOutboundMessages: Number(row.pendingOutboundMessages ?? 0),
        uniqueConversations: Array.isArray(row.uniqueConversationIds)
          ? row.uniqueConversationIds.length
          : 0,
        totalCostUsd: Number(row.totalCostUsd ?? 0),
        lastMessageAt: this.toIsoOrNull(row.lastMessageAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async getCosts(
    query: AdminMessagingQueryDto,
  ): Promise<AdminMessagingCostsResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const basePipeline = this.buildMessagingPipeline(query, start, end, {
      includeSearch: true,
    });
    const dayBuckets = this.buildDailyBuckets(start, end);

    const [summaryRows, trendRows, providerRows] = await Promise.all([
      this.messageModel
        .aggregate([
          ...basePipeline,
          {
            $group: {
              _id: null,
              totalCostUsd: { $sum: '$costUsd' },
              outboundMessages: {
                $sum: { $cond: [{ $eq: ['$direction', 'outbound'] }, 1, 0] },
              },
            },
          },
        ])
        .exec(),
      this.messageModel
        .aggregate([
          ...basePipeline,
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
              },
              totalCostUsd: { $sum: '$costUsd' },
              outboundMessages: {
                $sum: { $cond: [{ $eq: ['$direction', 'outbound'] }, 1, 0] },
              },
            },
          },
          { $sort: { _id: 1 } },
        ])
        .exec(),
      this.messageModel
        .aggregate([
          ...basePipeline,
          {
            $group: {
              _id: '$messagingProvider',
              totalCostUsd: { $sum: '$costUsd' },
              outboundMessages: {
                $sum: { $cond: [{ $eq: ['$direction', 'outbound'] }, 1, 0] },
              },
            },
          },
          { $sort: { totalCostUsd: -1, _id: 1 } },
        ])
        .exec(),
    ]);

    const trendMap = new Map<
      string,
      {
        date: string;
        totalCostUsd: number;
        outboundMessages: number;
        averageCostPerOutboundMessageUsd: number;
      }
    >();

    for (const date of dayBuckets) {
      trendMap.set(date, {
        date,
        totalCostUsd: 0,
        outboundMessages: 0,
        averageCostPerOutboundMessageUsd: 0,
      });
    }

    for (const row of trendRows as any[]) {
      const bucket = trendMap.get(row._id);
      if (!bucket) {
        continue;
      }

      const totalCostUsd = Number(row.totalCostUsd ?? 0);
      const outboundMessages = Number(row.outboundMessages ?? 0);
      bucket.totalCostUsd = totalCostUsd;
      bucket.outboundMessages = outboundMessages;
      bucket.averageCostPerOutboundMessageUsd =
        outboundMessages > 0 ? totalCostUsd / outboundMessages : 0;
    }

    const summary = summaryRows[0];
    const totalCostUsd = Number(summary?.totalCostUsd ?? 0);
    const outboundMessages = Number(summary?.outboundMessages ?? 0);

    return {
      totalCostUsd,
      outboundMessages,
      averageCostPerOutboundMessageUsd:
        outboundMessages > 0 ? totalCostUsd / outboundMessages : 0,
      trends: Array.from(trendMap.values()).sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
      providers: (providerRows as any[]).map((row) => {
        const providerOutboundMessages = Number(row.outboundMessages ?? 0);
        const providerCostUsd = Number(row.totalCostUsd ?? 0);
        return {
          provider: row._id ?? 'unknown',
          totalCostUsd: providerCostUsd,
          outboundMessages: providerOutboundMessages,
          averageCostPerOutboundMessageUsd:
            providerOutboundMessages > 0
              ? providerCostUsd / providerOutboundMessages
              : 0,
        };
      }),
      generatedAt: new Date().toISOString(),
      periodStart: start.toISOString(),
      periodEnd: end.toISOString(),
    };
  }

  async getMessages(
    query: AdminMessagingMessagesQueryDto,
  ): Promise<AdminMessagingMessagesResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const sortDirection = normalizeAdminSortDirection(query.sortDirection);
    const sort = this.resolveMessageSort(query.sortBy, sortDirection);

    const pipeline = this.buildMessagingPipeline(query, start, end, {
      includeCustomer: true,
      includeSearch: true,
    });

    const countRows = await this.messageModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countRows[0]?.total ?? 0);

    const rows = await this.messageModel
      .aggregate([
        ...pipeline,
        { $sort: sort },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: (rows as any[]).map((row) => ({
        id: String(row._id),
        conversationId: row.conversation ? String(row.conversation) : '',
        business: {
          id: row.businessDoc?._id ? String(row.businessDoc._id) : '',
          name: row.businessDoc?.name ?? 'Unknown business',
        },
        customer: {
          id: row.customerDoc?._id ? String(row.customerDoc._id) : null,
          name: row.customerDoc?.name ?? null,
          mobile_number: row.customerDoc?.mobile_number ?? null,
        },
        sender: {
          kind: row.sender?.kind ?? null,
          label: row.sender?.label ?? null,
        },
        direction: row.direction,
        provider: row.messagingProvider ?? 'unknown',
        channel: row.messagingChannel ?? 'unknown',
        status: row.messagingStatus ?? 'unknown',
        providerStatus: row.providerStatus ?? null,
        providerMessageId: row.providerMessageId ?? null,
        costUsd:
          typeof row.costUsd === 'number' ? Number(row.costUsd) : null,
        content: row.content ?? '',
        createdAt: this.toIsoOrNull(row.createdAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  private buildMessagingPipeline(
    query: AdminMessagingQueryDto,
    start: Date,
    end: Date,
    options: { includeCustomer?: boolean; includeSearch?: boolean } = {},
  ): PipelineStage[] {
    const pipeline: PipelineStage[] = [];
    const baseMatch: Record<string, unknown> = {
      createdAt: { $gte: start, $lt: end },
    };

    if (query.businessId) {
      baseMatch.business = this.toObjectIdOrThrow(query.businessId, 'businessId');
    }

    if (query.conversationId) {
      baseMatch.conversation = this.toObjectIdOrThrow(
        query.conversationId,
        'conversationId',
      );
    }

    if (query.direction) {
      baseMatch.direction = query.direction;
    }

    pipeline.push({ $match: baseMatch as any });
    pipeline.push(
      {
        $lookup: {
          from: 'conversations',
          localField: 'conversation',
          foreignField: '_id',
          as: 'conversationDoc',
        },
      },
      {
        $lookup: {
          from: 'businesses',
          localField: 'business',
          foreignField: '_id',
          as: 'businessDoc',
        },
      },
      {
        $addFields: {
          conversationDoc: { $arrayElemAt: ['$conversationDoc', 0] },
          businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
        },
      },
    );

    if (options.includeCustomer || options.includeSearch) {
      pipeline.push(
        {
          $lookup: {
            from: 'customers',
            localField: 'conversationDoc.customer',
            foreignField: '_id',
            as: 'customerDoc',
          },
        },
        {
          $addFields: {
            customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
          },
        },
      );
    }

    pipeline.push({
      $addFields: {
        providerMessageId: '$twilio.messageSid',
        providerStatus: '$twilio.status',
        costUsd: { $ifNull: ['$twilio.cost', 0] },
        messagingProvider: {
          $switch: {
            branches: [
              {
                case: {
                  $ne: [{ $ifNull: ['$twilio.messageSid', null] }, null],
                },
                then: 'twilio',
              },
              {
                case: { $eq: ['$sender.kind', 'system'] },
                then: 'system',
              },
              {
                case: { $eq: ['$sender.kind', 'user'] },
                then: 'manual',
              },
            ],
            default: 'unknown',
          },
        },
        messagingChannel: {
          $switch: {
            branches: [
              {
                case: { $eq: ['$conversationDoc.channel', 'dashboard'] },
                then: 'web',
              },
              {
                case: { $eq: ['$conversationDoc.channel', 'sms'] },
                then: 'sms',
              },
            ],
            default: 'unknown',
          },
        },
        messagingStatus: {
          $switch: {
            branches: [
              {
                case: { $eq: ['$direction', 'inbound'] },
                then: 'received',
              },
              {
                case: {
                  $in: [
                    '$twilio.status',
                    ['queued', 'accepted', 'scheduled', 'sending'],
                  ],
                },
                then: 'pending',
              },
              {
                case: { $eq: ['$twilio.status', 'sent'] },
                then: 'sent',
              },
              {
                case: { $eq: ['$twilio.status', 'delivered'] },
                then: 'delivered',
              },
              {
                case: {
                  $in: ['$twilio.status', ['failed', 'undelivered']],
                },
                then: 'failed',
              },
            ],
            default: { $ifNull: ['$twilio.status', 'unknown'] },
          },
        },
      },
    });

    const derivedMatch: Record<string, unknown> = {};
    if (query.customerId) {
      derivedMatch['conversationDoc.customer'] = this.toObjectIdOrThrow(
        query.customerId,
        'customerId',
      );
    }
    if (query.provider) {
      derivedMatch.messagingProvider = query.provider;
    }
    if (query.channel) {
      derivedMatch.messagingChannel = query.channel;
    }
    if (query.status) {
      derivedMatch.$or = [
        { messagingStatus: query.status },
        { providerStatus: query.status },
      ];
    }

    const search = query.search?.trim();
    if (search && options.includeSearch) {
      const regex = new RegExp(this.escapeRegex(search), 'i');
      derivedMatch.$and = [
        ...((derivedMatch.$and as Record<string, unknown>[]) ?? []),
        {
          $or: [
            { content: regex },
            { providerMessageId: regex },
            { 'businessDoc.name': regex },
            { 'customerDoc.name': regex },
            { 'customerDoc.mobile_number': regex },
          ],
        },
      ];
    }

    if (Object.keys(derivedMatch).length > 0) {
      pipeline.push({ $match: derivedMatch as any });
    }

    return pipeline;
  }

  private resolvePeriod(query: AdminMessagingQueryDto): {
    start: Date;
    end: Date;
  } {
    const now = new Date();
    const normalized = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    return {
      start:
        normalized.from ?? new Date(now.getFullYear(), now.getMonth(), 1),
      end: normalized.to ?? new Date(now.getFullYear(), now.getMonth() + 1, 1),
    };
  }

  private resolveMessageSort(
    sortBy: AdminMessagingMessagesQueryDto['sortBy'],
    sortDirection: 1 | -1,
  ): Record<string, 1 | -1> {
    switch (sortBy) {
      case 'status':
        return { messagingStatus: sortDirection, createdAt: -1, _id: -1 };
      case 'cost':
        return { costUsd: sortDirection, createdAt: -1, _id: -1 };
      case 'createdAt':
      default:
        return { createdAt: sortDirection, _id: -1 };
    }
  }

  private buildDailyBuckets(start: Date, end: Date): string[] {
    const days: string[] = [];
    const cursor = new Date(start);
    cursor.setHours(0, 0, 0, 0);

    while (cursor < end) {
      days.push(cursor.toISOString().slice(0, 10));
      cursor.setDate(cursor.getDate() + 1);
    }

    return days;
  }

  private buildContentPreview(value?: string): string {
    if (!value) {
      return '';
    }

    const normalized = value.replace(/\s+/g, ' ').trim();
    return normalized.length > 160
      ? `${normalized.slice(0, 157)}...`
      : normalized;
  }

  private labelize(value: string): string {
    return value
      .split('_')
      .join(' ')
      .split(' ')
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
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
