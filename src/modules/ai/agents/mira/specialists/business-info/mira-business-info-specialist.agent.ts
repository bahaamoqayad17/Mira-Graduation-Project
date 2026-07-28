import { Injectable } from '@nestjs/common';
import type { LLMMessage } from '../../../../llm/llm.service';
import type { MiraAgentContext } from '../../types/mira-agent.types';
import { buildMiraSharedRuntimePrompt } from '../../shared/mira-shared-policy.prompt';
import {
  MiraSpecialistExecutionResult,
  MiraSpecialistExecutionService,
} from '../../shared/mira-specialist-execution.service';
import { MIRA_BUSINESS_INFO_SPECIALIST_PROMPT } from './mira-business-info-specialist.prompt';

@Injectable()
export class MiraBusinessInfoSpecialistAgent {
  constructor(
    private readonly executionService: MiraSpecialistExecutionService,
  ) {}

  run(
    agentContext: MiraAgentContext,
    priorMessages: LLMMessage[],
  ): Promise<MiraSpecialistExecutionResult> {
    return this.executionService.run({
      agentName: 'business_info_specialist',
      systemPrompt: MIRA_BUSINESS_INFO_SPECIALIST_PROMPT,
      runtimePrompt: buildMiraSharedRuntimePrompt(agentContext),
      priorMessages,
      agentContext,
      allowedToolNames: [],
      maxTurns: 2,
      maxCompletionTokens: 1200,
    });
  }
}
