/**
 * Welcome screen - Claude Code style
 */
import chalk from 'chalk';
import * as path from 'path';

export class WelcomeScreen {
  /**
   * Show the complete welcome screen
   */
  static async show(): Promise<void> {
    console.clear();

    // Main welcome box
    this.showWelcomeBox();

    // Suggested prompts
    this.showSuggestedPrompts();

    console.log(''); // Extra line before prompt
  }

  /**
   * Show welcome box with ASCII art
   */
  private static showWelcomeBox(): void {
    const username = process.env.USER || process.env.USERNAME || 'User';
    const cwd = process.cwd();
    const projectName = path.basename(cwd);

    // Top border with version (like Claude Code)
    console.log(chalk.cyan('╭─ NC CLI v0.1.0 ──────────────────────────────────────────────────╮'));
    console.log(chalk.cyan('│') + '                                                                    ' + chalk.cyan('│'));
    console.log(
      chalk.cyan('│') +
        '                  ' +
        chalk.white.bold(`Welcome back ${username}!`) +
        '                          ' +
        chalk.cyan('│')
    );
    console.log(chalk.cyan('│') + '                                                                    ' + chalk.cyan('│'));

    // Add project info inside the box
    const line1 = `  NC CLI powered by Azure OpenAI GPT-4.1 · ${projectName}`;
    const padding1 = 68 - line1.length;
    console.log(
      chalk.cyan('│') +
        chalk.dim(line1) +
        ' '.repeat(Math.max(0, padding1)) +
        chalk.cyan('│')
    );

    const line2 = `  ${cwd}`;
    const padding2 = 68 - line2.length;
    console.log(
      chalk.cyan('│') +
        chalk.dim(line2) +
        ' '.repeat(Math.max(0, padding2)) +
        chalk.cyan('│')
    );

    console.log(chalk.cyan('│') + '                                                                    ' + chalk.cyan('│'));
    console.log(chalk.cyan('╰────────────────────────────────────────────────────────────────────╯'));

    console.log('');
  }


  /**
   * Show suggested prompts
   */
  private static showSuggestedPrompts(): void {
    console.log(chalk.dim('  Try:'));
    console.log(chalk.gray('    "Show me the project structure"'));
    console.log(chalk.gray('    "What files have been modified?"'));
    console.log(chalk.gray('    "Find all TODO comments in the code"'));
    console.log(chalk.gray('    "Create a hello world function"'));
    console.log('');
  }

  /**
   * Show bottom status line (like Claude Code)
   */
  static showStatusLine(suggestion?: string): void {
    console.log('');

    if (suggestion) {
      // Show suggestion
      const leftText = chalk.gray(`> ${suggestion}`);
      console.log(leftText);
    }

    // Show shortcuts hint
    console.log(chalk.dim('  ? for shortcuts'));
    console.log(''); // Add spacing before first prompt
  }

  /**
   * Show tips in a box (right side, like Claude Code)
   */
  static showTips(): void {
    console.log(chalk.yellow('╭─ Tips for getting started ─────────────────╮'));
    console.log(chalk.yellow('│') + ' Run /init to create a CLAUDE.md file      ' + chalk.yellow('│'));
    console.log(chalk.yellow('│') + ' with project context                      ' + chalk.yellow('│'));
    console.log(chalk.yellow('╰────────────────────────────────────────────╯'));
  }

  /**
   * Show minimal welcome (for subsequent runs in same session)
   */
  static showMinimal(): void {
    console.log('');
    console.log(chalk.cyan('─'.repeat(70)));
    console.log(chalk.dim('  NC CLI') + chalk.gray(' · Ready for next task'));
    console.log(chalk.cyan('─'.repeat(70)));
    console.log('');
  }
}
