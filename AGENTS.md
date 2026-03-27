# AGENTS.md - My AI Agent

This file provides guidance for AI agents working in this repository.

## Project Overview

A CLI AI Agent with MCP (Model Context Protocol) support, built with TypeScript and Node.js. Uses Groq API for LLM capabilities and connects to MCP servers for filesystem operations.

## Build/Lint/Test Commands

```bash
# Install dependencies
npm install

# Type check (no emit)
npm run typecheck

# Build to JavaScript
npm run build

# Start agent in REPL mode
npm start

# Run agent with single command
npm run agent -- "your command here"

# List loaded skills
npm run skill:list

# Run specific file with tsx
npx tsx src/index.ts
```

## TypeScript Configuration

- **Target**: ES2022
- **Module**: NodeNext (ESM with .js extensions)
- **Strict mode**: Enabled
- **ESM only**: Uses `"type": "module"` in package.json

## Code Style Guidelines

### File Structure
```
src/
├── index.ts           # Entry point (main function)
├── client/           # External API clients (LLM, MCP)
├── config/           # Configuration and validation
├── servers/          # MCP server implementations
├── skills/           # Skill loaders and handlers
├── tools/            # Utility tools (terminal, session)
├── types/            # Shared TypeScript interfaces
└── commands/         # CLI commands (commander)
```

### Imports

- Use `.js` extension for local imports (required for ESM)
- Use `type` keyword for type-only imports
- Group imports: external → internal → types

```typescript
// External
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import * as z from 'zod/v4';

// Internal with .js extension
import { validateApiKeys } from './config/env-validator.js';
import type { Tool } from './types/index.js';
```

### Naming Conventions

| Type | Convention | Example |
|------|-----------|---------|
| Classes | PascalCase | `LlmClient`, `SessionManager` |
| Functions | camelCase | `buildSystemPrompt`, `validateApiKeys` |
| Interfaces | PascalCase with `I` prefix (optional) | `Tool`, `Message` |
| Constants | SCREAMING_SNAKE | `DANGEROUS_PATTERNS` |
| Files | kebab-case | `llm-client.ts`, `skill-loader.ts` |
| Variables | camelCase | `apiKey`, `sessionHistory` |

### TypeScript Best Practices

- Use strict mode (enabled in tsconfig)
- Prefer `interface` over `type` for object shapes
- Use explicit return types for exported functions
- Avoid `any` - use `unknown` when type is unclear
- Use optional chaining (`?.`) and nullish coalescing (`??`)

```typescript
// Good
interface Tool {
  name: string;
  description: string;
  inputSchema: unknown;
}

async function executeTool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  return { content: '', isError: false };
}

// Avoid
function executeTool(name: any): any {
  return { content: '' };
}
```

### Error Handling

- Use specific error types when possible
- Always handle promise rejections with try/catch
- Provide meaningful error messages
- Log errors with context before propagating

```typescript
// Good
try {
  const result = await mcpClient.callTool(name, args);
  return result;
} catch (error) {
  return {
    content: `Error calling tool ${name}: ${error instanceof Error ? error.message : String(error)}`,
    isError: true
  };
}
```

### Async/Await

- Always use async/await over raw promises
- Handle errors in async functions
- Use Promise.all for parallel operations when appropriate

```typescript
// Good
const [skills, tools] = await Promise.all([
  skillLoader.loadAll(),
  mcpClient.listTools()
]);

// Avoid
skillLoader.loadAll().then(skills => {
  mcpClient.listTools().then(tools => {
    // nested callbacks
  });
});
```

### MCP Integration

- Use `@modelcontextprotocol/sdk` package
- Use `McpServer` class for creating servers
- Use `StdioClientTransport` for local MCP connections
- Always handle connection errors gracefully
- Filter available tools to essential ones only

```typescript
await mcpClient.connect('npx', ['-y', '@modelcontextprotocol/server-filesystem', cwd]);
const { tools } = await mcpClient.listTools();
```

### Logging

- Use emojis for visual categorization:
  - ✅ Success states
  - ❌ Errors
  - ⚠️ Warnings
  - 🔧 Tool operations
  - 📦 Skills/modules
  - 📡 Connection status
- Keep logs concise and actionable
- Use console.warn for recoverable issues, console.error for failures

### Security Considerations

- Never commit API keys or secrets
- Use `.env` files (excluded from git)
- Validate all user inputs
- Confirm destructive operations (delete, format, etc.)
- Check for dangerous command patterns before execution

```typescript
const DANGEROUS_PATTERNS = [
  /\brm\s+-rf\s+/i,
  /\bdel\s+/i,
  /\bformat\s+/i
];

if (DANGEROUS_PATTERNS.some(p => p.test(command))) {
  // require user confirmation
}
```

### Skills System

Skills are loaded from `./skills/` directory at startup. Each skill file exports a default object:

```typescript
import { z } from 'zod';

export default {
  name: 'skill-name',
  description: 'What this skill does',
  tools: [
    {
      name: 'tool_name',
      description: 'Tool description',
      inputSchema: z.object({ param: z.string() }),
      handler: async (args) => 'result'
    }
  ]
};
```

## Testing

No formal test framework currently configured. Manual testing via:

```bash
# Test agent startup
npm start

# Test with single command
npm run agent -- "list files"
```

## Environment Variables

Create `.env` from `.env.example`:

```bash
GROQ_API_KEY=your_key_here
DEFAULT_MODEL=llama-3.3-70b-versatile
MAX_TOKENS=4096
SESSION_CONTEXT_LIMIT=20
```
