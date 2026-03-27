import OpenAI from 'openai';
import { getGroqApiKey } from '../config/env-validator.js';
import { configManager } from '../config/config-manager.js';
import type { Message, Tool } from '../types/index.js';

export class LlmClient {
  private client: OpenAI;
  private model: string;

  constructor() {
    const apiKey = getGroqApiKey();
    
    this.client = new OpenAI({
      apiKey,
      baseURL: 'https://api.groq.com/openai/v1'
    });
    
    this.model = configManager.getModel();
  }

  async complete(
    systemPrompt: string,
    messages: Message[],
    tools: Tool[]
  ): Promise<{
    content: string;
    toolCalls?: Array<{ id: string; name: string; args: Record<string, unknown> }>;
    finishReason: string;
  }> {
    const formattedMessages: OpenAI.Chat.ChatCompletionMessageParam[] = messages.map(msg => ({
      role: msg.role as 'user' | 'assistant' | 'system',
      content: msg.content
    }));

    const openAiTools: OpenAI.Chat.ChatCompletionTool[] = tools.map(tool => ({
      type: 'function' as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.inputSchema as Record<string, unknown>
      }
    }));

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: systemPrompt },
        ...formattedMessages
      ],
      tools: openAiTools.length > 0 ? openAiTools : undefined,
      max_tokens: configManager.getMaxTokens(),
      temperature: 0.7
    });

    const choice = response.choices[0];
    const message = choice.message;

    let toolCalls: Array<{ id: string; name: string; args: Record<string, unknown> }> | undefined;
    
    if (message.tool_calls && message.tool_calls.length > 0) {
      toolCalls = message.tool_calls.map((tc, index) => ({
        id: tc.id || `call_${index}`,
        name: tc.function.name,
        args: JSON.parse(tc.function.arguments || '{}')
      }));
    }

    return {
      content: message.content || '',
      toolCalls,
      finishReason: choice.finish_reason || 'stop'
    };
  }

  async completeWithTools(
    systemPrompt: string,
    messages: Message[],
    toolMessages: Array<{ role: string; content: string; tool_call_id: string }>
  ): Promise<{ content: string }> {
    const formattedMessages: OpenAI.Chat.ChatCompletionMessageParam[] = messages.map(msg => ({
      role: msg.role as 'user' | 'assistant' | 'system',
      content: msg.content
    }));

    const allMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...formattedMessages,
      ...toolMessages as OpenAI.Chat.ChatCompletionMessageParam[]
    ];

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: allMessages,
      max_tokens: configManager.getMaxTokens(),
      temperature: 0.7
    });

    const choice = response.choices[0];
    return {
      content: choice.message.content || ''
    };
  }

  setModel(model: string): void {
    this.model = model;
  }

  getModel(): string {
    return this.model;
  }
}

export const llmClient = new LlmClient();
