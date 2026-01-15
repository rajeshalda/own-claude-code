/**
 * Tool execution display - Claude Code style
 */
import chalk from 'chalk';

export class ToolDisplay {

  /**
   * Show tool execution start
   */
  static showToolStart(toolName: string, args: Record<string, unknown>): void {
    // Format args for display (compact, single value if only one arg)
    const entries = Object.entries(args);
    let argsStr = '';

    if (entries.length === 1 && entries[0][0] !== 'show_hidden') {
      // Single arg - just show the value
      const value = entries[0][1];
      if (typeof value === 'string') {
        argsStr = value.length > 60 ? `"${value.substring(0, 57)}..."` : `"${value}"`;
      } else {
        argsStr = JSON.stringify(value);
      }
    } else if (entries.length > 0) {
      // Multiple args
      argsStr = entries
        .filter(([key]) => key !== 'show_hidden' || args[key] !== false)
        .map(([key, value]) => {
          if (typeof value === 'string' && value.length > 40) {
            return `${key}: "${value.substring(0, 37)}..."`;
          }
          return `${key}: ${JSON.stringify(value)}`;
        })
        .join(', ');
    }

    // Show with green dot (in progress)
    process.stdout.write('\n' + chalk.green('● ') + chalk.bold(this.formatToolName(toolName)));
    if (argsStr) {
      process.stdout.write(chalk.gray(`(${argsStr})`));
    }
    process.stdout.write(chalk.gray('…\n'));
  }

  /**
   * Show tool execution completion
   */
  static showToolComplete(
    toolName: string,
    args: Record<string, unknown>,
    result: string,
    success: boolean
  ): void {
    // Format tool name
    const formattedName = this.formatToolName(toolName);

    // Format args (same logic as showToolStart)
    const entries = Object.entries(args);
    let argsStr = '';

    if (entries.length === 1 && entries[0][0] !== 'show_hidden') {
      const value = entries[0][1];
      if (typeof value === 'string') {
        argsStr = value.length > 60 ? `"${value.substring(0, 57)}..."` : `"${value}"`;
      } else {
        argsStr = JSON.stringify(value);
      }
    } else if (entries.length > 0) {
      argsStr = entries
        .filter(([key]) => key !== 'show_hidden' || args[key] !== false)
        .map(([key, value]) => {
          if (typeof value === 'string' && value.length > 40) {
            return `${key}: "${value.substring(0, 37)}..."`;
          }
          return `${key}: ${JSON.stringify(value)}`;
        })
        .join(', ');
    }

    // Show completion with checkmark
    const icon = success ? chalk.green('✓ ') : chalk.red('✗ ');
    process.stdout.write(icon + chalk.bold(formattedName));
    if (argsStr) {
      process.stdout.write(chalk.gray(`(${argsStr})`));
    }
    process.stdout.write('\n');

    // Show result details with indented L
    this.showToolDetails(result, success);
  }

  /**
   * Show tool details with L indentation (Claude Code style)
   */
  private static showToolDetails(result: string, success: boolean): void {
    const lines = result.split('\n').filter(line => line.trim()).slice(0, 3);
    lines.forEach((line, index) => {
      const color = success ? chalk.gray : chalk.red;
      const prefix = index === 0 ? '  └ ' : '    ';
      const truncated = line.length > 80 ? line.substring(0, 77) + '...' : line;
      process.stdout.write(color(prefix + truncated) + '\n');
    });
  }

  /**
   * Format tool name (capitalize, remove underscores)
   */
  private static formatToolName(toolName: string): string {
    return toolName
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join('');
  }

  /**
   * Show streaming thinking indicator
   */
  static showThinking(): () => void {
    const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    let i = 0;
    let startTime = Date.now();

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      process.stdout.write(
        `\r${chalk.cyan(frames[i % frames.length])} Thinking... ${elapsed}s`
      );
      i++;
    }, 80);

    // Return cleanup function
    return () => {
      clearInterval(interval);
      process.stdout.write('\r' + ' '.repeat(50) + '\r'); // Clear line
    };
  }

  /**
   * Show call summary (like Claude's "Call" display)
   */
  static showCallSummary(toolNames: string[], duration: number): void {
    const toolList = toolNames.map((name) => this.formatToolName(name)).join(', ');
    console.log(
      chalk.green('● ') +
        chalk.bold('Call') +
        chalk.gray(`(${toolList})…`) +
        chalk.dim(` ${duration.toFixed(1)}s`)
    );
  }

  /**
   * Show "Done" message
   */
  static showDone(toolCount: number, duration: number): void {
    console.log(
      chalk.gray(`  └ Done (${toolCount} tool use${toolCount > 1 ? 's' : ''} · ${duration.toFixed(1)}s)\n`)
    );
  }
}
