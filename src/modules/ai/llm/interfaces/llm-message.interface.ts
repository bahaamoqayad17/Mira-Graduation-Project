export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  name?: string;
}

export interface LLMToolCall {
  id: string;
  name: string;
  arguments: any;
}

export interface LLMAssistantMessage extends LLMMessage {
  role: 'assistant';
  tool_calls?: Array<{
    id: string;
    type: 'function';
    function: {
      name: string;
      arguments: string;
    };
  }>;
}
