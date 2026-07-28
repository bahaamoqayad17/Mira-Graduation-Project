import { Injectable } from '@nestjs/common';
import type { LLMMessage } from '../../../../llm/llm.service';
import type { MiraAgentContext } from '../../types/mira-agent.types';
import { buildMiraSharedRuntimePrompt } from '../../shared/mira-shared-policy.prompt';
import {
  MiraSpecialistExecutionResult,
  MiraSpecialistExecutionService,
} from '../../shared/mira-specialist-execution.service';
import { MIRA_NEW_BOOKING_SPECIALIST_PROMPT } from './mira-new-booking-specialist.prompt';

@Injectable()
export class MiraNewBookingSpecialistAgent {
  constructor(
    private readonly executionService: MiraSpecialistExecutionService,
  ) {}

  run(
    agentContext: MiraAgentContext,
    priorMessages: LLMMessage[],
  ): Promise<MiraSpecialistExecutionResult> {
    return this.executionService.run({
      agentName: 'new_booking_specialist',
      systemPrompt: MIRA_NEW_BOOKING_SPECIALIST_PROMPT,
      runtimePrompt: buildMiraSharedRuntimePrompt(agentContext),
      priorMessages,
      agentContext,
      allowedToolNames: [
        'get_availability',
        'schedule_booking',
        'update_customer_identity',
      ],
      llmScope: 'specialist_new_booking',
      maxTurns: 3,
      maxCompletionTokens: 2200,
      stopAfterToolCall: true,
    });
  }
}
