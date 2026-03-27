import type { Message } from '../types/index.js';
import { configManager } from '../config/config-manager.js';

export class SessionManager {
  private id: string;
  private history: Message[] = [];
  private cwd: string;
  private loadedSkills: string[] = [];
  private createdAt: Date;

  constructor(cwd: string = process.cwd()) {
    this.id = this.generateId();
    this.cwd = cwd;
    this.createdAt = new Date();
  }

  private generateId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  addMessage(role: 'user' | 'assistant' | 'system' | 'tool', content: string, toolInfo?: { callId?: string; toolName?: string }): void {
    const message: Message = {
      role,
      content,
      timestamp: new Date()
    };

    if (toolInfo) {
      message.toolCallId = toolInfo.callId;
      message.toolName = toolInfo.toolName;
    }

    this.history.push(message);

    const maxHistory = configManager.getSessionContextLimit();
    while (this.history.length > maxHistory) {
      this.history.shift();
    }
  }

  getHistory(): Message[] {
    return [...this.history];
  }

  getContext(): Message[] {
    const maxHistory = configManager.getSessionContextLimit();
    const contextMessages = this.history.slice(-maxHistory);
    
    return contextMessages.map(msg => ({
      ...msg,
      timestamp: msg.timestamp
    }));
  }

  clear(): void {
    this.history = [];
  }

  getId(): string {
    return this.id;
  }

  getCwd(): string {
    return this.cwd;
  }

  setCwd(cwd: string): void {
    this.cwd = cwd;
  }

  addSkill(skillName: string): void {
    if (!this.loadedSkills.includes(skillName)) {
      this.loadedSkills.push(skillName);
    }
  }

  getLoadedSkills(): string[] {
    return [...this.loadedSkills];
  }

  getCreatedAt(): Date {
    return this.createdAt;
  }

  getStats(): { messageCount: number; skillCount: number; age: string } {
    const now = new Date();
    const ageMs = now.getTime() - this.createdAt.getTime();
    const ageMinutes = Math.floor(ageMs / 60000);
    
    let age: string;
    if (ageMinutes < 1) {
      age = 'just now';
    } else if (ageMinutes < 60) {
      age = `${ageMinutes}m`;
    } else {
      const hours = Math.floor(ageMinutes / 60);
      age = `${hours}h ${ageMinutes % 60}m`;
    }

    return {
      messageCount: this.history.length,
      skillCount: this.loadedSkills.length,
      age
    };
  }
}

export const sessionManager = new SessionManager();
