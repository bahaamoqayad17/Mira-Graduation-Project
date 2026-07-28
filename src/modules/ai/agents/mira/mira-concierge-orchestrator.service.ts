import { Injectable } from '@nestjs/common';
import type { LLMMessage } from '../../llm/llm.service';
import { MiraTraceService } from '../../agent-runtime/services/mira-trace.service';
import { MiraFormatterAgent } from './mira-formatter.agent';
import { MiraRouterAgent } from './router/mira-router.agent';
import { MiraBusinessInfoSpecialistAgent } from './specialists/business-info/mira-business-info-specialist.agent';
import { MiraExistingBookingSpecialistAgent } from './specialists/existing-booking/mira-existing-booking-specialist.agent';
import { MiraNewBookingSpecialistAgent } from './specialists/new-booking/mira-new-booking-specialist.agent';
import { MiraWaitlistPaymentSpecialistAgent } from './specialists/waitlist-payment/mira-waitlist-payment-specialist.agent';
import { MiraSpecialistExecutionResult } from './shared/mira-specialist-execution.service';
import type {
  MiraAgentContext,
  MiraAgentMemoryState,
  MiraManagerRunResult,
  MiraRouteDecision,
  MiraToolExecutionRecord,
} from './types/mira-agent.types';

@Injectable()
export class MiraConciergeOrchestratorService {
  constructor(
    private readonly routerAgent: MiraRouterAgent,
    private readonly newBookingAgent: MiraNewBookingSpecialistAgent,
    private readonly existingBookingAgent: MiraExistingBookingSpecialistAgent,
    private readonly businessInfoAgent: MiraBusinessInfoSpecialistAgent,
    private readonly waitlistPaymentAgent: MiraWaitlistPaymentSpecialistAgent,
    private readonly formatterAgent: MiraFormatterAgent,
    private readonly traceService: MiraTraceService,
  ) {}

  async run(
    agentContext: MiraAgentContext,
    priorMessages: LLMMessage[],
  ): Promise<MiraManagerRunResult> {
    const routeDecision = await this.routerAgent.route(
      agentContext,
      priorMessages,
    );

    this.traceService.logManagerStep({
      phase: 'router_selected_specialist',
      route: routeDecision.route,
      reason: routeDecision.reason,
    });

    const specialistResult = await this.runSpecialist(
      routeDecision,
      agentContext,
      priorMessages,
    );

    const usage = { ...specialistResult.usage };
    const usageCalls = [...specialistResult.usageCalls];
    let finalResponse = specialistResult.response?.trim() || '';

    if (specialistResult.toolExecutions.length > 0) {
      const formatterResult = await this.formatterAgent.formatToolResult(
        specialistResult.toolExecutions,
      );
      usage.promptTokens += formatterResult.usage.promptTokens;
      usage.completionTokens += formatterResult.usage.completionTokens;
      usage.totalTokens += formatterResult.usage.totalTokens;
      usageCalls.push(...(formatterResult.usageCalls ?? []));
      if (formatterResult.response?.trim()) {
        finalResponse = formatterResult.response.trim();
      }
    }

    if (!finalResponse) {
      finalResponse =
        specialistResult.toolExecutions.length > 0
          ? 'I pulled together the latest details, but had trouble formatting the final response. Please send that once more.'
          : 'I had trouble completing that request. Please send that once more.';
    }

    const isGuestCustomer = this.isGuestCustomer(
      agentContext.baseContext.customer?.name,
    );
    const inferredPendingAction = this.inferPendingAction(
      specialistResult.toolExecutions,
      isGuestCustomer,
    );

    const nextMemory: MiraAgentMemoryState = {
      ...agentContext.memory,
      schemaVersion: 'agent_runtime.v1',
      introduced:
        agentContext.memory.introduced === true ||
        priorMessages.some((message) => message.role === 'assistant') ||
        !!finalResponse.trim(),
      providerKind: agentContext.provider.kind,
      conversationMode:
        this.inferConversationMode(
          routeDecision,
          specialistResult.toolExecutions,
        ) ?? agentContext.memory.conversationMode,
      pendingAction:
        inferredPendingAction !== undefined
          ? inferredPendingAction
          : (agentContext.memory.pendingAction ?? null),
      lastIntent: routeDecision.route,
      ...this.inferDiscussionState(
        agentContext,
        specialistResult.toolExecutions,
        finalResponse,
      ),
      ...this.inferSelectedBookingState(
        specialistResult.toolExecutions,
        agentContext.memory,
      ),
      lastToolNames: specialistResult.toolExecutions.map((tool) => tool.name),
      updatedAt: new Date().toISOString(),
    };

    return {
      response: finalResponse,
      usage,
      usageCalls,
      toolExecutions: specialistResult.toolExecutions,
      memory: nextMemory,
    };
  }

  private runSpecialist(
    routeDecision: MiraRouteDecision,
    agentContext: MiraAgentContext,
    priorMessages: LLMMessage[],
  ): Promise<MiraSpecialistExecutionResult> {
    switch (routeDecision.route) {
      case 'new_booking':
        return this.newBookingAgent.run(agentContext, priorMessages);
      case 'existing_booking':
        return this.existingBookingAgent.run(agentContext, priorMessages);
      case 'waitlist_payment':
        return this.waitlistPaymentAgent.run(agentContext, priorMessages);
      case 'business_info':
      case 'general_assistance':
      default:
        return this.businessInfoAgent.run(agentContext, priorMessages);
    }
  }

  private inferConversationMode(
    routeDecision: MiraRouteDecision,
    toolExecutions: MiraToolExecutionRecord[],
  ): string | undefined {
    const names = toolExecutions.map((tool) => tool.name);
    if (
      names.includes('schedule_booking') ||
      names.includes('get_customer_bookings') ||
      names.includes('reschedule_booking') ||
      names.includes('cancel_booking')
    ) {
      return 'booking';
    }
    if (names.includes('get_availability')) return 'availability';
    if (names.includes('update_customer_identity')) return 'onboarding';
    if (names.includes('check_payment_status')) return 'payment';
    if (names.includes('waitlist_management')) return 'waitlist';

    switch (routeDecision.route) {
      case 'new_booking':
      case 'existing_booking':
        return 'booking';
      case 'waitlist_payment':
        return 'waitlist';
      case 'business_info':
      case 'general_assistance':
      default:
        return 'assistance';
    }
  }

  private isGuestCustomer(name?: string): boolean {
    const normalized = (name ?? '').trim().toLowerCase();
    return !normalized || normalized === 'guest';
  }

  private inferDiscussionState(
    agentContext: MiraAgentContext,
    toolExecutions: MiraToolExecutionRecord[],
    finalResponse: string,
  ): Pick<
    MiraAgentMemoryState,
    'lastServiceDiscussed' | 'lastServiceIdsDiscussed' | 'lastCategoryDiscussed'
  > {
    type ContextService = NonNullable<
      MiraAgentContext['baseContext']['services']
    >[number];

    const serviceById = new Map(
      (agentContext.baseContext.services ?? []).map((service) => [
        service._id,
        service,
      ]),
    );

    for (const execution of [...toolExecutions].reverse()) {
      const candidateIds = this.extractServiceIds(execution.arguments);
      const matchedServices = candidateIds
        .map((serviceId) => serviceById.get(serviceId))
        .filter((service): service is ContextService => !!service);
      if (matchedServices.length > 0) {
        const firstMatchedService = matchedServices[0];
        return {
          lastServiceDiscussed: matchedServices
            .map((service) => service.name)
            .join(' + '),
          lastServiceIdsDiscussed: matchedServices.map(
            (service) => service._id,
          ),
          lastCategoryDiscussed:
            matchedServices.length === 1
              ? (firstMatchedService?.category?.name ?? undefined)
              : agentContext.memory.lastCategoryDiscussed,
        };
      }
    }

    const matchedServices = this.findMentionedServices(
      `${agentContext.request.message}\n${finalResponse}`,
      agentContext,
    );
    if (matchedServices.length > 0) {
      const firstMatchedService = matchedServices[0];
      return {
        lastServiceDiscussed: matchedServices
          .map((service) => service.name)
          .join(' + '),
        lastServiceIdsDiscussed: matchedServices.map((service) => service._id),
        lastCategoryDiscussed:
          matchedServices.length === 1
            ? (firstMatchedService?.category?.name ?? undefined)
            : agentContext.memory.lastCategoryDiscussed,
      };
    }

    const matchedCategory = this.findUniqueMentionedCategory(
      `${agentContext.request.message}\n${finalResponse}`,
      agentContext,
    );
    if (matchedCategory) {
      return {
        lastServiceDiscussed: agentContext.memory.lastServiceDiscussed,
        lastServiceIdsDiscussed: agentContext.memory.lastServiceIdsDiscussed,
        lastCategoryDiscussed: matchedCategory.name,
      };
    }

    return {
      lastServiceDiscussed: agentContext.memory.lastServiceDiscussed,
      lastServiceIdsDiscussed: agentContext.memory.lastServiceIdsDiscussed,
      lastCategoryDiscussed: agentContext.memory.lastCategoryDiscussed,
    };
  }

  private inferSelectedBookingState(
    toolExecutions: MiraToolExecutionRecord[],
    memory: MiraAgentMemoryState,
  ): Pick<
    MiraAgentMemoryState,
    | 'lastSelectedBookingId'
    | 'lastSelectedBookingStartAt'
    | 'lastSelectedBookingLabel'
  > {
    for (const execution of [...toolExecutions].reverse()) {
      if (
        ![
          'schedule_booking',
          'get_customer_bookings',
          'reschedule_booking',
          'cancel_booking',
        ].includes(execution.name) ||
        !execution.result?.success
      ) {
        continue;
      }

      const args = execution.arguments;
      const data =
        execution.result.data &&
        typeof execution.result.data === 'object' &&
        !Array.isArray(execution.result.data)
          ? (execution.result.data as Record<string, unknown>)
          : undefined;

      if (execution.name === 'get_customer_bookings') {
        const bookings = Array.isArray(data?.bookings)
          ? (data.bookings as Array<Record<string, unknown>>)
          : [];
        if (bookings.length === 1) {
          const booking = bookings[0];
          const bookingId =
            typeof booking._id === 'string' ? booking._id : undefined;
          const startAt =
            typeof booking.startAt === 'string' ? booking.startAt : undefined;
          const serviceName =
            typeof booking.serviceName === 'string'
              ? booking.serviceName
              : 'Appointment';
          const providerName =
            typeof booking.providerName === 'string'
              ? booking.providerName
              : undefined;
          return {
            lastSelectedBookingId: bookingId,
            lastSelectedBookingStartAt: startAt,
            lastSelectedBookingLabel: providerName
              ? `${serviceName} By ${providerName}`
              : serviceName,
          };
        }
      }

      const bookingId =
        typeof data?._id === 'string'
          ? data._id
          : typeof args.bookingId === 'string'
            ? args.bookingId
            : undefined;
      if (!bookingId) {
        continue;
      }

      const startAt =
        typeof data?.startAt === 'string'
          ? data.startAt
          : memory.lastSelectedBookingStartAt;
      return {
        lastSelectedBookingId: bookingId,
        lastSelectedBookingStartAt: startAt,
        lastSelectedBookingLabel:
          memory.lastSelectedBookingLabel ?? memory.lastServiceDiscussed,
      };
    }

    return {
      lastSelectedBookingId: memory.lastSelectedBookingId,
      lastSelectedBookingStartAt: memory.lastSelectedBookingStartAt,
      lastSelectedBookingLabel: memory.lastSelectedBookingLabel,
    };
  }

  private extractServiceIds(args: Record<string, unknown>): string[] {
    const out: string[] = [];
    if (typeof args.serviceId === 'string' && args.serviceId.trim()) {
      out.push(args.serviceId.trim());
    }
    if (Array.isArray(args.serviceIds)) {
      out.push(
        ...args.serviceIds
          .filter((value): value is string => typeof value === 'string')
          .map((value) => value.trim())
          .filter(Boolean),
      );
    }
    return out;
  }

  private inferPendingAction(
    toolExecutions: MiraToolExecutionRecord[],
    isGuestCustomer: boolean,
  ): string | null | undefined {
    if (toolExecutions.length === 0) {
      return undefined;
    }

    for (const execution of [...toolExecutions].reverse()) {
      if (
        !['schedule_booking', 'reschedule_booking', 'cancel_booking'].includes(
          execution.name,
        ) ||
        !execution.result?.success
      ) {
        continue;
      }

      const data =
        execution.result.data &&
        typeof execution.result.data === 'object' &&
        !Array.isArray(execution.result.data)
          ? (execution.result.data as Record<string, unknown>)
          : undefined;

      if (data?.requiresSavedCardConfirmation === true) {
        return 'confirm_saved_card_charge';
      }

      if (data?.paymentRequired === true) {
        return 'complete_booking_payment';
      }

      return null;
    }

    for (const execution of [...toolExecutions].reverse()) {
      if (
        execution.name !== 'update_customer_identity' ||
        !execution.result?.success
      ) {
        continue;
      }

      const data =
        execution.result.data &&
        typeof execution.result.data === 'object' &&
        !Array.isArray(execution.result.data)
          ? (execution.result.data as Record<string, unknown>)
          : undefined;

      if (data?.identityComplete === true) {
        return null;
      }

      const missingFields = Array.isArray(data?.missingFields)
        ? data.missingFields
        : [];
      if (missingFields.length > 0) {
        return 'capture_customer_identity';
      }
    }

    return isGuestCustomer ? 'capture_customer_identity' : undefined;
  }

  private findMentionedServices(text: string, agentContext: MiraAgentContext) {
    const haystack = text.toLowerCase();
    return (agentContext.baseContext.services ?? []).filter((service) =>
      haystack.includes(service.name.toLowerCase()),
    );
  }

  private findUniqueMentionedCategory(
    text: string,
    agentContext: MiraAgentContext,
  ) {
    const haystack = text.toLowerCase();
    const matches = (agentContext.baseContext.categories ?? []).filter(
      (category) => haystack.includes(category.name.toLowerCase()),
    );
    return matches.length === 1 ? matches[0] : undefined;
  }
}
