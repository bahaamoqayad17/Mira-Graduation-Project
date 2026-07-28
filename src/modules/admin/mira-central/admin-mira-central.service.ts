import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  buildAdminPagination,
  normalizeAdminDateRange,
} from '../common/utils';
import { MiraCentralRuntimeService } from '../../mira-central/mira-central-runtime.service';
import {
  CentralConversation,
  CentralConversationAIState,
  CentralConversationDocument,
} from '../../mira-central/schemas/central-conversation.schema';
import {
  CentralMessage,
  CentralMessageDocument,
} from '../../mira-central/schemas/central-message.schema';
import {
  CentralLead,
  CentralLeadDocument,
} from '../../mira-central/schemas/central-lead.schema';
import {
  CentralSupportIntake,
  CentralSupportIntakeDocument,
} from '../../mira-central/schemas/central-support-intake.schema';
import {
  CentralHandoff,
  CentralHandoffDocument,
} from '../../mira-central/schemas/central-handoff.schema';
import {
  AdminMiraCentralAnalyticsResponseDto,
  AdminMiraCentralConversationDetailResponseDto,
  AdminMiraCentralConversationsResponseDto,
  AdminMiraCentralHandoffDetailResponseDto,
  AdminMiraCentralHandoffsQueryDto,
  AdminMiraCentralHandoffsResponseDto,
  AdminMiraCentralLeadsQueryDto,
  AdminMiraCentralLeadsResponseDto,
  AdminMiraCentralMetricsQueryDto,
  AdminMiraCentralQueryDto,
  AdminMiraCentralSendMessageDto,
  AdminMiraCentralSummaryResponseDto,
  AdminMiraCentralSupportIntakesQueryDto,
  AdminMiraCentralSupportIntakesResponseDto,
  AdminMiraCentralTestMessageDto,
  AdminMiraCentralTestMessageResponseDto,
  AdminMiraCentralUpdateFlowDto,
  AdminMiraCentralUpdateStatusDto,
} from './dto';

@Injectable()
export class AdminMiraCentralService {
  constructor(
    @InjectModel(CentralConversation.name)
    private readonly centralConversationModel: Model<CentralConversationDocument>,
    @InjectModel(CentralMessage.name)
    private readonly centralMessageModel: Model<CentralMessageDocument>,
    @InjectModel(CentralLead.name)
    private readonly centralLeadModel: Model<CentralLeadDocument>,
    @InjectModel(CentralSupportIntake.name)
    private readonly centralSupportIntakeModel: Model<CentralSupportIntakeDocument>,
    @InjectModel(CentralHandoff.name)
    private readonly centralHandoffModel: Model<CentralHandoffDocument>,
    private readonly miraCentralRuntimeService: MiraCentralRuntimeService,
  ) {}

  async testMessage(
    body: AdminMiraCentralTestMessageDto,
  ): Promise<AdminMiraCentralTestMessageResponseDto> {
    const result = await this.miraCentralRuntimeService.handleMessage({
      message: body.message,
      conversationId: body.sessionId,
      phoneNumber: body.phoneNumber,
      displayName: body.displayName,
      channel: 'admin_test',
      source: 'admin_dashboard',
    });

    return this.toTestMessageResponse(result);
  }

  async sendMessage(
    conversationId: string,
    body: AdminMiraCentralSendMessageDto,
  ): Promise<AdminMiraCentralTestMessageResponseDto> {
    const conversation = await this.requireConversation(conversationId);

    const result = await this.miraCentralRuntimeService.handleMessage({
      message: body.message,
      conversationId: conversation._id.toString(),
      phoneNumber: conversation.phoneNumber,
      displayName: conversation.displayName,
      channel: conversation.channel === 'sms' ? 'sms' : 'admin_test',
      source: 'admin_dashboard',
    });

    return this.toTestMessageResponse(result);
  }

  async findAll(
    query: AdminMiraCentralQueryDto,
  ): Promise<AdminMiraCentralConversationsResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    const filter = this.buildConversationFilter(query, dateRange);
    const sortField = query.sortBy ?? 'lastMessageAt';
    const sortDirection = query.sortDirection === 'asc' ? 1 : -1;

    const [rows, total] = await Promise.all([
      this.centralConversationModel
        .find(filter)
        .sort({ [sortField]: sortDirection, _id: sortDirection })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.centralConversationModel.countDocuments(filter).exec(),
    ]);

    const ids = rows.map((row) => row._id);
    const messageCounts = ids.length
      ? await this.centralMessageModel
          .aggregate([
            {
              $match: {
                conversation: { $in: ids },
              },
            },
            {
              $group: {
                _id: '$conversation',
                total: { $sum: 1 },
              },
            },
          ])
          .exec()
      : [];

    const countMap = new Map(
      messageCounts.map((row: any) => [String(row._id), Number(row.total ?? 0)]),
    );

    return {
      data: rows.map((row: any) => ({
        id: row._id.toString(),
        phoneNumber: row.phoneNumber ?? null,
        displayName: row.displayName ?? null,
        channel: row.channel,
        status: row.status,
        flow: row.flow,
        currentAgent: row.currentAgent ?? null,
        source: row.source,
        messageCount: countMap.get(String(row._id)) ?? 0,
        lastMessageAt: this.toIsoOrNull(row.lastMessageAt),
        lastMessagePreview: row.lastMessagePreview ?? null,
        createdAt: this.toIsoOrNull(row.createdAt),
        updatedAt: this.toIsoOrNull(row.updatedAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async findOne(
    conversationId: string,
  ): Promise<AdminMiraCentralConversationDetailResponseDto> {
    const conversation = await this.requireConversation(conversationId, true);

    const messages = await this.centralMessageModel
      .find({ conversation: conversation._id })
      .sort({ createdAt: 1, _id: 1 })
      .lean()
      .exec();

    const normalizedMessages = messages.map((message: any) => ({
      id: message._id.toString(),
      direction: message.direction,
      senderKind: message.sender?.kind ?? null,
      senderLabel: message.sender?.label ?? null,
      content: message.content,
      responseKey: message.responseKey ?? message.meta?.responseKey ?? null,
      meta:
        message.meta && typeof message.meta === 'object'
          ? message.meta
          : null,
      aiUsage:
        message.aiUsage && typeof message.aiUsage === 'object'
          ? message.aiUsage
          : null,
      toolCalls: Array.isArray(message.toolCalls) ? message.toolCalls : null,
      createdAt: this.toIsoOrNull(message.createdAt),
    }));

    return {
      id: conversation._id.toString(),
      phoneNumber: conversation.phoneNumber ?? null,
      displayName: conversation.displayName ?? null,
      channel: conversation.channel,
      status: conversation.status,
      flow: conversation.flow,
      currentAgent: conversation.currentAgent ?? null,
      source: conversation.source,
      aiState:
        conversation.aiState && typeof conversation.aiState === 'object'
          ? (conversation.aiState as Record<string, unknown>)
          : null,
      selectedBusinessId:
        this.toStringId(
          conversation.selectedBusinessId ??
            (conversation.aiState as any)?.selectedBusinessId,
        ) || null,
      selectedProviderId:
        this.toStringId(
          conversation.selectedProviderId ??
            (conversation.aiState as any)?.selectedProviderId,
        ) || null,
      handoffTarget:
        typeof (conversation.aiState as any)?.handoffTarget === 'string'
          ? (conversation.aiState as any).handoffTarget
          : null,
      lastMessageAt: this.toIsoOrNull(conversation.lastMessageAt),
      lastMessagePreview: conversation.lastMessagePreview ?? null,
      createdAt: this.toIsoOrNull((conversation as any).createdAt),
      updatedAt: this.toIsoOrNull((conversation as any).updatedAt),
      debugSummary: this.buildConversationDebugSummary(messages),
      messages: normalizedMessages,
    };
  }

  async updateStatus(
    conversationId: string,
    body: AdminMiraCentralUpdateStatusDto,
  ): Promise<AdminMiraCentralConversationDetailResponseDto> {
    await this.requireConversation(conversationId);

    await this.centralConversationModel.updateOne(
      { _id: conversationId },
      { status: body.status },
    );

    return this.findOne(conversationId);
  }

  async updateFlow(
    conversationId: string,
    body: AdminMiraCentralUpdateFlowDto,
  ): Promise<AdminMiraCentralConversationDetailResponseDto> {
    const conversation = await this.requireConversation(conversationId, true);
    const previousState = this.toAiStateRecord(conversation.aiState);

    const nextAiState: CentralConversationAIState = {
      ...previousState,
      currentFlow: body.flow,
      currentAgent: 'central_manager',
      conversationStage: 'admin_override',
      lastIntent: body.flow,
    };

    await this.centralConversationModel.updateOne(
      { _id: conversationId },
      {
        flow: body.flow,
        currentAgent: 'central_manager',
        aiState: nextAiState,
      },
    );

    return this.findOne(conversationId);
  }

  async getSummary(
    query: AdminMiraCentralMetricsQueryDto,
  ): Promise<AdminMiraCentralSummaryResponseDto> {
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });
    const conversationFilter = this.buildMetricsConversationFilter(query, dateRange);
    const messageFilter = this.buildMetricsMessageFilter(query, dateRange);
    const leadFilter = this.buildMetricsLeadFilter(query, dateRange);
    const supportFilter = this.buildMetricsSupportFilter(query, dateRange);

    const [
      totalConversations,
      activeConversations,
      totalMessages,
      totalLeads,
      qualifiedLeads,
      totalSupportIntakes,
      recommendationReadyConversations,
    ] = await Promise.all([
      this.centralConversationModel.countDocuments(conversationFilter).exec(),
      this.centralConversationModel
        .countDocuments({ ...conversationFilter, status: 'active' })
        .exec(),
      this.centralMessageModel.countDocuments(messageFilter).exec(),
      this.centralLeadModel.countDocuments(leadFilter).exec(),
      this.centralLeadModel
        .countDocuments({ ...leadFilter, status: 'qualified' })
        .exec(),
      this.centralSupportIntakeModel.countDocuments(supportFilter).exec(),
      this.centralConversationModel
        .countDocuments({
          ...conversationFilter,
          'aiState.conversationStage': 'recommendations_ready',
        })
        .exec(),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      periodStart: this.toIsoOrNull(dateRange.from),
      periodEnd: this.toIsoOrNull(dateRange.to),
      totalConversations,
      activeConversations,
      totalMessages,
      totalLeads,
      qualifiedLeads,
      totalSupportIntakes,
      recommendationReadyConversations,
    };
  }

  async getAnalytics(
    query: AdminMiraCentralMetricsQueryDto,
  ): Promise<AdminMiraCentralAnalyticsResponseDto> {
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });
    const conversationFilter = this.buildMetricsConversationFilter(query, dateRange);
    const messageFilter = this.buildMetricsMessageFilter(query, dateRange);
    const leadFilter = this.buildMetricsLeadFilter(query, dateRange);
    const supportFilter = this.buildMetricsSupportFilter(query, dateRange);

    const [
      conversationsStarted,
      flowDistributionRows,
      businessSetupConversations,
      guestMarketplaceConversations,
      supportPathConversations,
      totalLeads,
      totalSupportIntakes,
      recommendationReadyConversations,
      outboundUsageRows,
    ] = await Promise.all([
      this.centralConversationModel.countDocuments(conversationFilter).exec(),
      this.centralConversationModel
        .aggregate([
          { $match: conversationFilter },
          {
            $group: {
              _id: '$flow',
              conversations: { $sum: 1 },
            },
          },
          { $sort: { conversations: -1, _id: 1 } },
        ])
        .exec(),
      this.centralConversationModel
        .countDocuments({ ...conversationFilter, flow: 'business_setup' })
        .exec(),
      this.centralConversationModel
        .countDocuments({ ...conversationFilter, flow: 'guest_marketplace' })
        .exec(),
      this.centralConversationModel
        .countDocuments({
          ...conversationFilter,
          flow: { $in: ['support', 'provider_help'] },
        })
        .exec(),
      this.centralLeadModel.countDocuments(leadFilter).exec(),
      this.centralSupportIntakeModel.countDocuments(supportFilter).exec(),
      this.centralConversationModel
        .countDocuments({
          ...conversationFilter,
          'aiState.conversationStage': 'recommendations_ready',
        })
        .exec(),
      this.centralMessageModel
        .aggregate([
          {
            $match: {
              ...messageFilter,
              direction: 'outbound',
            },
          },
          {
            $group: {
              _id: null,
              averageLatencyMs: {
                $avg: { $ifNull: ['$aiUsage.durationMs', 0] },
              },
              averageCostUsd: {
                $avg: { $ifNull: ['$aiUsage.estimatedCostUsd', 0] },
              },
            },
          },
        ])
        .exec(),
    ]);

    const averages = outboundUsageRows[0] ?? {};

    return {
      generatedAt: new Date().toISOString(),
      periodStart: this.toIsoOrNull(dateRange.from),
      periodEnd: this.toIsoOrNull(dateRange.to),
      conversationsStarted,
      flowDistribution: flowDistributionRows.map((row: any) => ({
        flow: row._id ?? 'unknown',
        conversations: Number(row.conversations ?? 0),
      })),
      leadCaptureRate: this.toRate(totalLeads, businessSetupConversations),
      supportEscalationRate: this.toRate(
        totalSupportIntakes,
        supportPathConversations,
      ),
      recommendationRate: this.toRate(
        recommendationReadyConversations,
        guestMarketplaceConversations,
      ),
      averageLatencyMs: this.toRoundedNumber(averages.averageLatencyMs),
      averageCostUsd: this.toRoundedNumber(averages.averageCostUsd, 4),
    };
  }

  async findLeads(
    query: AdminMiraCentralLeadsQueryDto,
  ): Promise<AdminMiraCentralLeadsResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    const filter: Record<string, unknown> = {};
    if (query.status) {
      filter.status = query.status;
    }
    if (query.source) {
      filter.source = query.source;
    }
    if (query.search) {
      filter.$or = [
        { phoneNumber: { $regex: query.search, $options: 'i' } },
        { displayName: { $regex: query.search, $options: 'i' } },
        { businessName: { $regex: query.search, $options: 'i' } },
        { businessType: { $regex: query.search, $options: 'i' } },
        { city: { $regex: query.search, $options: 'i' } },
        { interest: { $regex: query.search, $options: 'i' } },
        { summary: { $regex: query.search, $options: 'i' } },
      ];
    }
    if (dateRange.from || dateRange.to) {
      filter.updatedAt = {
        ...(dateRange.from ? { $gte: dateRange.from } : {}),
        ...(dateRange.to ? { $lt: dateRange.to } : {}),
      };
    }

    const sortField = query.sortBy ?? 'updatedAt';
    const sortDirection = query.sortDirection === 'asc' ? 1 : -1;

    const [rows, total] = await Promise.all([
      this.centralLeadModel
        .find(filter)
        .sort({ [sortField]: sortDirection, _id: sortDirection })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.centralLeadModel.countDocuments(filter).exec(),
    ]);

    return {
      data: rows.map((row: any) => ({
        id: row._id.toString(),
        conversationId: this.toStringId(row.conversation),
        phoneNumber: row.phoneNumber ?? null,
        displayName: row.displayName ?? null,
        source: row.source,
        status: row.status,
        businessName: row.businessName ?? null,
        businessType: row.businessType ?? null,
        city: row.city ?? null,
        interest: row.interest ?? null,
        summary: row.summary ?? null,
        lastCapturedAt: this.toIsoOrNull(row.lastCapturedAt),
        createdAt: this.toIsoOrNull(row.createdAt),
        updatedAt: this.toIsoOrNull(row.updatedAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async findSupportIntakes(
    query: AdminMiraCentralSupportIntakesQueryDto,
  ): Promise<AdminMiraCentralSupportIntakesResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    const filter: Record<string, unknown> = {};
    if (query.flow) {
      filter.flow = query.flow;
    }
    if (query.status) {
      filter.status = query.status;
    }
    if (query.source) {
      filter.source = query.source;
    }
    if (query.search) {
      filter.$or = [
        { phoneNumber: { $regex: query.search, $options: 'i' } },
        { displayName: { $regex: query.search, $options: 'i' } },
        { issueType: { $regex: query.search, $options: 'i' } },
        { issueSummary: { $regex: query.search, $options: 'i' } },
        { businessName: { $regex: query.search, $options: 'i' } },
        { providerTopic: { $regex: query.search, $options: 'i' } },
      ];
    }
    if (dateRange.from || dateRange.to) {
      filter.updatedAt = {
        ...(dateRange.from ? { $gte: dateRange.from } : {}),
        ...(dateRange.to ? { $lt: dateRange.to } : {}),
      };
    }

    const sortField = query.sortBy ?? 'updatedAt';
    const sortDirection = query.sortDirection === 'asc' ? 1 : -1;

    const [rows, total] = await Promise.all([
      this.centralSupportIntakeModel
        .find(filter)
        .sort({ [sortField]: sortDirection, _id: sortDirection })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.centralSupportIntakeModel.countDocuments(filter).exec(),
    ]);

    return {
      data: rows.map((row: any) => ({
        id: row._id.toString(),
        conversationId: this.toStringId(row.conversation),
        flow: row.flow,
        source: row.source,
        status: row.status,
        phoneNumber: row.phoneNumber ?? null,
        displayName: row.displayName ?? null,
        accountType: row.accountType ?? null,
        issueType: row.issueType ?? null,
        issueSummary: row.issueSummary ?? null,
        businessName: row.businessName ?? null,
        providerTopic: row.providerTopic ?? null,
        urgency: row.urgency ?? null,
        lastCapturedAt: this.toIsoOrNull(row.lastCapturedAt),
        createdAt: this.toIsoOrNull(row.createdAt),
        updatedAt: this.toIsoOrNull(row.updatedAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async findHandoffs(
    query: AdminMiraCentralHandoffsQueryDto,
  ): Promise<AdminMiraCentralHandoffsResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;
    const dateRange = normalizeAdminDateRange({
      from: query.from,
      to: query.to,
    });

    const filter: Record<string, unknown> = {};
    if (query.flow) {
      filter.flow = query.flow;
    }
    if (query.handoffTarget) {
      filter.handoffTarget = query.handoffTarget;
    }
    if (query.status) {
      filter.status = query.status;
    }
    if (query.source) {
      filter.source = query.source;
    }
    if (query.search) {
      filter.$or = [
        { handoffTarget: { $regex: query.search, $options: 'i' } },
        { status: { $regex: query.search, $options: 'i' } },
      ];
    }
    if (dateRange.from || dateRange.to) {
      filter.updatedAt = {
        ...(dateRange.from ? { $gte: dateRange.from } : {}),
        ...(dateRange.to ? { $lt: dateRange.to } : {}),
      };
    }

    const sortField = query.sortBy ?? 'updatedAt';
    const sortDirection = query.sortDirection === 'asc' ? 1 : -1;

    const [rows, total] = await Promise.all([
      this.centralHandoffModel
        .find(filter)
        .sort({ [sortField]: sortDirection, _id: sortDirection })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.centralHandoffModel.countDocuments(filter).exec(),
    ]);

    return {
      data: rows.map((row: any) => ({
        id: row._id.toString(),
        conversationId: this.toStringId(row.conversation),
        flow: row.flow,
        source: row.source,
        handoffTarget: row.handoffTarget,
        status: row.status,
        targetBusinessId: this.toStringId(row.targetBusinessId) || null,
        targetProviderId: this.toStringId(row.targetProviderId) || null,
        context:
          row.context && typeof row.context === 'object' ? row.context : null,
        firstPreparedAt: this.toIsoOrNull(row.firstPreparedAt),
        lastPreparedAt: this.toIsoOrNull(row.lastPreparedAt),
        createdAt: this.toIsoOrNull(row.createdAt),
        updatedAt: this.toIsoOrNull(row.updatedAt),
      })),
      pagination: buildAdminPagination({ page, limit }, total, rows.length),
    };
  }

  async findHandoffOne(
    handoffId: string,
  ): Promise<AdminMiraCentralHandoffDetailResponseDto> {
    if (!Types.ObjectId.isValid(handoffId)) {
      throw new NotFoundException('Central handoff not found');
    }

    const handoff = await this.centralHandoffModel.findById(handoffId).lean().exec();
    if (!handoff) {
      throw new NotFoundException('Central handoff not found');
    }

    return {
      id: handoff._id.toString(),
      conversationId: this.toStringId(handoff.conversation),
      flow: handoff.flow,
      source: handoff.source,
      handoffTarget: handoff.handoffTarget,
      status: handoff.status,
      targetBusinessId: this.toStringId(handoff.targetBusinessId) || null,
      targetProviderId: this.toStringId(handoff.targetProviderId) || null,
      context:
        handoff.context && typeof handoff.context === 'object'
          ? handoff.context
          : null,
      firstPreparedAt: this.toIsoOrNull(handoff.firstPreparedAt),
      lastPreparedAt: this.toIsoOrNull(handoff.lastPreparedAt),
      createdAt: this.toIsoOrNull((handoff as any).createdAt),
      updatedAt: this.toIsoOrNull((handoff as any).updatedAt),
    };
  }

  private buildConversationFilter(
    query: AdminMiraCentralQueryDto,
    dateRange: { from?: Date; to?: Date },
  ): Record<string, unknown> {
    const filter: Record<string, unknown> = {};

    if (query.flow) {
      filter.flow = query.flow;
    }
    if (query.status) {
      filter.status = query.status;
    }
    if (query.channel) {
      filter.channel = query.channel;
    }
    if (query.source) {
      filter.source = query.source;
    }
    if (query.phoneNumber) {
      filter.phoneNumber = { $regex: query.phoneNumber, $options: 'i' };
    }
    if (query.search) {
      filter.$or = [
        { phoneNumber: { $regex: query.search, $options: 'i' } },
        { displayName: { $regex: query.search, $options: 'i' } },
        { lastMessagePreview: { $regex: query.search, $options: 'i' } },
      ];
    }
    if (dateRange.from || dateRange.to) {
      filter.lastMessageAt = {
        ...(dateRange.from ? { $gte: dateRange.from } : {}),
        ...(dateRange.to ? { $lt: dateRange.to } : {}),
      };
    }

    return filter;
  }

  private buildMetricsConversationFilter(
    query: AdminMiraCentralMetricsQueryDto,
    dateRange: { from?: Date; to?: Date },
  ): Record<string, unknown> {
    return {
      ...(query.source ? { source: query.source } : {}),
      ...(query.channel ? { channel: query.channel } : {}),
      ...((dateRange.from || dateRange.to)
        ? {
            createdAt: {
              ...(dateRange.from ? { $gte: dateRange.from } : {}),
              ...(dateRange.to ? { $lt: dateRange.to } : {}),
            },
          }
        : {}),
    };
  }

  private buildMetricsMessageFilter(
    query: AdminMiraCentralMetricsQueryDto,
    dateRange: { from?: Date; to?: Date },
  ): Record<string, unknown> {
    return {
      ...(query.source ? { source: query.source } : {}),
      ...((dateRange.from || dateRange.to)
        ? {
            createdAt: {
              ...(dateRange.from ? { $gte: dateRange.from } : {}),
              ...(dateRange.to ? { $lt: dateRange.to } : {}),
            },
          }
        : {}),
    };
  }

  private buildMetricsLeadFilter(
    query: AdminMiraCentralMetricsQueryDto,
    dateRange: { from?: Date; to?: Date },
  ): Record<string, unknown> {
    return {
      ...(query.source ? { source: query.source } : {}),
      ...((dateRange.from || dateRange.to)
        ? {
            createdAt: {
              ...(dateRange.from ? { $gte: dateRange.from } : {}),
              ...(dateRange.to ? { $lt: dateRange.to } : {}),
            },
          }
        : {}),
    };
  }

  private buildMetricsSupportFilter(
    query: AdminMiraCentralMetricsQueryDto,
    dateRange: { from?: Date; to?: Date },
  ): Record<string, unknown> {
    return {
      ...(query.source ? { source: query.source } : {}),
      ...((dateRange.from || dateRange.to)
        ? {
            createdAt: {
              ...(dateRange.from ? { $gte: dateRange.from } : {}),
              ...(dateRange.to ? { $lt: dateRange.to } : {}),
            },
          }
        : {}),
    };
  }

  private async requireConversation(
    conversationId: string,
    lean = false,
  ): Promise<any> {
    if (!Types.ObjectId.isValid(conversationId)) {
      throw new NotFoundException('Central conversation not found');
    }

    const query = this.centralConversationModel.findById(conversationId);
    const conversation = lean ? await query.lean().exec() : await query.exec();

    if (!conversation) {
      throw new NotFoundException('Central conversation not found');
    }

    return conversation;
  }

  private toTestMessageResponse(result: {
    conversationId: string;
    channel: 'sms' | 'admin_test';
    flow: string;
    responseKey: string;
    response: string;
    trace: {
      runtime: 'mira_central';
      scope: 'central';
      step: 'gateway';
      agent: string;
    };
  }): AdminMiraCentralTestMessageResponseDto {
    return {
      sessionId: result.conversationId,
      channel: result.channel,
      flow: result.flow,
      responseKey: result.responseKey,
      message: result.response,
      trace: result.trace,
    };
  }

  private toAiStateRecord(
    value: unknown,
  ): Record<string, unknown> & CentralConversationAIState {
    return value && typeof value === 'object'
      ? ({ ...(value as Record<string, unknown>) } as Record<string, unknown> &
          CentralConversationAIState)
      : {};
  }

  private buildConversationDebugSummary(
    messages: any[],
  ): AdminMiraCentralConversationDetailResponseDto['debugSummary'] {
    let inboundMessages = 0;
    let outboundMessages = 0;
    let aiResponses = 0;
    let modelCallCount = 0;
    let toolCallCount = 0;
    let promptTokens = 0;
    let completionTokens = 0;
    let totalTokens = 0;
    let estimatedCostUsd = 0;
    let totalDurationMs = 0;
    let lastAiStatus: string | null = null;
    let lastAiFinishedAt: string | null = null;
    const modelsUsed = new Set<string>();
    const agentsUsed = new Set<string>();

    for (const message of messages) {
      if (message.direction === 'inbound') {
        inboundMessages += 1;
      } else if (message.direction === 'outbound') {
        outboundMessages += 1;
      }

      const aiUsage =
        message.aiUsage && typeof message.aiUsage === 'object'
          ? (message.aiUsage as Record<string, unknown>)
          : null;
      if (!aiUsage) {
        continue;
      }

      aiResponses += 1;
      modelCallCount += this.toRoundedNumber(aiUsage.modelCallCount, 0);
      toolCallCount += this.toRoundedNumber(aiUsage.toolCallCount, 0);
      promptTokens += this.toRoundedNumber(aiUsage.promptTokens, 0);
      completionTokens += this.toRoundedNumber(aiUsage.completionTokens, 0);
      totalTokens += this.toRoundedNumber(aiUsage.totalTokens, 0);
      estimatedCostUsd += this.toRoundedNumber(aiUsage.estimatedCostUsd, 6);
      totalDurationMs += this.toRoundedNumber(aiUsage.durationMs, 0);

      const status = this.asOptionalString(aiUsage.status);
      if (status) {
        lastAiStatus = status;
      }

      const finishedAt = this.toIsoOrNull(aiUsage.finishedAt);
      if (finishedAt) {
        lastAiFinishedAt = finishedAt;
      }

      const calls = Array.isArray(aiUsage.calls)
        ? (aiUsage.calls as Array<Record<string, unknown>>)
        : [];
      for (const call of calls) {
        const model = this.asOptionalString(call.model);
        const agent = this.asOptionalString(call.agent);
        if (model) {
          modelsUsed.add(model);
        }
        if (agent) {
          agentsUsed.add(agent);
        }
      }
    }

    return {
      totalMessages: messages.length,
      inboundMessages,
      outboundMessages,
      aiResponses,
      modelCallCount,
      toolCallCount,
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCostUsd: Number(estimatedCostUsd.toFixed(6)),
      totalDurationMs,
      averageDurationMs:
        aiResponses > 0 ? Math.round(totalDurationMs / aiResponses) : 0,
      modelsUsed: [...modelsUsed],
      agentsUsed: [...agentsUsed],
      lastAiStatus,
      lastAiFinishedAt,
    };
  }

  private toStringId(value: unknown): string {
    if (!value) {
      return '';
    }
    if (typeof value === 'string') {
      return value;
    }
    return String(value);
  }

  private toRate(numerator: number, denominator: number): number {
    if (!denominator) {
      return 0;
    }
    return Number(((numerator / denominator) * 100).toFixed(2));
  }

  private toRoundedNumber(value: unknown, fractionDigits = 2): number {
    const numeric = typeof value === 'number' ? value : Number(value ?? 0);
    if (!Number.isFinite(numeric)) {
      return 0;
    }
    return Number(numeric.toFixed(fractionDigits));
  }

  private toIsoOrNull(value: unknown): string | null {
    if (!value) {
      return null;
    }

    const date = value instanceof Date ? value : new Date(String(value));
    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return date.toISOString();
  }

  private asOptionalString(value: unknown): string | null {
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  }
}
