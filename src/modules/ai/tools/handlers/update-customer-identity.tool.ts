import { Injectable } from '@nestjs/common';
import { CustomersService } from '../../../customers/customers.service';
import { ContextService } from '../../context/context.service';
import {
  IToolHandler,
  ToolDefinition,
  ToolResult,
} from '../interfaces/tool.interface';
import { ToolContext } from '../interfaces/tool-context.interface';

@Injectable()
export class UpdateCustomerIdentityTool implements IToolHandler {
  name = 'update_customer_identity';
  definition: ToolDefinition = {
    type: 'function',
    function: {
      name: 'update_customer_identity',
      description:
        'Save or update the guest name and/or email when the customer provides identity details during the conversation.',
      parameters: {
        type: 'object',
        properties: {
          customerId: {
            type: 'string',
            description:
              'Optional customer ID. Usually omitted because runtime context already knows the customer.',
          },
          name: {
            type: 'string',
            description:
              'Customer name exactly as provided by the guest. Save only real names, not placeholders like Guest.',
          },
          email: {
            type: 'string',
            description: 'Customer email exactly as provided by the guest.',
          },
        },
        required: [],
      },
    },
  };

  constructor(
    private readonly customersService: CustomersService,
    private readonly contextService: ContextService,
  ) {}

  async execute(
    args: {
      customerId?: string;
      name?: string;
      email?: string;
    },
    context: ToolContext,
  ): Promise<ToolResult> {
    const customerId =
      args.customerId?.trim() || context.customerId?.toString();
    if (!customerId) {
      return {
        success: false,
        error: 'A valid customerId is required to save customer identity.',
      };
    }

    const name = this.normalizeName(args.name);
    const email = this.normalizeEmail(args.email);

    if (!name && !email) {
      return {
        success: false,
        error: 'Provide at least one identity field: name or email.',
      };
    }

    if (args.name !== undefined && !name) {
      return {
        success: false,
        error:
          'Customer name must be a real name, not an empty value or Guest placeholder.',
      };
    }

    if (args.email !== undefined && !email) {
      return {
        success: false,
        error: 'Customer email must be a valid email address.',
      };
    }

    try {
      const updated = await this.customersService.update(
        customerId,
        {
          ...(name ? { name } : {}),
          ...(email ? { email } : {}),
        },
        context.businessId,
      );

      this.contextService.clearCache(context.businessId, updated._id);

      const savedName = this.normalizeName(updated.name) ?? updated.name;
      const savedEmail = this.normalizeEmail(updated.email);

      return {
        success: true,
        data: {
          customerId: updated._id.toString(),
          name: savedName,
          email: savedEmail,
          identityComplete: Boolean(savedName),
          missingFields: [...(savedName ? [] : ['name'])],
        },
      };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to update customer identity',
      };
    }
  }

  private normalizeName(value?: string): string | undefined {
    if (typeof value !== 'string') {
      return undefined;
    }

    const normalized = value.replace(/\s+/g, ' ').trim();
    if (
      normalized.length < 2 ||
      normalized.length > 80 ||
      normalized.toLowerCase() === 'guest'
    ) {
      return undefined;
    }

    return normalized;
  }

  private normalizeEmail(value?: string): string | undefined {
    if (typeof value !== 'string') {
      return undefined;
    }

    const normalized = value.trim().toLowerCase();
    if (!normalized) {
      return undefined;
    }

    return /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(normalized)
      ? normalized
      : undefined;
  }
}
