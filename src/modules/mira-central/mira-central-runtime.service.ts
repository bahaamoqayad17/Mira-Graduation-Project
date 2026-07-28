import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MiraCentralBusinessSetupAgent } from './agents/business-setup';
import { MiraCentralFormatterAgent } from './agents/formatter';
import { MiraCentralGuestDiscoveryAgent } from './agents/guest-discovery';
import type { MiraCentralAgentUsage } from './agents/shared';
import {
  MiraCentralManagerAgent,
  MiraCentralManagerResult,
} from './agents/manager';
import type {
  MiraCentralSpecialistResult,
  MiraCentralToolCallRecord,
} from './agents/shared';
import { MiraCentralProviderHelpAgent } from './agents/provider-help';
import { MiraCentralSupportAgent } from './agents/support';
import {
  CentralConversation,
  CentralConversationDocument,
} from './schemas/central-conversation.schema';
import {
  CentralMessage,
  CentralMessageDocument,
} from './schemas/central-message.schema';

export type MiraCentralRuntimeInput = {
  message: string;
  channel: 'sms' | 'admin_test';
  source: 'twilio_central' | 'admin_dashboard';
  phoneNumber?: string;
  displayName?: string;
  conversationId?: string | Types.ObjectId;
  twilio?: {
    inboundMessageSid?: string;
    to?: string;
    from?: string;
  };
};

export type MiraCentralRuntimeResult = {
  conversationId: string;
  channel: 'sms' | 'admin_test';
  flow: string;
  responseKey: string;
  response: string;
  currentAgent: string;
  trace: {
    runtime: 'mira_central';
    scope: 'central';
    step: 'gateway';
    agent: string;
  };
};

type CentralToolCallRecord = {
  name: string;
  arguments?: Record<string, unknown>;
  result?: Record<string, unknown>;
  success?: boolean;
};

@Injectable()
export class MiraCentralRuntimeService {
  constructor(
    @InjectModel(CentralConversation.name)
    private readonly centralConversationModel: Model<CentralConversationDocument>,
    @InjectModel(CentralMessage.name)
    private readonly centralMessageModel: Model<CentralMessageDocument>,
    private readonly managerAgent: MiraCentralManagerAgent,
    private readonly guestDiscoveryAgent: MiraCentralGuestDiscoveryAgent,
    private readonly businessSetupAgent: MiraCentralBusinessSetupAgent,
    private readonly supportAgent: MiraCentralSupportAgent,
    private readonly providerHelpAgent: MiraCentralProviderHelpAgent,
    private readonly formatterAgent: MiraCentralFormatterAgent,
  ) {}

  async handleMessage(
    input: MiraCentralRuntimeInput,
  ): Promise<MiraCentralRuntimeResult> {
    const message = (input.message ?? '').trim();
    if (!message) {
      throw new BadRequestException('Message is required');
    }

    const conversation = await this.resolveConversation(input);

    const inboundMessage = await this.centralMessageModel.create({
      conversation: conversation._id,
      direction: 'inbound',
      sender: {
        kind: 'customer',
        label: input.displayName || input.phoneNumber || 'Guest',
      },
      content: message,
      source: input.source,
      twilio: input.twilio?.inboundMessageSid
        ? {
            messageSid: input.twilio.inboundMessageSid,
            status: 'received',
          }
        : undefined,
    });

    const decision = await this.managerAgent.handle({
      message,
      aiState: conversation.aiState,
      displayName: conversation.displayName,
    });
    const specialistResult = await this.resolveSpecialistResult(input, decision);
    let finalResult = specialistResult ?? {
      ...decision,
      currentAgent: decision.currentAgent,
      aiState: decision.aiState,
    };
    const toolCalls: CentralToolCallRecord[] = [
      ...((specialistResult?.toolCalls as MiraCentralToolCallRecord[]) ?? []),
    ];

    const formatterResult = await this.formatterAgent.format({
      flow: finalResult.flow,
      responseKey: finalResult.responseKey,
      draft: finalResult.draft,
    });
    const response = formatterResult.text;

    await this.centralMessageModel.create({
      conversation: conversation._id,
      direction: 'outbound',
      sender: {
        kind: 'ai',
        label: 'Mira',
      },
      content: response,
      responseKey: finalResult.responseKey,
      meta: {
        responseKey: finalResult.responseKey,
        intent: finalResult.flow,
        responseKind:
          finalResult.responseKey === 'central.gateway.intro'
            ? 'informational'
            : 'transactional',
        pathTier: 'simple',
        humanizationMode: 'central_sms',
      },
      source: input.source,
      toolCalls,
      aiUsage: this.buildPhaseTwoAiUsage(
        decision,
        finalResult,
        formatterResult.usage,
        inboundMessage._id,
        toolCalls,
      ),
    });

    await this.centralConversationModel.updateOne(
      { _id: conversation._id },
      {
        displayName: input.displayName ?? conversation.displayName,
        phoneNumber: input.phoneNumber ?? conversation.phoneNumber,
        channel: input.channel,
        source: input.source,
        flow: finalResult.flow,
        currentAgent: finalResult.currentAgent,
        aiState: finalResult.aiState,
        lastMessageAt: new Date(),
        lastMessagePreview: response.substring(0, 160),
      },
    );

    return {
      conversationId: conversation._id.toString(),
      channel: input.channel,
      flow: finalResult.flow,
      responseKey: finalResult.responseKey,
      response,
      currentAgent: finalResult.currentAgent,
      trace: {
        runtime: 'mira_central',
        scope: 'central',
        step: 'gateway',
        agent: finalResult.currentAgent,
      },
    };
  }

  private async resolveSpecialistResult(
    input: MiraCentralRuntimeInput,
    decision: MiraCentralManagerResult,
  ): Promise<MiraCentralSpecialistResult | null> {
    switch (decision.delegateTo) {
      case 'central_guest_discovery':
        return this.guestDiscoveryAgent.handle({
          message: input.message,
          aiState: decision.aiState,
          phoneNumber: input.phoneNumber,
          displayName: input.displayName,
          channel: input.channel,
          source: input.source,
        });
      case 'central_business_setup':
        return this.businessSetupAgent.handle({
          message: input.message,
          aiState: decision.aiState,
          phoneNumber: input.phoneNumber,
          displayName: input.displayName,
          channel: input.channel,
          source: input.source,
        });
      case 'central_support':
        return this.supportAgent.handle({
          message: input.message,
          aiState: decision.aiState,
          phoneNumber: input.phoneNumber,
          displayName: input.displayName,
          channel: input.channel,
          source: input.source,
        });
      case 'central_provider_help':
        return this.providerHelpAgent.handle({
          message: input.message,
          aiState: decision.aiState,
          phoneNumber: input.phoneNumber,
          displayName: input.displayName,
          channel: input.channel,
          source: input.source,
        });
      default:
        return null;
    }
  }

  private async resolveConversation(
    input: MiraCentralRuntimeInput,
  ): Promise<CentralConversationDocument> {
    const requestedConversationId =
      typeof input.conversationId === 'string'
        ? input.conversationId
        : input.conversationId?.toString();

    if (requestedConversationId && Types.ObjectId.isValid(requestedConversationId)) {
      const existing = await this.centralConversationModel
        .findById(requestedConversationId)
        .exec();
      if (existing) {
        return existing;
      }
    }

    if (input.channel === 'sms' && input.phoneNumber) {
      const existingSmsConversation = await this.centralConversationModel
        .findOne({
          channel: 'sms',
          phoneNumber: input.phoneNumber,
          status: { $ne: 'archived' },
        })
        .sort({ lastMessageAt: -1, updatedAt: -1, createdAt: -1 })
        .exec();

      if (existingSmsConversation) {
        return existingSmsConversation;
      }
    }

    return this.centralConversationModel.create({
      phoneNumber: input.phoneNumber,
      displayName: input.displayName,
      channel: input.channel,
      status: 'active',
      flow: 'unknown',
      currentAgent: 'central_manager',
      source: input.source,
      aiState: {
        currentFlow: 'unknown',
        currentAgent: 'central_manager',
        collectedSlots: {},
        missingSlots: [],
      },
      lastMessageAt: new Date(),
      lastMessagePreview: input.message.substring(0, 160),
    });
  }

  private buildPhaseTwoAiUsage(
    managerDecision: MiraCentralManagerResult,
    finalResult: MiraCentralSpecialistResult | MiraCentralManagerResult,
    formatterUsage: MiraCentralAgentUsage | undefined,
    inboundMessageId: Types.ObjectId,
    toolCalls: CentralToolCallRecord[],
  ): Record<string, unknown> {
    const managerUsage = managerDecision.usage;
    const specialistWasUsed = Boolean(
      managerDecision.delegateTo &&
        finalResult.currentAgent !== managerDecision.currentAgent,
    );
    const specialistUsage = specialistWasUsed
      ? (finalResult as MiraCentralSpecialistResult).usage
      : undefined;
    const usageCalls = [
      managerUsage,
      specialistUsage,
      formatterUsage,
    ].filter((value): value is MiraCentralAgentUsage => !!value);
    const managerStartedAt = managerUsage?.startedAt ?? new Date();
    const managerFinishedAt = managerUsage?.finishedAt ?? new Date();
    const startedAt =
      usageCalls.length > 0
        ? new Date(
            Math.min(...usageCalls.map((value) => value.startedAt.getTime())),
          )
        : managerStartedAt;
    const finishedAt =
      usageCalls.length > 0
        ? new Date(
            Math.max(...usageCalls.map((value) => value.finishedAt.getTime())),
          )
        : managerFinishedAt;
    const modelCallCount = usageCalls.filter(
      (value) => value.mode === 'prompt',
    ).length;
    const promptTokens = usageCalls.reduce(
      (sum, value) => sum + value.promptTokens,
      0,
    );
    const completionTokens = usageCalls.reduce(
      (sum, value) => sum + value.completionTokens,
      0,
    );
    const totalTokens = usageCalls.reduce(
      (sum, value) => sum + value.totalTokens,
      0,
    );
    const usageSource =
      formatterUsage?.mode === 'prompt' ||
      specialistUsage?.mode === 'prompt' ||
      managerUsage?.mode === 'prompt'
        ? 'central_prompt_runtime'
        : 'central_fallback_runtime';

    const calls: Array<Record<string, unknown>> = [
      {
        agent: 'central_manager',
        phase: 'routing',
        provider: managerUsage?.provider ?? 'internal',
        model: managerUsage?.model ?? 'fallback_rule_based',
        startedAt: managerStartedAt,
        finishedAt: managerFinishedAt,
        promptTokens: managerUsage?.promptTokens ?? 0,
        completionTokens: managerUsage?.completionTokens ?? 0,
        totalTokens: managerUsage?.totalTokens ?? 0,
        estimatedCostUsd: 0,
        durationMs:
          managerUsage?.durationMs ??
          managerFinishedAt.getTime() - managerStartedAt.getTime(),
        finishReason: managerDecision.responseKey,
        status: 'success',
      },
    ];

    if (specialistWasUsed) {
      calls.push({
        agent: finalResult.currentAgent,
        phase: 'specialist',
        provider: specialistUsage?.provider ?? 'internal',
        model: specialistUsage?.model ?? 'rule_based_specialist',
        startedAt: specialistUsage?.startedAt ?? finishedAt,
        finishedAt: specialistUsage?.finishedAt ?? finishedAt,
        promptTokens: specialistUsage?.promptTokens ?? 0,
        completionTokens: specialistUsage?.completionTokens ?? 0,
        totalTokens: specialistUsage?.totalTokens ?? 0,
        estimatedCostUsd: 0,
        durationMs: specialistUsage?.durationMs ?? 0,
        finishReason: finalResult.responseKey,
        status: 'success',
      });
    }

    calls.push({
      agent: 'central_formatter',
      phase: 'formatter',
      provider: formatterUsage?.provider ?? 'internal',
      model: formatterUsage?.model ?? 'fallback_rule_based',
      startedAt: formatterUsage?.startedAt ?? finishedAt,
      finishedAt: formatterUsage?.finishedAt ?? finishedAt,
      promptTokens: formatterUsage?.promptTokens ?? 0,
      completionTokens: formatterUsage?.completionTokens ?? 0,
      totalTokens: formatterUsage?.totalTokens ?? 0,
      estimatedCostUsd: 0,
      durationMs: formatterUsage?.durationMs ?? 0,
      finishReason: finalResult.responseKey,
      status: 'success',
    });

    return {
      status: 'success',
      triggeredByMessage: inboundMessageId,
      startedAt,
      finishedAt,
      durationMs:
        usageCalls.reduce(
          (sum, value) => sum + (value.durationMs ?? 0),
          0,
        ) ||
        finishedAt.getTime() - startedAt.getTime(),
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCostUsd: 0,
      modelCallCount,
      toolCallCount: toolCalls.length,
      toolNames: toolCalls.map((tool) => tool.name),
      calls,
      tools: toolCalls.map((tool) => ({
        name: tool.name,
        success: tool.success !== false,
      })),
      pricing: {
        currency: 'USD',
        source: usageSource,
        calculatedAt: finishedAt,
      },
    };
  }
}
