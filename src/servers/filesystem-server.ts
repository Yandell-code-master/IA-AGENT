import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import * as z from 'zod/v4';
import * as fs from 'fs';
import * as path from 'path';

async function main() {
  const server = new McpServer({
    name: 'filesystem-server',
    version: '1.0.0'
  }, {
    capabilities: {
      tools: {}
    }
  });

  server.registerTool('read_file', {
    description: 'Read the contents of a file from the filesystem',
    inputSchema: {
      path: z.string().describe('Path to the file to read')
    }
  }, async ({ path: filePath }) => {
    const safePath = path.resolve(filePath);
    
    if (!fs.existsSync(safePath)) {
      return {
        content: [{ type: 'text', text: `Error: File not found: ${filePath}` }],
        isError: true
      };
    }
    
    const content = fs.readFileSync(safePath, 'utf-8');
    return {
      content: [{ type: 'text', text: content }]
    };
  });

  server.registerTool('write_file', {
    description: 'Write content to a file. Creates new file or overwrites existing',
    inputSchema: {
      path: z.string().describe('Path to the file to write'),
      content: z.string().describe('Content to write to the file')
    }
  }, async ({ path: filePath, content }) => {
    const safePath = path.resolve(filePath);
    
    const dir = path.dirname(safePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    fs.writeFileSync(safePath, content, 'utf-8');
    return {
      content: [{ type: 'text', text: `Successfully wrote to ${filePath}` }]
    };
  });

  server.registerTool('delete_file', {
    description: 'Delete a file from the filesystem',
    inputSchema: {
      path: z.string().describe('Path to the file to delete')
    }
  }, async ({ path: filePath }) => {
    const safePath = path.resolve(filePath);
    
    if (!fs.existsSync(safePath)) {
      return {
        content: [{ type: 'text', text: `Error: File not found: ${filePath}` }],
        isError: true
      };
    }
    
    fs.unlinkSync(safePath);
    return {
      content: [{ type: 'text', text: `Successfully deleted ${filePath}` }]
    };
  });

  server.registerTool('create_directory', {
    description: 'Create a new directory',
    inputSchema: {
      path: z.string().describe('Path to the directory to create')
    }
  }, async ({ path: dirPath }) => {
    const safePath = path.resolve(dirPath);
    
    fs.mkdirSync(safePath, { recursive: true });
    return {
      content: [{ type: 'text', text: `Successfully created directory ${dirPath}` }]
    };
  });

  server.registerTool('move_file', {
    description: 'Move or rename a file',
    inputSchema: {
      source: z.string().describe('Source file path'),
      destination: z.string().describe('Destination file path')
    }
  }, async ({ source, destination }) => {
    const safeSource = path.resolve(source);
    const safeDest = path.resolve(destination);
    
    if (!fs.existsSync(safeSource)) {
      return {
        content: [{ type: 'text', text: `Error: Source file not found: ${source}` }],
        isError: true
      };
    }
    
    const destDir = path.dirname(safeDest);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }
    
    fs.renameSync(safeSource, safeDest);
    return {
      content: [{ type: 'text', text: `Successfully moved ${source} to ${destination}` }]
    };
  });

  server.registerTool('list_directory', {
    description: 'List contents of a directory',
    inputSchema: {
      path: z.string().optional().describe('Path to the directory to list')
    }
  }, async ({ path: dirPath }) => {
    const safePath = path.resolve(dirPath || '.');
    
    if (!fs.existsSync(safePath)) {
      return {
        content: [{ type: 'text', text: `Error: Directory not found: ${dirPath || '.'}` }],
        isError: true
      };
    }
    
    const entries = fs.readdirSync(safePath, { withFileTypes: true });
    const result = entries.map(entry => {
      const fullPath = path.join(safePath, entry.name);
      const stats = fs.statSync(fullPath);
      return {
        name: entry.name,
        type: entry.isDirectory() ? 'directory' : 'file',
        size: stats.size,
        modified: stats.mtime.toISOString()
      };
    });
    
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
    };
  });

  server.registerTool('search_files', {
    description: 'Search for files matching a glob pattern recursively',
    inputSchema: {
      pattern: z.string().describe('Glob pattern (e.g., "*.ts", "**/*.js")'),
      directory: z.string().optional().describe('Directory to search in')
    }
  }, async ({ pattern, directory }) => {
    const searchDir = path.resolve(directory || '.');
    
    const matches = globSync(pattern, { cwd: searchDir, absolute: true });
    
    return {
      content: [{ type: 'text', text: matches.join('\n') || 'No files found' }]
    };
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

function globSync(pattern: string, options: { cwd: string; absolute: boolean }): string[] {
  const results: string[] = [];
  
  function walk(dir: string): void {
    if (!fs.existsSync(dir)) return;
    
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      
      if (entry.isDirectory() && !entry.name.startsWith('.')) {
        walk(fullPath);
      } else if (entry.isFile()) {
        if (matchPattern(entry.name, pattern)) {
          results.push(options.absolute ? fullPath : fullPath.replace(options.cwd, '.'));
        }
      }
    }
  }
  
  walk(options.cwd);
  return results;
}

function matchPattern(filename: string, pattern: string): boolean {
  if (pattern === '*') return true;
  
  if (pattern.startsWith('**/')) {
    const ext = pattern.slice(3);
    return filename.endsWith(ext.replace(/^\*\./, '.'));
  }
  
  if (pattern.includes('*')) {
    const regex = new RegExp(
      '^' + pattern.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$'
    );
    return regex.test(filename);
  }
  
  return filename === pattern;
}

main().catch(console.error);
