import { exec } from 'child_process';
import { promisify } from 'util';
import { z } from 'zod';

const execAsync = promisify(exec);

const skill = {
  name: 'system-monitor',
  description: 'Monitor system processes and network connections',
  version: '1.0.0',
  tools: [
    {
      name: 'list_processes',
      description: 'List running system processes',
      inputSchema: z.object({
        limit: z.number().optional().describe('Maximum number of processes to return')
      }),
      handler: async (args: { limit?: number }) => {
        const limit = args.limit || 20;
        const platform = process.platform;
        
        let command: string;
        if (platform === 'win32') {
          command = `tasklist /FO LIST /NH | head -n ${limit * 3}`;
        } else {
          command = `ps aux --no-headers | head -n ${limit}`;
        }
        
        try {
          const { stdout } = await execAsync(command, { timeout: 5000 });
          return stdout.trim() || 'No processes found';
        } catch (error) {
          return `Error listing processes: ${error instanceof Error ? error.message : String(error)}`;
        }
      }
    },
    {
      name: 'network_connections',
      description: 'Show active network connections',
      inputSchema: z.object({}),
      handler: async () => {
        const platform = process.platform;
        let command: string;
        
        if (platform === 'win32') {
          command = 'netstat -ano | head -n 50';
        } else {
          command = 'netstat -tuln | head -n 30';
        }
        
        try {
          const { stdout } = await execAsync(command, { timeout: 5000 });
          return stdout.trim() || 'No network connections found';
        } catch (error) {
          return `Error listing network connections: ${error instanceof Error ? error.message : String(error)}`;
        }
      }
    },
    {
      name: 'system_info',
      description: 'Get system information (OS, CPU, memory)',
      inputSchema: z.object({}),
      handler: async () => {
        const os = require('os');
        const info = {
          platform: os.platform(),
          arch: os.arch(),
          cpuCores: os.cpus().length,
          totalMemory: `${(os.totalmem() / 1024 / 1024 / 1024).toFixed(2)} GB`,
          freeMemory: `${(os.freemem() / 1024 / 1024 / 1024).toFixed(2)} GB`,
          uptime: `${(os.uptime() / 3600).toFixed(2)} hours`,
          hostname: os.hostname()
        };
        return JSON.stringify(info, null, 2);
      }
    },
    {
      name: 'disk_usage',
      description: 'Show disk usage information',
      inputSchema: z.object({}),
      handler: async () => {
        const platform = process.platform;
        let command: string;
        
        if (platform === 'win32') {
          command = 'wmic logicaldisk get size,freespace,caption';
        } else {
          command = 'df -h';
        }
        
        try {
          const { stdout } = await execAsync(command, { timeout: 5000 });
          return stdout.trim() || 'Unable to get disk usage';
        } catch (error) {
          return `Error getting disk usage: ${error instanceof Error ? error.message : String(error)}`;
        }
      }
    }
  ]
};

export default skill;
