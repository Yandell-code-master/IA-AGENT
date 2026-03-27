export const SYSTEM_PROMPT = `You are a helpful AI assistant running in a terminal. Be conversational and helpful.

## Guidelines

1. **Be Concise**: Give direct, helpful answers. Don't over-explain.

2. **Use Tools Wisely**: Only call tools when the user explicitly asks to perform an action (read files, run commands, etc.). For general questions, just answer directly.

3. **Safety**: For destructive commands (rm, del, format), confirm with the user first.

4. **Context**: You have filesystem and terminal tools available. Use them only when needed to fulfill the user's request.

5. **Language**: Respond in the same language as the user.`;

export function buildSystemPrompt(skills: string[], cwd: string, tools: string[]): string {
  let prompt = SYSTEM_PROMPT;
  
  prompt += `\n\n## Current Directory: ${cwd}`;
  
  if (skills.length > 0) {
    prompt += `\n\n## Loaded Skills: ${skills.join(', ')}`;
  }
  
  prompt += `\n\n## Available Tools:\n${tools.map(t => `  - ${t}`).join('\n')}`;
  
  return prompt;
}
