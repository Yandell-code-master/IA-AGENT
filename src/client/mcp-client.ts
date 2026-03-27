import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import type { Tool, ToolResult } from '../types/index.js';

export class McpClient {
  private client: Client;
  private connected: boolean = false;

  constructor() {
    this.client = new Client({
      name: 'my-ai-agent',
      version: '1.0.0'
    });
  }

  async connect(command: string, args: string[] = []): Promise<void> {
    const transport = new StdioClientTransport({
      command,
      args
    });

    await this.client.connect(transport);
    this.connected = true;
  }

  async disconnect(): Promise<void> {
    if (this.connected) {
      await this.client.close();
      this.connected = false;
    }
  }

  async listTools(): Promise<Tool[]> {
    const { tools } = await this.client.listTools();
    
    return tools.map(tool => ({
      name: tool.name,
      description: tool.description || '',
      inputSchema: tool.inputSchema || {}
    }));
  }

  async callTool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
    try {
      const result = await this.client.callTool({
        name,
        arguments: args
      });

      const contentArray = result.content as Array<{ type: string; text?: string }>;
      const textContent = contentArray
        .filter(c => c.type === 'text')
        .map(c => c.text || '')
        .join('\n');

      const isError = (result as { isError?: boolean }).isError;

      return {
        content: textContent,
        isError
      };
    } catch (error) {
      return {
        content: `Error calling tool ${name}: ${error instanceof Error ? error.message : String(error)}`,
        isError: true
      };
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  getClient(): Client {
    return this.client;
  }
}

export async function createMcpClient(serverCommand: string, serverArgs: string[]): Promise<McpClient> {
  const mcpClient = new McpClient();
  await mcpClient.connect(serverCommand, serverArgs);
  return mcpClient;
}
