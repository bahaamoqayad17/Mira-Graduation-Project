import { Injectable } from '@nestjs/common';
import type { LLMMessage } from '../../../../llm/llm.service';
import type { MiraAgentContext } from '../../types/mira-agent.types';
import { buildMiraSharedRuntimePrompt } from '../../shared/mira-shared-policy.prompt';
import {
  MiraSpecialistExecutionResult,
  MiraSpecialistExecutionService,
} from '../../shared/mira-specialist-execution.service';
import { MIRA_EXISTING_BOOKING_SPECIALIST_PROMPT } from './mira-existing-booking-specialist.prompt';

@Injectable()
export class MiraExistingBookingSpecialistAgent {
  constructor(
    private readonly executionService: MiraSpecialistExecutionService,
  ) {}

  run(
    agentContext: MiraAgentContext,
    priorMessages: LLMMessage[],
  ): Promise<MiraSpecialistExecutionResult> {
    return this.executionService.run({
      agentName: 'existing_booking_specialist',
      systemPrompt: MIRA_EXISTING_BOOKING_SPECIALIST_PROMPT,
      runtimePrompt: buildMiraSharedRuntimePrompt(agentContext),
      priorMessages,
      agentContext,
      allowedToolNames: [
        'get_customer_bookings',
        'reschedule_booking',
        'cancel_booking',
        'get_availability',
      ],
      maxTurns: 3,
      maxCompletionTokens: 2200,
    });
  }
}
