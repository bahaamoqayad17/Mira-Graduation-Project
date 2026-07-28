import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  CentralConversationDocument,
} from './schemas/central-conversation.schema';
import {
  CentralHandoff,
  CentralHandoffDocument,
} from './schemas/central-handoff.schema';

type CentralToolCallRecord = {
  name: string;
  arguments?: Record<string, unknown>;
  result?: Record<string, unknown>;
  success?: boolean;
};

type HandoffSyncResult = {
  toolCalls: CentralToolCallRecord[];
  conversationPatch?: Record<string, unknown>;
  aiStatePatch?: Record<string, unknown>;
  draftSuffix?: string;
};

@Injectable()
export class MiraCentralHandoffService {
  constructor(
    @InjectModel(CentralHandoff.name)
    private readonly centralHandoffModel: Model<CentralHandoffDocument>,
  ) {}

  async syncHandoff(params: {
    conversation: CentralConversationDocument;
    flow: string;
    source: 'twilio_central' | 'admin_dashboard';
    aiState: Record<string, unknown>;
  }): Promise<HandoffSyncResult> {
    const handoffTarget = this.resolveHandoffTarget(params.flow, params.aiState);
    if (!handoffTarget) {
      return { toolCalls: [] };
    }

    const context = this.createBusinessContextFromCentralFlow(
      params.flow,
      params.aiState,
    );
    const targetBusinessId = this.asOptionalString(
      params.aiState.selectedBusinessId,
    );
    const targetProviderId = this.asOptionalString(
      params.aiState.selectedProviderId,
    );
    const now = new Date();

    const existing = await this.centralHandoffModel
      .findOne({ conversation: params.conversation._id })
      .exec();

    const payload = {
      conversation: params.conversation._id,
      flow: params.flow,
      source: params.source,
      handoffTarget,
      status: 'ready',
      targetBusinessId,
      targetProviderId,
      context,
      lastPreparedAt: now,
    };

    let handoffId = '';
    let created = false;

    if (existing) {
      await existing.updateOne({ $set: payload });
      handoffId = existing._id.toString();
    } else {
      const handoff = await this.centralHandoffModel.create({
        ...payload,
        firstPreparedAt: now,
      });
      handoffId = handoff._id.toString();
      created = true;
    }

    const toolCalls: CentralToolCallRecord[] = [
      {
        name: 'create_business_context_from_central_flow',
        arguments: {
          conversationId: params.conversation._id.toString(),
          flow: params.flow,
        },
        result: {
          context,
        },
        success: true,
      },
      {
        name: 'mark_handoff_target',
        arguments: {
          conversationId: params.conversation._id.toString(),
          handoffTarget,
        },
        result: {
          handoffId,
          handoffTarget,
          created,
        },
        success: true,
      },
    ];

    let draftSuffix: string | undefined;
    if (handoffTarget === 'business_mira_guest_flow') {
      toolCalls.push({
        name: 'handoff_to_business_mira',
        arguments: {
          handoffId,
          targetBusinessId,
          targetProviderId,
        },
        result: {
          handoffId,
          targetBusinessId,
          targetProviderId,
          status: 'ready',
        },
        success: true,
      });
      draftSuffix =
        " If you want, I can keep this moving with that business as the next step.";
    }

    return {
      toolCalls,
      draftSuffix,
      conversationPatch: {
        ...(targetBusinessId ? { selectedBusinessId: targetBusinessId } : {}),
        ...(targetProviderId ? { selectedProviderId: targetProviderId } : {}),
      },
      aiStatePatch: {
        handoffTarget,
      },
    };
  }

  private resolveHandoffTarget(
    flow: string,
    aiState: Record<string, unknown>,
  ): string | undefined {
    if (
      flow === 'guest_marketplace' &&
      typeof aiState.selectedBusinessId === 'string'
    ) {
      return 'business_mira_guest_flow';
    }

    if (typeof aiState.handoffTarget === 'string' && aiState.handoffTarget) {
      return aiState.handoffTarget;
    }

    return undefined;
  }

  private createBusinessContextFromCentralFlow(
    flow: string,
    aiState: Record<string, unknown>,
  ): Record<string, unknown> {
    const slots =
      aiState.collectedSlots && typeof aiState.collectedSlots === 'object'
        ? (aiState.collectedSlots as Record<string, unknown>)
        : {};

    return {
      flow,
      userType: this.asOptionalString(aiState.userType),
      accountType: this.asOptionalString(aiState.accountType),
      selectedBusinessId: this.asOptionalString(aiState.selectedBusinessId),
      selectedProviderId: this.asOptionalString(aiState.selectedProviderId),
      candidateBusinessIds: Array.isArray(aiState.candidateBusinessIds)
        ? aiState.candidateBusinessIds
        : [],
      candidateProviderIds: Array.isArray(aiState.candidateProviderIds)
        ? aiState.candidateProviderIds
        : [],
      service: this.asOptionalString(slots.service),
      location: this.asOptionalString(slots.location),
      preferredTime: this.asOptionalString(slots.preferredTime),
      providerPreference: this.asOptionalString(slots.providerPreference),
      budgetPreference: this.asOptionalString(slots.budgetPreference),
      businessTypePreference: this.asOptionalString(
        slots.businessTypePreference,
      ),
      businessName: this.asOptionalString(slots.businessName),
      city: this.asOptionalString(slots.city),
      interest: this.asOptionalString(slots.interest),
      issueType: this.asOptionalString(slots.issueType),
      issueSummary: this.asOptionalString(slots.issueSummary),
      providerTopic: this.asOptionalString(slots.providerTopic),
    };
  }

  private asOptionalString(value: unknown): string | undefined {
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
  }
}
