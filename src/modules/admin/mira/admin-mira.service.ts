import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import {
  Business,
  BusinessDocument,
} from '../../businesses/schemas/business.schema';
import {
  Conversation,
  ConversationDocument,
} from '../../conversations/schemas/conversation.schema';
import { Customer, CustomerDocument } from '../../customers/schemas/customer.schema';
import { Message, MessageDocument } from '../../messages/schemas/message.schema';
import {
  buildAdminPagination,
  normalizeAdminDateRange,
} from '../common/utils';
import {
  AdminMiraBusinessesResponseDto,
  AdminMiraCostsResponseDto,
  AdminMiraExpensiveConversationsResponseDto,
  AdminMiraFailuresResponseDto,
  AdminMiraModelUsageResponseDto,
  AdminMiraQueryDto,
  AdminMiraRankedQueryDto,
  AdminMiraSummaryResponseDto,
  AdminMiraToolUsageResponseDto,
  AdminMiraUsageResponseDto,
} from './dto';

@Injectable()
export class AdminMiraService {
  constructor(
    @InjectModel(Message.name)
    private readonly messageModel: Model<MessageDocument>,
    @InjectModel(Conversation.name)
    private readonly conversationModel: Model<ConversationDocument>,
    @InjectModel(Business.name)
    private readonly businessModel: Model<BusinessDocument>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<CustomerDocument>,
  ) {}

  async getSummary(
    query: AdminMiraQueryDto,
  ): Promise<AdminMiraSummaryResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const match = this.buildAiMessageMatch(query, start, end);

    const [messageSummary, conversationCount, businessCount, failedCallsResult] =
      await Promise.all([
        this.messageModel
          .aggregate([
            { $match: match },
            {
              $group: {
                _id: null,
                totalAiMessages: { $sum: 1 },
                totalTokens: { $sum: { $ifNull: ['$aiUsage.totalTokens', 0] } },
                totalCostUsd: {
                  $sum: { $ifNull: ['$aiUsage.estimatedCostUsd', 0] },
                },
                modelCallCount: {
                  $sum: { $ifNull: ['$aiUsage.modelCallCount', 0] },
                },
                toolCallCount: {
                  $sum: { $ifNull: ['$aiUsage.toolCallCount', 0] },
                },
                failedAiMessages: {
                  $sum: {
                    $cond: [{ $eq: ['$aiUsage.status', 'failed'] }, 1, 0],
                  },
                },
                fallbackResponses: {
                  $sum: {
                    $cond: [
                      { $in: ['$aiUsage.status', ['failed', 'partial']] },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ])
          .exec(),
        this.messageModel
          .aggregate([
            { $match: match },
            { $group: { _id: '$conversation' } },
            { $count: 'total' },
          ])
          .exec(),
        this.messageModel
          .aggregate([
            { $match: match },
            { $group: { _id: '$business' } },
            { $count: 'total' },
          ])
          .exec(),
        this.messageModel
          .aggregate([
            { $match: match },
            {
              $unwind: {
                path: '$aiUsage.calls',
                preserveNullAndEmptyArrays: false,
              },
            },
            {
              $match: {
                'aiUsage.calls.status': 'failed',
              },
            },
            { $count: 'total' },
          ])
          .exec(),
      ]);

    const row = messageSummary[0];
    const totalAiMessages = Number(row?.totalAiMessages ?? 0);
    const totalAiConversations = Number(conversationCount[0]?.total ?? 0);
    const totalCostUsd = Number(row?.totalCostUsd ?? 0);

    return {
      metrics: {
        totalAiMessages,
        totalAiConversations,
        activeAiBusinesses: Number(businessCount[0]?.total ?? 0),
        totalTokens: Number(row?.totalTokens ?? 0),
        totalCostUsd,
        averageCostPerConversationUsd:
          totalAiConversations > 0 ? totalCostUsd / totalAiConversations : 0,
        averageTurnsPerConversation:
          totalAiConversations > 0
            ? totalAiMessages / totalAiConversations
            : 0,
        modelCallCount: Number(row?.modelCallCount ?? 0),
        toolCallCount: Number(row?.toolCallCount ?? 0),
        failedAiCalls: Number(failedCallsResult[0]?.total ?? 0),
        failedAiMessages: Number(row?.failedAiMessages ?? 0),
        fallbackResponses: Number(row?.fallbackResponses ?? 0),
      },
      generatedAt: new Date().toISOString(),
      periodStart: start.toISOString(),
      periodEnd: end.toISOString(),
    };
  }

  async getUsage(query: AdminMiraQueryDto): Promise<AdminMiraUsageResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const match = this.buildAiMessageMatch(query, start, end);
    const dayBuckets = this.buildDailyBuckets(start, end);

    const rows = await this.messageModel
      .aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              date: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
              },
              conversation: '$conversation',
            },
            aiMessages: { $sum: 1 },
            totalTokens: { $sum: { $ifNull: ['$aiUsage.totalTokens', 0] } },
            modelCallCount: {
              $sum: { $ifNull: ['$aiUsage.modelCallCount', 0] },
            },
            toolCallCount: {
              $sum: { $ifNull: ['$aiUsage.toolCallCount', 0] },
            },
            failedAiMessages: {
              $sum: {
                $cond: [{ $eq: ['$aiUsage.status', 'failed'] }, 1, 0],
              },
            },
            fallbackResponses: {
              $sum: {
                $cond: [
                  { $in: ['$aiUsage.status', ['failed', 'partial']] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        {
          $group: {
            _id: '$_id.date',
            aiMessages: { $sum: '$aiMessages' },
            aiConversations: { $sum: 1 },
            totalTokens: { $sum: '$totalTokens' },
            modelCallCount: { $sum: '$modelCallCount' },
            toolCallCount: { $sum: '$toolCallCount' },
            failedAiMessages: { $sum: '$failedAiMessages' },
            fallbackResponses: { $sum: '$fallbackResponses' },
          },
        },
      ])
      .exec();

    const trendMap = new Map<
      string,
      {
        date: string;
        aiMessages: number;
        aiConversations: number;
        totalTokens: number;
        modelCallCount: number;
        toolCallCount: number;
        failedAiMessages: number;
        fallbackResponses: number;
      }
    >();

    for (const date of dayBuckets) {
      trendMap.set(date, {
        date,
        aiMessages: 0,
        aiConversations: 0,
        totalTokens: 0,
        modelCallCount: 0,
        toolCallCount: 0,
        failedAiMessages: 0,
        fallbackResponses: 0,
      });
    }

    for (const row of rows as any[]) {
      const bucket = trendMap.get(row._id);
      if (!bucket) {
        continue;
      }

      bucket.aiMessages = Number(row.aiMessages ?? 0);
      bucket.aiConversations = Number(row.aiConversations ?? 0);
      bucket.totalTokens = Number(row.totalTokens ?? 0);
      bucket.modelCallCount = Number(row.modelCallCount ?? 0);
      bucket.toolCallCount = Number(row.toolCallCount ?? 0);
      bucket.failedAiMessages = Number(row.failedAiMessages ?? 0);
      bucket.fallbackResponses = Number(row.fallbackResponses ?? 0);
    }

    return {
      trends: Array.from(trendMap.values()).sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
      generatedAt: new Date().toISOString(),
      periodStart: start.toISOString(),
      periodEnd: end.toISOString(),
    };
  }

  async getCosts(query: AdminMiraQueryDto): Promise<AdminMiraCostsResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const match = this.buildAiMessageMatch(query, start, end);
    const dayBuckets = this.buildDailyBuckets(start, end);

    const [summary, trends, topBusinesses, conversationCount] = await Promise.all([
      this.messageModel
        .aggregate([
          { $match: match },
          {
            $group: {
              _id: null,
              totalCostUsd: {
                $sum: { $ifNull: ['$aiUsage.estimatedCostUsd', 0] },
              },
              totalAiMessages: { $sum: 1 },
              modelCallCount: {
                $sum: { $ifNull: ['$aiUsage.modelCallCount', 0] },
              },
            },
          },
        ])
        .exec(),
      this.messageModel
        .aggregate([
          { $match: match },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
              },
              totalCostUsd: {
                $sum: { $ifNull: ['$aiUsage.estimatedCostUsd', 0] },
              },
              aiMessages: { $sum: 1 },
              modelCallCount: {
                $sum: { $ifNull: ['$aiUsage.modelCallCount', 0] },
              },
            },
          },
        ])
        .exec(),
      this.messageModel
        .aggregate([
          { $match: match },
          {
            $group: {
              _id: '$business',
              totalCostUsd: {
                $sum: { $ifNull: ['$aiUsage.estimatedCostUsd', 0] },
              },
            },
          },
          { $sort: { totalCostUsd: -1, _id: 1 } },
          { $limit: 10 },
          {
            $lookup: {
              from: 'businesses',
              localField: '_id',
              foreignField: '_id',
              as: 'businessDoc',
            },
          },
          {
            $addFields: {
              businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
            },
          },
        ])
        .exec(),
      this.messageModel
        .aggregate([
          { $match: match },
          { $group: { _id: '$conversation' } },
          { $count: 'total' },
        ])
        .exec(),
    ]);

    const trendMap = new Map<
      string,
      {
        date: string;
        totalCostUsd: number;
        averageCostPerAiMessageUsd: number;
        averageCostPerModelCallUsd: number;
      }
    >();

    for (const date of dayBuckets) {
      trendMap.set(date, {
        date,
        totalCostUsd: 0,
        averageCostPerAiMessageUsd: 0,
        averageCostPerModelCallUsd: 0,
      });
    }

    for (const row of trends as any[]) {
      const bucket = trendMap.get(row._id);
      if (!bucket) {
        continue;
      }

      const totalCostUsd = Number(row.totalCostUsd ?? 0);
      const aiMessages = Number(row.aiMessages ?? 0);
      const modelCallCount = Number(row.modelCallCount ?? 0);

      bucket.totalCostUsd = totalCostUsd;
      bucket.averageCostPerAiMessageUsd =
        aiMessages > 0 ? totalCostUsd / aiMessages : 0;
      bucket.averageCostPerModelCallUsd =
        modelCallCount > 0 ? totalCostUsd / modelCallCount : 0;
    }

    const summaryRow = summary[0];
    const totalCostUsd = Number(summaryRow?.totalCostUsd ?? 0);
    const totalAiMessages = Number(summaryRow?.totalAiMessages ?? 0);
    const totalModelCalls = Number(summaryRow?.modelCallCount ?? 0);
    const totalConversations = Number(conversationCount[0]?.total ?? 0);

    return {
      totalCostUsd,
      averageCostPerAiMessageUsd:
        totalAiMessages > 0 ? totalCostUsd / totalAiMessages : 0,
      averageCostPerConversationUsd:
        totalConversations > 0 ? totalCostUsd / totalConversations : 0,
      averageCostPerModelCallUsd:
        totalModelCalls > 0 ? totalCostUsd / totalModelCalls : 0,
      trends: Array.from(trendMap.values()).sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
      topBusinesses: (topBusinesses as any[]).map((row) => ({
        id: String(row._id),
        name: row.businessDoc?.name ?? 'Unknown business',
        totalCostUsd: Number(row.totalCostUsd ?? 0),
      })),
      generatedAt: new Date().toISOString(),
      periodStart: start.toISOString(),
      periodEnd: end.toISOString(),
    };
  }

  async getExpensiveConversations(
    query: AdminMiraRankedQueryDto,
  ): Promise<AdminMiraExpensiveConversationsResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const match = this.buildAiMessageMatch(query, start, end);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;

    const pipeline: PipelineStage[] = [
      { $match: match },
      {
        $group: {
          _id: '$conversation',
          business: { $first: '$business' },
          aiMessages: { $sum: 1 },
          totalTurns: { $sum: 1 },
          totalTokens: { $sum: { $ifNull: ['$aiUsage.totalTokens', 0] } },
          totalCostUsd: {
            $sum: { $ifNull: ['$aiUsage.estimatedCostUsd', 0] },
          },
          modelCallCount: {
            $sum: { $ifNull: ['$aiUsage.modelCallCount', 0] },
          },
          toolCallCount: {
            $sum: { $ifNull: ['$aiUsage.toolCallCount', 0] },
          },
          fallbackResponses: {
            $sum: {
              $cond: [{ $in: ['$aiUsage.status', ['failed', 'partial']] }, 1, 0],
            },
          },
          lastActivityAt: { $max: '$createdAt' },
        },
      },
      {
        $lookup: {
          from: 'messages',
          let: { conversationId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$conversation', '$$conversationId'] } } },
            {
              $unwind: {
                path: '$aiUsage.calls',
                preserveNullAndEmptyArrays: false,
              },
            },
            { $match: { 'aiUsage.calls.status': 'failed' } },
            { $count: 'failedAiCalls' },
          ],
          as: 'failureStats',
        },
      },
      {
        $lookup: {
          from: 'conversations',
          localField: '_id',
          foreignField: '_id',
          as: 'conversationDoc',
        },
      },
      {
        $addFields: {
          failureStats: { $arrayElemAt: ['$failureStats', 0] },
          conversationDoc: { $arrayElemAt: ['$conversationDoc', 0] },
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
        $lookup: {
          from: 'customers',
          localField: 'conversationDoc.customer',
          foreignField: '_id',
          as: 'customerDoc',
        },
      },
      {
        $addFields: {
          businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          customerDoc: { $arrayElemAt: ['$customerDoc', 0] },
          failedAiCalls: { $ifNull: ['$failureStats.failedAiCalls', 0] },
        },
      },
    ];

    const countResult = await this.messageModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countResult[0]?.total ?? 0);

    const rows = await this.messageModel
      .aggregate([
        ...pipeline,
        { $sort: { totalCostUsd: -1, lastActivityAt: -1, _id: 1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    return {
      data: (rows as any[]).map((row) => ({
        conversationId: String(row._id),
        business: {
          id: row.businessDoc?._id ? String(row.businessDoc._id) : '',
          name: row.businessDoc?.name ?? 'Unknown business',
        },
        customer: {
          id: row.customerDoc?._id ? String(row.customerDoc._id) : null,
          name: row.customerDoc?.name ?? null,
          mobile_number: row.customerDoc?.mobile_number ?? null,
        },
        channel: row.conversationDoc?.channel ?? 'sms',
        status: row.conversationDoc?.status ?? 'active',
        aiMessages: Number(row.aiMessages ?? 0),
        totalTurns: Number(row.totalTurns ?? 0),
        totalTokens: Number(row.totalTokens ?? 0),
        totalCostUsd: Number(row.totalCostUsd ?? 0),
        modelCallCount: Number(row.modelCallCount ?? 0),
        toolCallCount: Number(row.toolCallCount ?? 0),
        failedAiCalls: Number(row.failedAiCalls ?? 0),
        fallbackResponses: Number(row.fallbackResponses ?? 0),
        lastActivityAt: this.toIsoOrNull(row.lastActivityAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async getFailures(
    query: AdminMiraRankedQueryDto,
  ): Promise<AdminMiraFailuresResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const match = this.buildAiMessageMatch(query, start, end);
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;

    const pipeline: PipelineStage[] = [
      { $match: match },
      {
        $unwind: {
          path: '$aiUsage.calls',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $match: {
          $or: [
            { 'aiUsage.status': { $in: ['failed', 'partial'] } },
            { 'aiUsage.calls.status': 'failed' },
          ],
        } as any,
      },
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
    ];

    const countResult = await this.messageModel
      .aggregate([...pipeline, { $count: 'total' }])
      .exec();
    const total = Number(countResult[0]?.total ?? 0);

    const rows = await this.messageModel
      .aggregate([
        ...pipeline,
        { $sort: { createdAt: -1, _id: -1 } },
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
        aiStatus: row.aiUsage?.status ?? 'failed',
        agent: row.aiUsage?.calls?.agent ?? null,
        phase: row.aiUsage?.calls?.phase ?? null,
        provider: row.aiUsage?.calls?.provider ?? null,
        model: row.aiUsage?.calls?.model ?? null,
        finishReason: row.aiUsage?.calls?.finishReason ?? null,
        error: row.aiUsage?.calls?.error ?? null,
        fallbackUsed: ['failed', 'partial'].includes(row.aiUsage?.status),
        estimatedCostUsd: Number(
          row.aiUsage?.calls?.estimatedCostUsd ??
            row.aiUsage?.estimatedCostUsd ??
            0,
        ),
        createdAt: this.toIsoOrNull(row.createdAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async getModelUsage(
    query: AdminMiraQueryDto,
  ): Promise<AdminMiraModelUsageResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const match = this.buildAiMessageMatch(query, start, end);

    const rows = await this.messageModel
      .aggregate([
        { $match: match },
        {
          $unwind: {
            path: '$aiUsage.calls',
            preserveNullAndEmptyArrays: false,
          },
        },
        {
          $group: {
            _id: {
              model: '$aiUsage.calls.model',
              provider: '$aiUsage.calls.provider',
            },
            callCount: { $sum: 1 },
            failedCalls: {
              $sum: {
                $cond: [{ $eq: ['$aiUsage.calls.status', 'failed'] }, 1, 0],
              },
            },
            promptTokens: {
              $sum: { $ifNull: ['$aiUsage.calls.promptTokens', 0] },
            },
            completionTokens: {
              $sum: { $ifNull: ['$aiUsage.calls.completionTokens', 0] },
            },
            totalTokens: {
              $sum: { $ifNull: ['$aiUsage.calls.totalTokens', 0] },
            },
            estimatedCostUsd: {
              $sum: { $ifNull: ['$aiUsage.calls.estimatedCostUsd', 0] },
            },
            averageDurationMs: {
              $avg: { $ifNull: ['$aiUsage.calls.durationMs', 0] },
            },
          },
        },
        { $sort: { estimatedCostUsd: -1, callCount: -1, '_id.model': 1 } },
      ])
      .exec();

    return {
      data: (rows as any[]).map((row) => ({
        model: row._id?.model ?? null,
        provider: row._id?.provider ?? null,
        callCount: Number(row.callCount ?? 0),
        failedCalls: Number(row.failedCalls ?? 0),
        promptTokens: Number(row.promptTokens ?? 0),
        completionTokens: Number(row.completionTokens ?? 0),
        totalTokens: Number(row.totalTokens ?? 0),
        estimatedCostUsd: Number(row.estimatedCostUsd ?? 0),
        averageDurationMs: Number(row.averageDurationMs ?? 0),
      })),
    };
  }

  async getToolUsage(
    query: AdminMiraQueryDto,
  ): Promise<AdminMiraToolUsageResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const match = this.buildAiMessageMatch(query, start, end);

    const rows = await this.messageModel
      .aggregate([
        { $match: match },
        {
          $unwind: {
            path: '$aiUsage.tools',
            preserveNullAndEmptyArrays: false,
          },
        },
        {
          $group: {
            _id: '$aiUsage.tools.name',
            usageCount: { $sum: 1 },
            successCount: {
              $sum: {
                $cond: [{ $eq: ['$aiUsage.tools.success', true] }, 1, 0],
              },
            },
            failureCount: {
              $sum: {
                $cond: [{ $eq: ['$aiUsage.tools.success', false] }, 1, 0],
              },
            },
            conversations: { $addToSet: '$conversation' },
          },
        },
        { $sort: { usageCount: -1, _id: 1 } },
      ])
      .exec();

    return {
      data: (rows as any[]).map((row) => ({
        name: row._id ?? null,
        usageCount: Number(row.usageCount ?? 0),
        successCount: Number(row.successCount ?? 0),
        failureCount: Number(row.failureCount ?? 0),
        uniqueConversations: Array.isArray(row.conversations)
          ? row.conversations.length
          : 0,
      })),
    };
  }

  async getBusinesses(
    query: AdminMiraQueryDto,
  ): Promise<AdminMiraBusinessesResponseDto> {
    const { start, end } = this.resolvePeriod(query);
    const match = this.buildAiMessageMatch(query, start, end);

    const rows = await this.messageModel
      .aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              business: '$business',
              conversation: '$conversation',
            },
            aiMessages: { $sum: 1 },
            totalTokens: { $sum: { $ifNull: ['$aiUsage.totalTokens', 0] } },
            totalCostUsd: {
              $sum: { $ifNull: ['$aiUsage.estimatedCostUsd', 0] },
            },
            modelCallCount: {
              $sum: { $ifNull: ['$aiUsage.modelCallCount', 0] },
            },
            toolCallCount: {
              $sum: { $ifNull: ['$aiUsage.toolCallCount', 0] },
            },
            fallbackResponses: {
              $sum: {
                $cond: [{ $in: ['$aiUsage.status', ['failed', 'partial']] }, 1, 0],
              },
            },
          },
        },
        {
          $lookup: {
            from: 'messages',
            let: {
              conversationId: '$_id.conversation',
            },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ['$conversation', '$$conversationId'] },
                },
              },
              {
                $unwind: {
                  path: '$aiUsage.calls',
                  preserveNullAndEmptyArrays: false,
                },
              },
              {
                $match: {
                  'aiUsage.calls.status': 'failed',
                },
              },
              { $count: 'failedAiCalls' },
            ],
            as: 'failureStats',
          },
        },
        {
          $addFields: {
            failedAiCalls: {
              $ifNull: [{ $arrayElemAt: ['$failureStats.failedAiCalls', 0] }, 0],
            },
          },
        },
        {
          $group: {
            _id: '$_id.business',
            aiMessages: { $sum: '$aiMessages' },
            aiConversations: { $sum: 1 },
            totalTokens: { $sum: '$totalTokens' },
            totalCostUsd: { $sum: '$totalCostUsd' },
            modelCallCount: { $sum: '$modelCallCount' },
            toolCallCount: { $sum: '$toolCallCount' },
            failedAiCalls: { $sum: '$failedAiCalls' },
            fallbackResponses: { $sum: '$fallbackResponses' },
          },
        },
        { $sort: { totalCostUsd: -1, aiMessages: -1, _id: 1 } },
        {
          $lookup: {
            from: 'businesses',
            localField: '_id',
            foreignField: '_id',
            as: 'businessDoc',
          },
        },
        {
          $addFields: {
            businessDoc: { $arrayElemAt: ['$businessDoc', 0] },
          },
        },
      ])
      .exec();

    return {
      data: (rows as any[]).map((row) => ({
        id: String(row._id),
        name: row.businessDoc?.name ?? 'Unknown business',
        miraStatus: row.businessDoc?.miraStatus ?? null,
        aiMessages: Number(row.aiMessages ?? 0),
        aiConversations: Number(row.aiConversations ?? 0),
        totalTokens: Number(row.totalTokens ?? 0),
        totalCostUsd: Number(row.totalCostUsd ?? 0),
        modelCallCount: Number(row.modelCallCount ?? 0),
        toolCallCount: Number(row.toolCallCount ?? 0),
        failedAiCalls: Number(row.failedAiCalls ?? 0),
        fallbackResponses: Number(row.fallbackResponses ?? 0),
      })),
    };
  }

  private buildAiMessageMatch(
    query: AdminMiraQueryDto,
    start: Date,
    end: Date,
  ): Record<string, unknown> {
    const match: Record<string, unknown> = {
      createdAt: { $gte: start, $lt: end },
      aiUsage: { $exists: true },
    };

    if (query.businessId) {
      match.business = this.toObjectIdOrThrow(query.businessId, 'businessId');
    }

    return match;
  }

  private resolvePeriod(query: AdminMiraQueryDto): { start: Date; end: Date } {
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
}
