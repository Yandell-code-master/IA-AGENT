import { exec } from 'child_process';

const DANGEROUS_PATTERNS = [
  /\brm\s+-rf\s+/i,
  /\brm\s+-r\s+/i,
  /\brm\s+-f\s+/i,
  /\bdel\s+/i,
  /\brmdir\s+/i,
  /\brd\s+/i,
  /\bformat\s+/i,
  /\bshutdown\b/i,
  /\breboot\b/i,
  /\bdd\s+if=.*of=\/dev\//i,
  /\bmkfs\b/i,
  /\|\s*rm\s+/i,
  /\bremove-item\s+/i,
  /\brm\s+/i
];

export interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut?: boolean;
}

export interface ExecutionResult {
  content: string;
  isError?: boolean;
}

export class TerminalExecutor {
  private cwd: string;

  constructor(cwd: string = process.cwd()) {
    this.cwd = cwd;
  }

  setCwd(cwd: string): void {
    this.cwd = cwd;
  }

  isDangerous(command: string): boolean {
    return DANGEROUS_PATTERNS.some(pattern => pattern.test(command));
  }

  async execute(command: string, timeout: number = 30000): Promise<CommandResult> {
    return new Promise((resolve) => {
      const proc = exec(command, {
        cwd: this.cwd,
        maxBuffer: 10 * 1024 * 1024
      });

      let stdout = '';
      let stderr = '';
      let timedOut = false;

      const timer = setTimeout(() => {
        timedOut = true;
        proc.kill('SIGKILL');
      }, timeout);

      proc.stdout?.on('data', (data) => {
        stdout += data;
      });

      proc.stderr?.on('data', (data) => {
        stderr += data;
      });

      proc.on('close', (code) => {
        clearTimeout(timer);
        resolve({
          stdout,
          stderr,
          exitCode: code,
          timedOut
        });
      });

      proc.on('error', (err) => {
        clearTimeout(timer);
        resolve({
          stdout,
          stderr: err.message,
          exitCode: 1,
          timedOut
        });
      });
    });
  }

  async executeWithConfirmation(command: string): Promise<ExecutionResult> {
    if (this.isDangerous(command)) {
      const readline = await import('readline');
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });

      const answer = await new Promise<string>((resolve) => {
        rl.question(`\n⚠️  Comando potencialmente peligroso detectado:\n   ${command}\n\n¿Deseas ejecutarlo de todos modos? (y/N): `, (ans) => {
          rl.close();
          resolve(ans.trim().toLowerCase());
        });
      });

      if (answer !== 'y' && answer !== 'yes') {
        return {
          content: 'Cancelado por el usuario.',
          isError: false
        };
      }
    }

    return this.execute(command).then((result) => this.formatOutput(result));
  }

  formatOutput(result: CommandResult): ExecutionResult {
    let output = '';

    if (result.timedOut) {
      output += '⚠️  Comando ejecutado con timeout\n\n';
    }

    if (result.stdout) {
      output += result.stdout;
    }

    if (result.stderr) {
      if (output) output += '\n\n';
      output += `❌ stderr:\n${result.stderr}`;
    }

    if (!output) {
      output = '(sin output)';
    }

    output += `\n\n[Exit code: ${result.exitCode}]`;

    return {
      content: output,
      isError: result.exitCode !== 0
    };
  }
}

export const terminalExecutor = new TerminalExecutor();
