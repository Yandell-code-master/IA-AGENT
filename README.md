# My AI Agent - CLI

CLI AI Agent con soporte MCP para ejecutar tareas en terminal.

## Características

- 🤖 Agente AI proactivo en terminal
- 📦 Sistema de Skills dinámicas
- 🔌 Soporte MCP (Model Context Protocol)
- 💾 Mantiene contexto de sesión
- ⚡ Groq API (gratis) como provider por defecto

## Requisitos

- Node.js >= 20.0.0
- npm o yarn

## Instalación

```bash
# Clonar o copiar el proyecto
cd my-ai-agent

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env y añadir tu GROQ_API_KEY
```

## Obtener API Key de Groq

1. Ve a https://console.groq.com/keys
2. Crea una cuenta (solo email + teléfono, sin tarjeta de crédito)
3. Copia tu API key
4. Añádela al archivo .env como `GROQ_API_KEY=tu_key_aqui`

## Uso

### Modo interactivo (REPL)
```bash
npm start
```

### Ejecutar instrucción única
```bash
npm run agent -- "lista los archivos en src"
```

### Ver skills cargadas
```bash
npm run skill:list
```

## Comandos en el REPL

| Comando | Descripción |
|---------|-------------|
| `:quit` o `:exit` | Salir del agente |
| `:clear` | Limpiar historial de conversación |
| `:skills` | Listar skills cargadas |
| `:tools` | Listar herramientas disponibles |
| `:stats` | Mostrar estadísticas de sesión |

## Agregar Skills

1. Crear directorio `./skills` (si no existe)
2. Crear archivo `.skill.ts` con el formato:

```typescript
import { z } from 'zod';

export default {
  name: 'mi-skill',
  description: 'Descripción de la skill',
  tools: [
    {
      name: 'mi_herramienta',
      description: 'Qué hace esta herramienta',
      inputSchema: z.object({
        param1: z.string().describe('Parámetro 1')
      }),
      handler: async (args) => {
        // Lógica de la herramienta
        return 'resultado';
      }
    }
  ]
};
```

## Herramientas MCP Disponibles

El servidor MCP de filesystem proporciona:

- `read_file` - Leer archivo
- `write_file` - Escribir archivo
- `delete_file` - Borrar archivo
- `create_directory` - Crear directorio
- `move_file` - Mover/renombrar archivo
- `list_directory` - Listar directorio
- `search_files` - Buscar archivos por patrón

## Configuración

Variables de entorno (`.env`):

| Variable | Default | Descripción |
|----------|---------|-------------|
| `GROQ_API_KEY` | - | **Requerida**. Tu API key de Groq |
| `DEFAULT_MODEL` | `llama-3.3-70b-versatile` | Modelo a usar |
| `MAX_TOKENS` | `4096` | Máximo de tokens en respuesta |
| `SESSION_CONTEXT_LIMIT` | `20` | Mensajes en historial de sesión |

## Seguridad

- ⚠️ Comandos peligrosos (rm -rf, format, etc.) requieren confirmación
- 🔑 API keys nunca se guardan en código
- 📁 Operaciones de archivo solo en directorio actual
