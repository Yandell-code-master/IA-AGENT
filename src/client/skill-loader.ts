import * as fs from 'fs';
import * as path from 'path';
import type { Skill, Tool } from '../types/index.js';

export class SkillLoader {
  private loadedSkills: Map<string, Skill> = new Map();
  private skillsDirectory: string;

  constructor(skillsDirectory: string = './skills') {
    this.skillsDirectory = skillsDirectory;
  }

  async loadAll(): Promise<Skill[]> {
    this.loadedSkills.clear();

    if (!fs.existsSync(this.skillsDirectory)) {
      console.log(`Skills directory not found: ${this.skillsDirectory}`);
      console.log('  Create a ./skills directory to add custom skills.');
      return [];
    }

    const files = fs.readdirSync(this.skillsDirectory)
      .filter(f => f.endsWith('.skill.ts') || f.endsWith('.skill.js'));

    if (files.length === 0) {
      console.log('No skills found in ./skills directory.');
      return [];
    }

    console.log(`\n📦 Loading skills from ${this.skillsDirectory}...`);

    for (const file of files) {
      try {
        const skill = await this.loadSkill(file);
        if (skill) {
          this.loadedSkills.set(skill.name, skill);
          console.log(`  ✓ Loaded: ${skill.name} (${skill.tools.length} tools)`);
        }
      } catch (error) {
        console.error(`  ✗ Failed to load ${file}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    return this.getAllSkills();
  }

  private async loadSkill(fileName: string): Promise<Skill | null> {
    const filePath = path.resolve(this.skillsDirectory, fileName);
    const skill = await import(`file://${filePath}`);
    
    if (!skill.default || !skill.default.name || !skill.default.tools) {
      console.warn(`  ⚠ Invalid skill format in ${fileName}`);
      return null;
    }

    return skill.default as Skill;
  }

  getAllSkills(): Skill[] {
    return Array.from(this.loadedSkills.values());
  }

  getAllTools(): Tool[] {
    const tools: Tool[] = [];
    
    for (const skill of this.loadedSkills.values()) {
      for (const tool of skill.tools) {
        tools.push({
          name: tool.name,
          description: tool.description,
          inputSchema: tool.inputSchema,
          handler: tool.handler
        });
      }
    }
    
    return tools;
  }

  getToolNames(): string[] {
    return this.getAllTools().map(t => t.name);
  }

  getSkillNames(): string[] {
    return Array.from(this.loadedSkills.keys());
  }

  async executeTool(toolName: string, args: Record<string, unknown>): Promise<{ content: string; isError?: boolean }> {
    for (const skill of this.loadedSkills.values()) {
      const tool = skill.tools.find(t => t.name === toolName);
      if (tool && tool.handler) {
        try {
          const result = await tool.handler(args);
          return {
            content: typeof result === 'string' ? result : JSON.stringify(result, null, 2),
            isError: false
          };
        } catch (error) {
          return {
            content: `Error executing ${toolName}: ${error instanceof Error ? error.message : String(error)}`,
            isError: true
          };
        }
      }
    }
    
    return {
      content: `Tool not found: ${toolName}`,
      isError: true
    };
  }
}

export function createSkillLoader(skillsDirectory?: string): SkillLoader {
  return new SkillLoader(skillsDirectory);
}
