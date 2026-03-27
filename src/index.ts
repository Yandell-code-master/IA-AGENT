import * as readline from 'readline';
import { validateApiKeys, printApiKeyInstructions } from './config/env-validator.js';
import { configManager } from './config/config-manager.js';
import { buildSystemPrompt } from './config/system-prompt.js';
import { LlmClient } from './client/llm-client.js';
import { McpClient } from './client/mcp-client.js';
import { SkillLoader } from './client/skill-loader.js';
import { SessionManager } from './tools/session-manager.js';
import { TerminalExecutor } from './tools/terminal.js';
import type { Tool } from './types/index.js';

const TOOL_HANDLERS: Record<string, (args: Record<string, unknown>) => Promise<{ content: string; isError?: boolean }>> = {};

async function main() {
  console.log('\n🤖 My AI Agent - MCP CLI');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const validation = validateApiKeys();
  if (!validation.valid) {
    console.error(`❌ Missing required API keys: ${validation.missing.join(', ')}`);
    printApiKeyInstructions();
    process.exit(1);
  }

  console.log('✅ GROQ_API_KEY configured');
  console.log(`   Model: ${configManager.getModel()}`);
  console.log('');

  const cwd = process.cwd();
  const session = new SessionManager(cwd);
  const terminal = new TerminalExecutor(cwd);

  const skillLoader = new SkillLoader(configManager.getSkillsDirectory());
  const skills = await skillLoader.loadAll();
  skills.forEach(skill => session.addSkill(skill.name));

  const mcpClient = new McpClient();
  let mcpTools: Tool[] = [];

  try {
    console.log('📡 Connecting to MCP filesystem server...');
    await mcpClient.connect('npx', ['-y', '@modelcontextprotocol/server-filesystem', cwd]);
    console.log('   Connected!\n');

    mcpTools = await mcpClient.listTools();
    console.log(`   Found ${mcpTools.length} filesystem tools`);
  } catch (error) {
    console.warn('⚠️  Could not connect to MCP server. File tools will be limited.');
    console.warn(`   Error: ${error instanceof Error ? error.message : String(error)}\n`);
  }

  const essentialMcpTools: Tool[] = mcpTools.filter(t => 
    ['read_file', 'write_file', 'list_directory', 'search_files'].includes(t.name)
  );

  const allTools: Tool[] = [
    ...essentialMcpTools,
    ...skillLoader.getAllTools()
  ];

  const mcpToolNames = essentialMcpTools.map(t => t.name);
  
  for (const tool of allTools) {
    TOOL_HANDLERS[tool.name] = async (args) => {
      if (mcpToolNames.includes(tool.name)) {
        return mcpClient.callTool(tool.name, args);
      } else {
        return skillLoader.executeTool(tool.name, args);
      }
    };
  }

  const llm = new LlmClient();

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('Agent ready! Type your requests.\n');
  console.log('Commands:');
  console.log('  :quit, :exit  - Exit the agent');
  console.log('  :clear        - Clear conversation history');
  console.log('  :skills       - List loaded skills');
  console.log('  :tools        - List available tools');
  console.log('  :stats        - Show session stats\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const toolNames = allTools.map(t => t.name).join(', ');
  console.log(`Available tools: ${toolNames}\n`);

  async function processInput(userInput: string): Promise<void> {
    const trimmed = userInput.trim();
    
    if (!trimmed) return;

    if (trimmed === ':quit' || trimmed === ':exit' || trimmed === ':q') {
      console.log('\n👋 Goodbye!\n');
      await mcpClient.disconnect();
      process.exit(0);
    }

    if (trimmed === ':clear') {
      session.clear();
      console.log('Conversation history cleared.\n');
      return;
    }

    if (trimmed === ':skills') {
      console.log('\n📦 Loaded Skills:');
      for (const name of session.getLoadedSkills()) {
        console.log(`  - ${name}`);
      }
      console.log('');
      return;
    }

    if (trimmed === ':tools') {
      console.log('\n🔧 Available Tools:');
      for (const tool of allTools) {
        console.log(`  ${tool.name}: ${tool.description}`);
      }
      console.log('');
      return;
    }

    if (trimmed === ':stats') {
      const stats = session.getStats();
      console.log('\n📊 Session Stats:');
      console.log(`  ID: ${session.getId()}`);
      console.log(`  Messages: ${stats.messageCount}`);
      console.log(`  Skills: ${stats.skillCount}`);
      console.log(`  Age: ${stats.age}`);
      console.log('');
      return;
    }

    session.addMessage('user', trimmed);

    const skillNames = session.getLoadedSkills();
    const availableToolNames = allTools.map(t => t.name);
    const systemPrompt = buildSystemPrompt(skillNames, cwd, availableToolNames);

    try {
      let response;
      try {
        response = await llm.complete(
          systemPrompt,
          session.getContext().filter(m => m.role !== 'system'),
          allTools
        );
      } catch (toolError) {
        console.warn('⚠️  Tool calling failed, trying without tools...');
        response = await llm.complete(
          systemPrompt,
          session.getContext().filter(m => m.role !== 'system'),
          []
        );
      }

      if (response.toolCalls && response.toolCalls.length > 0) {
        const toolMessages: Array<{ role: string; content: string; tool_call_id: string }> = [];
        
        for (const call of response.toolCalls) {
          console.log(`\n🔧 Calling tool: ${call.name}`);

          const handler = TOOL_HANDLERS[call.name];
          if (!handler) {
            console.log(`   ✗ Tool not found: ${call.name}`);
            toolMessages.push({
              role: 'tool',
              content: `Error: Tool ${call.name} not found`,
              tool_call_id: call.id
            });
            continue;
          }

          let result: { content: string; isError?: boolean };

          if (call.name === 'execute_shell') {
            result = await terminal.executeWithConfirmation(call.args.command as string);
          } else {
            result = await handler(call.args);
          }

          console.log(result.isError ? `   ✗ Done` : `   ✓ Done`);
          toolMessages.push({
            role: 'tool',
            content: result.content,
            tool_call_id: call.id
          });
        }

        try {
          const toolResultResponse = await llm.completeWithTools(
            systemPrompt,
            session.getContext().filter(m => m.role !== 'system'),
            toolMessages
          );
          console.log(`\n${toolResultResponse.content}\n`);
          session.addMessage('assistant', toolResultResponse.content);
        } catch (toolResultError) {
          console.error(`\n❌ Error getting tool result: ${toolResultError instanceof Error ? toolResultError.message : String(toolResultError)}\n`);
          console.log('\n📋 Tool results:');
          for (const tm of toolMessages) {
            console.log(`\n${tm.content}\n`);
          }
        }
      } else {
        console.log(`\n${response.content}\n`);
        session.addMessage('assistant', response.content);
      }
    } catch (error) {
      console.error(`\n❌ Error: ${error instanceof Error ? error.message : String(error)}\n`);
    }
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false
  });

  const prompt = () => {
    rl.question('> ', async (input) => {
      try {
        await processInput(input);
        prompt();
      } catch (error) {
        console.error(`Error: ${error}`);
        prompt();
      }
    });
  };

  prompt();
}

main().catch(console.error);
