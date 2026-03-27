import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

dotenv.config();

interface ApiKeyValidation {
  valid: boolean;
  missing: string[];
  keys: Record<string, string>;
}

const REQUIRED_KEYS = ['GROQ_API_KEY'];
const OPTIONAL_KEYS = ['ANTHROPIC_API_KEY', 'OPENAI_API_KEY'];

export function validateApiKeys(): ApiKeyValidation {
  const missing: string[] = [];
  const keys: Record<string, string> = {};

  for (const keyName of REQUIRED_KEYS) {
    const value = process.env[keyName] || '';
    keys[keyName] = value;
    if (!value) {
      missing.push(keyName);
    }
  }

  for (const keyName of OPTIONAL_KEYS) {
    keys[keyName] = process.env[keyName] || '';
  }

  return {
    valid: missing.length === 0,
    missing,
    keys
  };
}

export function getApiKey(provider: 'groq' | 'anthropic' | 'openai'): string {
  const keyMap: Record<string, string> = {
    groq: 'GROQ_API_KEY',
    anthropic: 'ANTHROPIC_API_KEY',
    openai: 'OPENAI_API_KEY'
  };
  return process.env[keyMap[provider]] || '';
}

export function getGroqApiKey(): string {
  return process.env.GROQ_API_KEY || '';
}

export function printApiKeyInstructions(): void {
  console.log(`
❌ GROQ_API_KEY no encontrada

Para obtener tu key gratis:
1. Ve a https://console.groq.com/keys
2. Crea una cuenta (email + teléfono)
3. Copia la API key
4. Crea un archivo .env en la raíz del proyecto:
   
   cp .env.example .env
   # Edita .env y añade tu GROQ_API_KEY
`);
}

export function ensureConfigDir(): string {
  const configDir = path.join(process.env.HOME || process.env.USERPROFILE || '', '.config', 'my-ai-agent');
  
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }
  
  return configDir;
}
