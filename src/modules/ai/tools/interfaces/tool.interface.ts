import type { ToolContext } from './tool-context.interface';

export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, any>;
      required?: string[];
    };
  };
}

export interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
}

export interface IToolHandler {
  name: string;
  definition: ToolDefinition;
  execute(args: any, context: ToolContext): Promise<ToolResult>;
}
