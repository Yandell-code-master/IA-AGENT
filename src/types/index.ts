export interface Message {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  timestamp: Date;
  toolCallId?: string;
  toolName?: string;
}

export interface Session {
  id: string;
  history: Message[];
  cwd: string;
  loadedSkills: string[];
  createdAt: Date;
}

export interface Tool {
  name: string;
  description: string;
  inputSchema: unknown;
  handler?: (args: unknown) => Promise<ToolResult>;
}

export interface ToolResult {
  content: string;
  isError?: boolean;
  structuredContent?: unknown;
}

export interface Skill {
  name: string;
  description: string;
  version?: string;
  tools: Tool[];
}

export interface LlmConfig {
  provider: 'groq' | 'anthropic' | 'openai';
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface McpServerConfig {
  name: string;
  command: string;
  args: string[];
}

export interface AgentConfig {
  llm: LlmConfig;
  session: {
    maxHistory: number;
  };
  skills: {
    directory: string;
  };
  mcpServers: McpServerConfig[];
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}
