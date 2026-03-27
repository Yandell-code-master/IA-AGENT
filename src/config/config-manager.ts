import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

export interface Config {
  provider: 'groq' | 'anthropic' | 'openai';
  model: string;
  maxTokens: number;
  sessionContextLimit: number;
  skillsDirectory: string;
}

const DEFAULT_CONFIG: Config = {
  provider: 'groq',
  model: 'llama-3.3-70b-versatile',
  maxTokens: 4096,
  sessionContextLimit: 20,
  skillsDirectory: './skills'
};

export class ConfigManager {
  private config: Config;
  private configPath: string;

  constructor() {
    const configDir = path.join(os.homedir(), '.config', 'my-ai-agent');
    this.configPath = path.join(configDir, 'config.json');
    this.config = this.loadConfig();
  }

  private loadConfig(): Config {
    const config = { ...DEFAULT_CONFIG };

    if (process.env.DEFAULT_MODEL) {
      config.model = process.env.DEFAULT_MODEL;
    }
    if (process.env.MAX_TOKENS) {
      config.maxTokens = parseInt(process.env.MAX_TOKENS, 10);
    }
    if (process.env.SESSION_CONTEXT_LIMIT) {
      config.sessionContextLimit = parseInt(process.env.SESSION_CONTEXT_LIMIT, 10);
    }

    if (fs.existsSync(this.configPath)) {
      try {
        const fileConfig = JSON.parse(fs.readFileSync(this.configPath, 'utf-8'));
        Object.assign(config, fileConfig);
      } catch {
        console.warn('Warning: Could not parse config file, using defaults');
      }
    }

    return config;
  }

  get(): Config {
    return { ...this.config };
  }

  set<K extends keyof Config>(key: K, value: Config[K]): void {
    this.config[key] = value;
  }

  save(): void {
    const configDir = path.dirname(this.configPath);
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }
    fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2));
  }

  getModel(): string {
    return this.config.model;
  }

  getProvider(): 'groq' | 'anthropic' | 'openai' {
    return this.config.provider;
  }

  getMaxTokens(): number {
    return this.config.maxTokens;
  }

  getSessionContextLimit(): number {
    return this.config.sessionContextLimit;
  }

  getSkillsDirectory(): string {
    return this.config.skillsDirectory;
  }
}

export const configManager = new ConfigManager();
