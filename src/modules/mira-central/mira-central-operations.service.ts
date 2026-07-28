import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  CentralConversationDocument,
} from './schemas/central-conversation.schema';
import {
  CentralLead,
  CentralLeadDocument,
} from './schemas/central-lead.schema';
import {
  CentralSupportIntake,
  CentralSupportIntakeDocument,
} from './schemas/central-support-intake.schema';

type ToolCallRecord = {
  name: string;
  arguments?: Record<string, unknown>;
  result?: Record<string, unknown>;
  success?: boolean;
};

type LeadSyncResult = {
  toolCalls: ToolCallRecord[];
  draftSuffix?: string;
  conversationPatch?: Record<string, unknown>;
  aiStatePatch?: Record<string, unknown>;
};

type SupportSyncResult = LeadSyncResult;

@Injectable()
export class MiraCentralOperationsService {
  constructor(
    @InjectModel(CentralLead.name)
    private readonly centralLeadModel: Model<CentralLeadDocument>,
    @InjectModel(CentralSupportIntake.name)
    private readonly centralSupportIntakeModel: Model<CentralSupportIntakeDocument>,
  ) {}

  async syncLead(params: {
    conversation: CentralConversationDocument;
    source: 'twilio_central' | 'admin_dashboard';
    phoneNumber?: string;
    displayName?: string;
    aiState: Record<string, unknown>;
  }): Promise<LeadSyncResult> {
    const slots = this.toRecord(params.aiState.collectedSlots);
    const businessName = this.asOptionalString(slots.businessName);
    const businessType = this.asOptionalString(slots.businessType);
    const city = this.asOptionalString(slots.city);
    const interest = this.asOptionalString(slots.interest);

    if (!businessName || !businessType || !city || !interest) {
      return { toolCalls: [] };
    }

    const now = new Date();
    const existing = await this.centralLeadModel
      .findOne({ conversation: params.conversation._id })
      .exec();

    const payload = {
      conversation: params.conversation._id,
      phoneNumber: params.phoneNumber ?? params.conversation.phoneNumber,
      displayName: params.displayName ?? params.conversation.displayName,
      source: params.source,
      status: 'qualified',
      businessName,
      businessType,
      city,
      teamSize: this.asOptionalNumber(slots.teamSize),
      interest,
      summary: this.buildLeadSummary({
        businessName,
        businessType,
        city,
        teamSize: this.asOptionalNumber(slots.teamSize),
        interest,
      }),
      lastCapturedAt: now,
    };

    let leadId = '';
    let created = false;

    if (existing) {
      await existing.updateOne({
        $set: payload,
      });
      leadId = existing._id.toString();
    } else {
      const createdLead = await this.centralLeadModel.create({
        ...payload,
        firstCapturedAt: now,
      });
      leadId = createdLead._id.toString();
      created = true;
    }

    const toolCalls: ToolCallRecord[] = [
      {
        name: created ? 'create_central_lead' : 'update_central_lead',
        arguments: {
          conversationId: params.conversation._id.toString(),
          businessName,
          businessType,
          city,
        },
        result: {
          leadId,
          status: 'qualified',
        },
        success: true,
      },
      {
        name: 'mark_lead_interest',
        arguments: {
          leadId,
          interest,
        },
        result: {
          leadId,
          interest,
        },
        success: true,
      },
    ];

    if (interest === 'demo') {
      toolCalls.push({
        name: 'schedule_demo_intent',
        arguments: {
          leadId,
        },
        result: {
          leadId,
          intent: 'demo',
        },
        success: true,
      });
    }

    return {
      toolCalls,
      draftSuffix:
        " I've captured your details so the Mira team can follow up from here.",
      conversationPatch: {
        leadType: interest,
      },
      aiStatePatch: {
        leadStatus: 'captured',
        handoffTarget: interest === 'demo' ? 'sales_demo' : 'sales_follow_up',
      },
    };
  }

  async syncSupportIntake(params: {
    conversation: CentralConversationDocument;
    flow: 'support' | 'provider_help';
    source: 'twilio_central' | 'admin_dashboard';
    phoneNumber?: string;
    displayName?: string;
    aiState: Record<string, unknown>;
  }): Promise<SupportSyncResult> {
    const slots = this.toRecord(params.aiState.collectedSlots);
    const accountType =
      params.flow === 'provider_help'
        ? 'provider'
        : this.asOptionalString(slots.accountType);
    const issueType =
      params.flow === 'provider_help'
        ? this.asOptionalString(slots.providerTopic)
        : this.asOptionalString(slots.issueType);
    const issueSummary =
      params.flow === 'provider_help'
        ? this.buildProviderHelpSummary(slots)
        : this.asOptionalString(slots.issueSummary);

    if (!accountType || !issueType || !issueSummary) {
      return { toolCalls: [] };
    }

    const now = new Date();
    const businessName = this.asOptionalString(slots.businessName);
    const providerTopic = this.asOptionalString(slots.providerTopic);
    const existing = await this.centralSupportIntakeModel
      .findOne({ conversation: params.conversation._id })
      .exec();

    const payload = {
      conversation: params.conversation._id,
      phoneNumber: params.phoneNumber ?? params.conversation.phoneNumber,
      displayName: params.displayName ?? params.conversation.displayName,
      flow: params.flow,
      source: params.source,
      status: 'triaged',
      accountType,
      issueType,
      issueSummary,
      urgency: this.asOptionalString(slots.urgency),
      businessName,
      providerTopic,
      summary: this.buildSupportSummary({
        accountType,
        issueType,
        issueSummary,
        businessName,
        providerTopic,
      }),
      lastCapturedAt: now,
    };

    let intakeId = '';
    let created = false;

    if (existing) {
      await existing.updateOne({
        $set: payload,
      });
      intakeId = existing._id.toString();
    } else {
      const createdIntake = await this.centralSupportIntakeModel.create({
        ...payload,
        firstCapturedAt: now,
      });
      intakeId = createdIntake._id.toString();
      created = true;
    }

    const toolCalls: ToolCallRecord[] = [
      {
        name: created
          ? 'create_central_support_intake'
          : 'update_central_support_intake',
        arguments: {
          conversationId: params.conversation._id.toString(),
          flow: params.flow,
          accountType,
          issueType,
        },
        result: {
          supportIntakeId: intakeId,
          status: 'triaged',
        },
        success: true,
      },
      {
        name: 'link_conversation_to_support_case',
        arguments: {
          conversationId: params.conversation._id.toString(),
          supportIntakeId: intakeId,
        },
        result: {
          supportIntakeId: intakeId,
          linked: true,
        },
        success: true,
      },
    ];

    return {
      toolCalls,
      draftSuffix:
        " I've logged enough to continue this on the support side.",
      aiStatePatch: {
        supportStatus: 'intake_created',
        handoffTarget: 'support_ops',
      },
    };
  }

  private buildLeadSummary(input: {
    businessName: string;
    businessType: string;
    city: string;
    teamSize?: number;
    interest: string;
  }): string {
    const teamPart =
      typeof input.teamSize === 'number'
        ? ` Team size: about ${input.teamSize}.`
        : '';
    return `${input.businessName} is a ${input.businessType} in ${input.city}. Interest: ${input.interest}.${teamPart}`.trim();
  }

  private buildSupportSummary(input: {
    accountType: string;
    issueType: string;
    issueSummary: string;
    businessName?: string;
    providerTopic?: string;
  }): string {
    const businessPart = input.businessName
      ? ` Business: ${input.businessName}.`
      : '';
    const providerPart = input.providerTopic
      ? ` Provider topic: ${input.providerTopic}.`
      : '';
    return `${input.accountType} issue about ${input.issueType}. ${input.issueSummary}.${businessPart}${providerPart}`.trim();
  }

  private buildProviderHelpSummary(
    slots: Record<string, unknown>,
  ): string | undefined {
    const providerTopic = this.asOptionalString(slots.providerTopic);
    const businessName = this.asOptionalString(slots.businessName);

    if (!providerTopic || !businessName) {
      return undefined;
    }

    return `Provider help request about ${providerTopic} for ${businessName}`;
  }

  private toRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : {};
  }

  private asOptionalString(value: unknown): string | undefined {
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
  }

  private asOptionalNumber(value: unknown): number | undefined {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
    if (typeof value === 'string' && value.trim()) {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : undefined;
    }
    return undefined;
  }
}
