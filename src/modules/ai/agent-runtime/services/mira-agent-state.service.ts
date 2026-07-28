import { Injectable } from '@nestjs/common';
import { Types } from 'mongoose';
import { ConversationsService } from '../../../conversations/conversations.service';
import type { MiraAgentMemoryState } from '../../agents/mira/types/mira-agent.types';

@Injectable()
export class MiraAgentStateService {
  constructor(private readonly conversationsService: ConversationsService) {}

  async load(
    conversationId?: Types.ObjectId,
  ): Promise<MiraAgentMemoryState | undefined> {
    if (!conversationId) return undefined;
    const aiState = await this.conversationsService.getAIState(conversationId);
    const runtime = aiState?.agentRuntime;
    if (!runtime || typeof runtime !== 'object') return undefined;

    const raw = runtime;
    return {
      schemaVersion: 'agent_runtime.v1',
      introduced: raw.introduced === true,
      conversationMode:
        typeof raw.conversationMode === 'string'
          ? raw.conversationMode
          : undefined,
      lastIntent:
        typeof raw.lastIntent === 'string' ? raw.lastIntent : undefined,
      lastResponseKey:
        typeof raw.lastResponseKey === 'string'
          ? raw.lastResponseKey
          : undefined,
      lastToolNames: Array.isArray(raw.lastToolNames)
        ? raw.lastToolNames
            .filter((entry): entry is string => typeof entry === 'string')
            .slice(0, 10)
        : undefined,
      lastServiceDiscussed:
        typeof raw.lastServiceDiscussed === 'string'
          ? raw.lastServiceDiscussed
          : undefined,
      lastServiceIdsDiscussed: Array.isArray(raw.lastServiceIdsDiscussed)
        ? raw.lastServiceIdsDiscussed
            .filter((entry): entry is string => typeof entry === 'string')
            .slice(0, 10)
        : undefined,
      lastCategoryDiscussed:
        typeof raw.lastCategoryDiscussed === 'string'
          ? raw.lastCategoryDiscussed
          : undefined,
      lastSelectedBookingId:
        typeof raw.lastSelectedBookingId === 'string'
          ? raw.lastSelectedBookingId
          : undefined,
      lastSelectedBookingStartAt:
        typeof raw.lastSelectedBookingStartAt === 'string'
          ? raw.lastSelectedBookingStartAt
          : undefined,
      lastSelectedBookingLabel:
        typeof raw.lastSelectedBookingLabel === 'string'
          ? raw.lastSelectedBookingLabel
          : undefined,
      providerKind:
        raw.providerKind === 'square' || raw.providerKind === 'native'
          ? raw.providerKind
          : undefined,
      pendingAction:
        typeof raw.pendingAction === 'string'
          ? raw.pendingAction
          : raw.pendingAction === null
            ? null
            : undefined,
      updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
    };
  }

  async save(
    conversationId: Types.ObjectId | undefined,
    state: MiraAgentMemoryState,
  ): Promise<void> {
    if (!conversationId) return;
    const current = await this.conversationsService.getAIState(conversationId);
    await this.conversationsService.updateAIState(conversationId, {
      ...(current ?? {}),
      schemaVersion: current?.schemaVersion ?? 'ai_state.v1',
      updatedAt: new Date(),
      agentRuntime: {
        ...state,
        schemaVersion: 'agent_runtime.v1',
        updatedAt: new Date().toISOString(),
      },
    });
  }
}
