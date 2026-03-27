import { exec } from 'child_process';
import { promisify } from 'util';
import { z } from 'zod';

const execAsync = promisify(exec);

const skill = {
  name: 'terminal',
  description: 'Execute shell commands',
  version: '1.0.0',
  tools: [
    {
      name: 'execute_shell',
      description: 'Execute a shell command. Note: The agent will ask for confirmation before running dangerous commands.',
      inputSchema: z.object({
        command: z.string().describe('The shell command to execute')
      }),
      handler: async (args: { command: string }) => {
        try {
          const { stdout, stderr } = await execAsync(args.command, {
            timeout: 30000,
            maxBuffer: 10 * 1024 * 1024
          });
          
          let result = stdout;
          if (stderr) {
            result += (result ? '\n' : '') + 'STDERR: ' + stderr;
          }
          return result || '(command completed with no output)';
        } catch (error) {
          return `Error: ${error instanceof Error ? error.message : String(error)}`;
        }
      }
    },
    {
      name: 'get_cwd',
      description: 'Get the current working directory',
      inputSchema: z.object({}),
      handler: async () => {
        return process.cwd();
      }
    },
    {
      name: 'change_directory',
      description: 'Change the current working directory',
      inputSchema: z.object({
        path: z.string().describe('The directory path to change to')
      }),
      handler: async (args: { path: string }) => {
        try {
          process.chdir(args.path);
          return `Changed directory to: ${process.cwd()}`;
        } catch (error) {
          return `Error: ${error instanceof Error ? error.message : String(error)}`;
        }
      }
    },
    {
      name: 'list_files',
      description: 'List files in a directory',
      inputSchema: z.object({
        path: z.string().optional().describe('Directory path (default: current directory)')
      }),
      handler: async (args: { path?: string }) => {
        const fs = await import('fs');
        const path = await import('path');
        const dir = args.path || '.';
        
        try {
          const entries = fs.readdirSync(dir, { withFileTypes: true });
          const result = entries.map(e => ({
            name: e.name,
            type: e.isDirectory() ? 'dir' : 'file'
          }));
          return JSON.stringify(result, null, 2);
        } catch (error) {
          return `Error: ${error instanceof Error ? error.message : String(error)}`;
        }
      }
    }
  ]
};

export default skill;
