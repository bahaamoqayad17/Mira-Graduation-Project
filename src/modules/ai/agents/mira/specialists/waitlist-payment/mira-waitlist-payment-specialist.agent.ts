import { Injectable } from '@nestjs/common';
import type { LLMMessage } from '../../../../llm/llm.service';
import type { MiraAgentContext } from '../../types/mira-agent.types';
import { buildMiraSharedRuntimePrompt } from '../../shared/mira-shared-policy.prompt';
import {
  MiraSpecialistExecutionResult,
  MiraSpecialistExecutionService,
} from '../../shared/mira-specialist-execution.service';
import { MIRA_WAITLIST_PAYMENT_SPECIALIST_PROMPT } from './mira-waitlist-payment-specialist.prompt';

@Injectable()
export class MiraWaitlistPaymentSpecialistAgent {
  constructor(
    private readonly executionService: MiraSpecialistExecutionService,
  ) {}

  run(
    agentContext: MiraAgentContext,
    priorMessages: LLMMessage[],
  ): Promise<MiraSpecialistExecutionResult> {
    return this.executionService.run({
      agentName: 'waitlist_payment_specialist',
      systemPrompt: MIRA_WAITLIST_PAYMENT_SPECIALIST_PROMPT,
      runtimePrompt: buildMiraSharedRuntimePrompt(agentContext),
      priorMessages,
      agentContext,
      allowedToolNames: [
        'check_payment_status',
        'waitlist_management',
        'get_availability',
      ],
      maxTurns: 3,
      maxCompletionTokens: 1800,
    });
  }
}
