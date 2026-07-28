import { Injectable } from '@nestjs/common';
import type {
  ToolDefinition,
  ToolResult,
} from '../ai/tools/interfaces/tool.interface';
import { CentralMarketplaceService } from './central-marketplace.service';
import type {
  MiraCentralAgentContext,
  MiraCentralTool,
} from './agents/shared';

type CentralMarketplaceSearchCriteria = {
  service?: string;
  location?: string;
  preferredTime?: string;
  providerPreference?: string;
  budgetPreference?: string;
  businessTypePreference?: string;
  targetBusinessName?: string;
  targetProviderName?: string;
};

@Injectable()
export class MiraCentralToolRegistryService {
  constructor(
    private readonly marketplaceService: CentralMarketplaceService,
  ) {}

  getGuestMarketplaceTools(): MiraCentralTool[] {
    return [
      this.buildBrowseMarketplaceBusinessesTool(),
      this.buildSearchMarketplaceBusinessesTool(),
      this.buildSearchMarketplaceProvidersTool(),
      this.buildSearchMarketplaceServicesTool(),
      this.buildGetMarketplaceBusinessProfileTool(),
      this.buildGetMarketplaceProviderProfileTool(),
    ];
  }

  private buildBrowseMarketplaceBusinessesTool(): MiraCentralTool {
    const definition: ToolDefinition = {
      type: 'function',
      function: {
        name: 'browse_marketplace_businesses',
        description:
          'Browse a few real businesses in the Mira marketplace when the guest asks what businesses or shops are available in general.',
        parameters: {
          type: 'object',
          properties: {
            limit: { type: 'number' },
          },
        },
      },
    };

    return {
      definition,
      execute: async (
        args: Record<string, unknown>,
      ): Promise<ToolResult> => {
        const limit = this.normalizeLimit(args.limit, 4, 1, 6);
        const businesses =
          await this.marketplaceService.browseMarketplaceBusinesses({ limit });

        return {
          success: true,
          data: {
            count: businesses.length,
            businesses,
          },
        };
      },
    };
  }

  private buildSearchMarketplaceBusinessesTool(): MiraCentralTool {
    const definition: ToolDefinition = {
      type: 'function',
      function: {
        name: 'search_marketplace_businesses',
        description:
          'Search marketplace businesses for the guest using service, area, business type, budget, or direct business/provider names.',
        parameters: {
          type: 'object',
          properties: {
            service: { type: 'string' },
            location: { type: 'string' },
            preferredTime: { type: 'string' },
            providerPreference: { type: 'string' },
            budgetPreference: { type: 'string' },
            businessTypePreference: { type: 'string' },
            targetBusinessName: { type: 'string' },
            targetProviderName: { type: 'string' },
            limit: { type: 'number' },
          },
        },
      },
    };

    return {
      definition,
      execute: async (
        args: Record<string, unknown>,
        context: MiraCentralAgentContext,
      ): Promise<ToolResult> => {
        const criteria = this.normalizeSearchCriteria(args, context);
        const limit = this.normalizeLimit(args.limit, 3, 1, 6);
        const candidates =
          await this.marketplaceService.searchMarketplaceBusinesses(criteria, {
            limit,
          });
        const ranked =
          this.marketplaceService.rankMarketplaceCandidates(criteria, candidates);

        return {
          success: true,
          data: {
            criteriaUsed: criteria,
            count: ranked.length,
            candidates: ranked,
          },
        };
      },
    };
  }

  private buildSearchMarketplaceProvidersTool(): MiraCentralTool {
    const definition: ToolDefinition = {
      type: 'function',
      function: {
        name: 'search_marketplace_providers',
        description:
          'Search marketplace providers for the guest using provider name, service, location, or candidate businesses.',
        parameters: {
          type: 'object',
          properties: {
            service: { type: 'string' },
            location: { type: 'string' },
            providerPreference: { type: 'string' },
            targetProviderName: { type: 'string' },
            businessIds: {
              type: 'array',
              items: { type: 'string' },
            },
            limit: { type: 'number' },
          },
        },
      },
    };

    return {
      definition,
      execute: async (
        args: Record<string, unknown>,
        context: MiraCentralAgentContext,
      ): Promise<ToolResult> => {
        const criteria = this.normalizeSearchCriteria(args, context);
        const businessIds = this.normalizeBusinessIds(args, context);
        const limit = this.normalizeLimit(args.limit, 6, 1, 10);
        const providers =
          await this.marketplaceService.searchMarketplaceProviders(criteria, {
            businessIds,
            limit,
          });

        return {
          success: true,
          data: {
            criteriaUsed: criteria,
            businessIdsUsed: businessIds,
            count: providers.length,
            providers,
          },
        };
      },
    };
  }

  private buildSearchMarketplaceServicesTool(): MiraCentralTool {
    const definition: ToolDefinition = {
      type: 'function',
      function: {
        name: 'search_marketplace_services',
        description:
          'Search marketplace services for the guest using service keywords and optional candidate businesses.',
        parameters: {
          type: 'object',
          properties: {
            service: { type: 'string' },
            businessIds: {
              type: 'array',
              items: { type: 'string' },
            },
            limit: { type: 'number' },
          },
        },
      },
    };

    return {
      definition,
      execute: async (
        args: Record<string, unknown>,
        context: MiraCentralAgentContext,
      ): Promise<ToolResult> => {
        const criteria = this.normalizeSearchCriteria(args, context);
        const businessIds = this.normalizeBusinessIds(args, context);
        const limit = this.normalizeLimit(args.limit, 6, 1, 10);
        const services =
          await this.marketplaceService.searchMarketplaceServices(criteria, {
            businessIds,
            limit,
          });

        return {
          success: true,
          data: {
            criteriaUsed: criteria,
            businessIdsUsed: businessIds,
            count: services.length,
            services,
          },
        };
      },
    };
  }

  private buildGetMarketplaceBusinessProfileTool(): MiraCentralTool {
    const definition: ToolDefinition = {
      type: 'function',
      function: {
        name: 'get_marketplace_business_profile',
        description:
          'Get detailed business information for a specific marketplace business, including services, providers, location, and the business SMS contact number.',
        parameters: {
          type: 'object',
          properties: {
            businessId: { type: 'string' },
            targetBusinessName: { type: 'string' },
          },
        },
      },
    };

    return {
      definition,
      execute: async (
        args: Record<string, unknown>,
        context: MiraCentralAgentContext,
      ): Promise<ToolResult> => {
        const businessId =
          this.asOptionalString(args.businessId) ??
          context.memory.selectedBusinessId ??
          context.memory.candidateBusinessIds?.[0];
        const businessName =
          this.asOptionalString(args.targetBusinessName) ??
          this.asOptionalString(
            (context.memory.collectedSlots as Record<string, unknown> | undefined)
              ?.targetBusinessName,
          );

        const business =
          await this.marketplaceService.getMarketplaceBusinessProfile({
            businessId,
            businessName,
          });

        return {
          success: !!business,
          data: business ?? undefined,
          error: business ? undefined : 'Business not found',
        };
      },
    };
  }

  private buildGetMarketplaceProviderProfileTool(): MiraCentralTool {
    const definition: ToolDefinition = {
      type: 'function',
      function: {
        name: 'get_marketplace_provider_profile',
        description:
          'Get detailed provider information for a specific marketplace provider, including services, business context, location, and the business SMS contact number.',
        parameters: {
          type: 'object',
          properties: {
            providerId: { type: 'string' },
            targetProviderName: { type: 'string' },
            businessId: { type: 'string' },
            targetBusinessName: { type: 'string' },
          },
        },
      },
    };

    return {
      definition,
      execute: async (
        args: Record<string, unknown>,
        context: MiraCentralAgentContext,
      ): Promise<ToolResult> => {
        const memorySlots =
          context.memory.collectedSlots &&
          typeof context.memory.collectedSlots === 'object'
            ? (context.memory.collectedSlots as Record<string, unknown>)
            : {};
        const provider =
          await this.marketplaceService.getMarketplaceProviderProfile({
            providerId:
              this.asOptionalString(args.providerId) ??
              context.memory.selectedProviderId ??
              context.memory.candidateProviderIds?.[0],
            providerName:
              this.asOptionalString(args.targetProviderName) ??
              this.asOptionalString(memorySlots.targetProviderName),
            businessId:
              this.asOptionalString(args.businessId) ??
              context.memory.selectedBusinessId ??
              context.memory.candidateBusinessIds?.[0],
            businessName:
              this.asOptionalString(args.targetBusinessName) ??
              this.asOptionalString(memorySlots.targetBusinessName),
          });

        return {
          success: !!provider,
          data: provider ?? undefined,
          error: provider ? undefined : 'Provider not found',
        };
      },
    };
  }

  private normalizeSearchCriteria(
    args: Record<string, unknown>,
    context: MiraCentralAgentContext,
  ): CentralMarketplaceSearchCriteria {
    const memorySlots =
      context.memory.collectedSlots &&
      typeof context.memory.collectedSlots === 'object'
        ? (context.memory.collectedSlots as Record<string, unknown>)
        : {};
    const merged = {
      ...memorySlots,
      ...args,
    };

    return {
      service: this.asOptionalString(merged.service),
      location: this.asOptionalString(merged.location),
      preferredTime: this.asOptionalString(merged.preferredTime),
      providerPreference: this.asOptionalString(merged.providerPreference),
      budgetPreference: this.asOptionalString(merged.budgetPreference),
      businessTypePreference: this.asOptionalString(merged.businessTypePreference),
      targetBusinessName: this.asOptionalString(merged.targetBusinessName),
      targetProviderName: this.asOptionalString(merged.targetProviderName),
    };
  }

  private normalizeBusinessIds(
    args: Record<string, unknown>,
    context: MiraCentralAgentContext,
  ): string[] {
    const raw = Array.isArray(args.businessIds)
      ? args.businessIds
      : context.memory.candidateBusinessIds ?? [];

    return raw
      .map((value) => (typeof value === 'string' ? value.trim() : ''))
      .filter(Boolean)
      .slice(0, 10);
  }

  private normalizeLimit(
    value: unknown,
    fallback: number,
    min: number,
    max: number,
  ): number {
    const numeric =
      typeof value === 'number'
        ? value
        : typeof value === 'string'
          ? Number(value)
          : NaN;
    if (!Number.isFinite(numeric)) {
      return fallback;
    }
    return Math.min(max, Math.max(min, Math.floor(numeric)));
  }

  private asOptionalString(value: unknown): string | undefined {
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
  }
}
