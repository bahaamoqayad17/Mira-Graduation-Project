import { Injectable, Logger } from '@nestjs/common';
import { MiraRunnerService } from './mira-runner.service';
import type { ChatRequest, ChatResponse } from '../conversation.types';

type PathTier = 'simple' | 'medium' | 'complex';
type ResponseKind = 'template' | 'informational' | 'transactional' | 'error';

@Injectable()
export class MiraConversationService {
  private readonly logger = new Logger(MiraConversationService.name);

  constructor(private readonly runnerService: MiraRunnerService) {}

  async handle(request: ChatRequest): Promise<ChatResponse> {
    const runtimeResult = await this.runnerService.run(request);
    const intent = this.resolveRuntimeIntent(
      runtimeResult.memory.conversationMode,
    );
    const responseKind = this.resolveRuntimeResponseKind(runtimeResult);
    const pathTier = this.resolveRuntimePathTier(runtimeResult);

    this.logger.log(
      `Runtime conversation handled intent=${intent} kind=${responseKind} tier=${pathTier} tools=${runtimeResult.toolExecutions.length}`,
    );

    return {
      response: runtimeResult.response,
      toolCalls: runtimeResult.toolExecutions.map((tool) => ({
        name: tool.name,
        arguments: tool.arguments,
        result: tool.result,
      })),
      usage: runtimeResult.usage,
      usageCalls: runtimeResult.usageCalls,
      conversationId: request.conversationId,
      responseMeta: {
        responseKey: this.buildResponseKey(intent, responseKind),
        intent,
        responseKind,
        pathTier,
        humanizationMode: 'full',
      },
    };
  }

  private buildResponseKey(intent: string, responseKind: ResponseKind): string {
    return `${intent}.${responseKind}.full`;
  }

  private inferResponseKind(
    response: string,
    fallback: Exclude<ResponseKind, 'error'>,
  ): ResponseKind {
    const normalized = (response ?? '').toLowerCase();
    if (!normalized) return fallback;
    if (
      normalized.includes('error') ||
      normalized.includes('failed') ||
      normalized.includes('sorry')
    ) {
      return 'error';
    }
    return fallback;
  }

  private resolveRuntimeIntent(conversationMode?: string): string {
    switch ((conversationMode ?? '').toLowerCase().trim()) {
      case 'booking':
      case 'availability':
        return 'booking';
      case 'payment':
        return 'payment_status';
      case 'waitlist':
        return 'waitlist';
      case 'onboarding':
        return 'onboarding';
      case 'assistance':
      case 'discovery':
      default:
        return 'general';
    }
  }

  private resolveRuntimeResponseKind(
    runtimeResult: Awaited<ReturnType<MiraRunnerService['run']>>,
  ): ResponseKind {
    const toolNames = runtimeResult.toolExecutions.map((tool) => tool.name);
    const scheduleActions = runtimeResult.toolExecutions
      .filter((tool) => tool.name === 'schedule_booking')
      .map((tool) =>
        String(tool.arguments.action ?? '')
          .toLowerCase()
          .trim(),
      );

    if (
      scheduleActions.some((action) =>
        ['schedule', 'reschedule', 'cancel'].includes(action),
      ) ||
      toolNames.includes('waitlist_management')
    ) {
      return this.inferResponseKind(runtimeResult.response, 'transactional');
    }

    if (
      scheduleActions.some((action) => action === 'get_bookings') ||
      toolNames.includes('get_availability') ||
      toolNames.includes('check_payment_status')
    ) {
      return this.inferResponseKind(runtimeResult.response, 'informational');
    }

    return this.inferResponseKind(runtimeResult.response, 'informational');
  }

  private resolveRuntimePathTier(
    runtimeResult: Awaited<ReturnType<MiraRunnerService['run']>>,
  ): PathTier {
    const toolNames = runtimeResult.toolExecutions.map((tool) => tool.name);
    if (
      toolNames.includes('schedule_booking') ||
      toolNames.includes('check_payment_status') ||
      toolNames.includes('waitlist_management')
    ) {
      return 'complex';
    }
    if (toolNames.includes('get_availability')) {
      return 'medium';
    }
    return runtimeResult.toolExecutions.length > 0 ? 'medium' : 'simple';
  }
}
