import { Injectable, Logger } from '@nestjs/common';
import { MiraRunnerService } from './mira-runner.service';
import type { ChatRequest, ChatResponse } from '../conversation.types';

@Injectable()
export class MiraConversationService {
  private readonly logger = new Logger(MiraConversationService.name);

  constructor(private readonly runnerService: MiraRunnerService) {}

  async handle(request: ChatRequest): Promise<ChatResponse> {
    const runtimeResult = await this.runnerService.run(request);
    this.logger.log(
      `Runtime conversation handled tools=${runtimeResult.toolExecutions.length}`,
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
    };
  }
}
