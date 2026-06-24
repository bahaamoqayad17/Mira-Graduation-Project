import { Injectable, Logger } from '@nestjs/common';
import {
  IToolHandler,
  ToolDefinition,
  ToolResult,
} from './interfaces/tool.interface';
import { ToolContext } from './interfaces/tool-context.interface';
import { AvailabilityTool } from './handlers/availability.tool';
import { BookingTool } from './handlers/booking.tool';
import { CheckPaymentStatusTool } from './handlers/check-payment-status.tool';
import { UpdateCustomerIdentityTool } from './handlers/update-customer-identity.tool';
import { WaitlistTool } from './handlers/waitlist.tool';

@Injectable()
export class ToolsService {
  private readonly logger = new Logger(ToolsService.name);
  private readonly tools: Map<string, IToolHandler> = new Map();

  constructor(
    private availabilityTool: AvailabilityTool,
    private bookingTool: BookingTool,
    private checkPaymentStatusTool: CheckPaymentStatusTool,
    private updateCustomerIdentityTool: UpdateCustomerIdentityTool,
    private waitlistTool: WaitlistTool,
  ) {
    this.registerTool(this.availabilityTool);
    this.registerTool(this.bookingTool);
    this.registerTool(this.checkPaymentStatusTool);
    this.registerTool(this.updateCustomerIdentityTool);
    this.registerTool(this.waitlistTool);
  }

  private registerTool(tool: IToolHandler) {
    this.tools.set(tool.name, tool);
    this.logger.log(`Registered tool: ${tool.name}`);
  }

  getToolDefinitions(): ToolDefinition[] {
    return Array.from(this.tools.values()).map((tool) => tool.definition);
  }

  async executeTool(
    name: string,
    args: any,
    context: ToolContext,
  ): Promise<ToolResult> {
    const tool = this.tools.get(name);
    if (!tool) {
      this.logger.warn(`Tool ${name} not found`);
      return {
        success: false,
        error: `Tool ${name} not found`,
      };
    }

    try {
      this.logger.log(
        `Executing tool: ${name} with args: ${JSON.stringify(args)}`,
      );
      const result = await tool.execute(args, context);
      this.logger.log(`Tool ${name} executed successfully`);
      return result;
    } catch (error) {
      this.logger.error(`Tool ${name} execution failed`, error);
      console.error(`Tool ${name} execution error:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Tool execution failed',
      };
    }
  }

  getTool(name: string): IToolHandler | undefined {
    return this.tools.get(name);
  }
}
