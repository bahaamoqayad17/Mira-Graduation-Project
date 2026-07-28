import { Injectable, Logger } from '@nestjs/common';
import type {
  MiraAgentContext,
  MiraManagerTool,
} from '../../agents/mira/types/mira-agent.types';
import { ToolsService } from '../../tools/tools.service';

@Injectable()
export class MiraToolRegistryService {
  private readonly logger = new Logger(MiraToolRegistryService.name);

  constructor(private readonly toolsService: ToolsService) {}

  getManagerTools(): MiraManagerTool[] {
    return this.buildToolsFromDefinitions(this.toolsService.getToolDefinitions());
  }

  getToolsByNames(names: string[]): MiraManagerTool[] {
    const allowed = new Set(names);
    return this.buildToolsFromDefinitions(
      this.toolsService
        .getToolDefinitions()
        .filter((definition) => allowed.has(definition.function.name)),
    );
  }

  private buildToolsFromDefinitions(definitions: ReturnType<ToolsService['getToolDefinitions']>): MiraManagerTool[] {
    return definitions.map((definition) => ({
      definition,
      execute: async (
        args: Record<string, unknown>,
        agentContext: MiraAgentContext,
      ) => {
        const normalizedArgs = this.normalizeServiceArgs(args, agentContext);
        return this.toolsService.executeTool(
          definition.function.name,
          normalizedArgs,
          {
            businessId: agentContext.request.businessId,
            customerId: agentContext.request.customerId,
            conversationId: agentContext.request.conversationId,
          },
        );
      },
    }));
  }

  private normalizeServiceArgs(
    args: Record<string, unknown>,
    agentContext: MiraAgentContext,
  ): Record<string, unknown> {
    const normalized = { ...args };

    if (
      agentContext.request.customerId &&
      this.shouldUseContextCustomerId(normalized.customerId)
    ) {
      normalized.customerId = agentContext.request.customerId.toString();
    }

    if (typeof normalized.serviceId === 'string') {
      normalized.serviceId = this.resolveServiceId(
        normalized.serviceId,
        agentContext,
      );
    }

    if (Array.isArray(normalized.serviceIds)) {
      normalized.serviceIds = normalized.serviceIds.map((value) =>
        typeof value === 'string'
          ? this.resolveServiceId(value, agentContext)
          : value,
      );
    }

    return normalized;
  }

  private shouldUseContextCustomerId(value: unknown): boolean {
    if (typeof value !== 'string') {
      return true;
    }

    const candidate = value.trim();
    if (!candidate) {
      return true;
    }

    return !/^[a-f\d]{24}$/i.test(candidate);
  }

  private resolveServiceId(
    rawValue: string,
    agentContext: MiraAgentContext,
  ): string {
    const candidate = rawValue.trim();
    if (!candidate) return rawValue;

    const exactIdMatch = agentContext.baseContext.services?.find(
      (service) => service._id === candidate,
    );
    if (exactIdMatch) {
      return exactIdMatch._id;
    }

    const normalizedCandidate = candidate.toLowerCase();
    const exactNameMatch = agentContext.baseContext.services?.find(
      (service) => service.name.trim().toLowerCase() === normalizedCandidate,
    );
    if (exactNameMatch) {
      return exactNameMatch._id;
    }

    const repairedId = this.findClosestServiceId(candidate, agentContext);
    if (repairedId) {
      this.logger.log(
        `Corrected serviceId candidate "${candidate}" -> "${repairedId}"`,
      );
      return repairedId;
    }

    return rawValue;
  }

  private findClosestServiceId(
    candidate: string,
    agentContext: MiraAgentContext,
  ): string | undefined {
    const normalizedCandidate = candidate
      .trim()
      .toLowerCase()
      .replace(/[^a-f0-9]/g, '');
    if (!normalizedCandidate) {
      return undefined;
    }

    const services = agentContext.baseContext.services ?? [];

    const prefixMatches = services.filter((service) => {
      const serviceId = service._id.toLowerCase();
      return (
        (normalizedCandidate.length >= 24 &&
          normalizedCandidate.startsWith(serviceId)) ||
        (serviceId.startsWith(normalizedCandidate) &&
          normalizedCandidate.length >= 20)
      );
    });
    if (prefixMatches.length === 1) {
      return prefixMatches[0]._id;
    }

    const oneEditMatches = services.filter((service) =>
      this.areOneEditApart(normalizedCandidate, service._id.toLowerCase()),
    );
    if (oneEditMatches.length === 1) {
      return oneEditMatches[0]._id;
    }

    return undefined;
  }

  private areOneEditApart(a: string, b: string): boolean {
    if (a === b) {
      return true;
    }

    const lengthDiff = Math.abs(a.length - b.length);
    if (lengthDiff > 1) {
      return false;
    }

    let i = 0;
    let j = 0;
    let edits = 0;

    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        i++;
        j++;
        continue;
      }

      edits++;
      if (edits > 1) {
        return false;
      }

      if (a.length > b.length) {
        i++;
      } else if (b.length > a.length) {
        j++;
      } else {
        i++;
        j++;
      }
    }

    if (i < a.length || j < b.length) {
      edits++;
    }

    return edits <= 1;
  }
}
