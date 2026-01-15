/**
 * CLI interface with commander.js
 */
import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { Marked } from 'marked';
import { markedTerminal } from 'marked-terminal';
import { input } from '@inquirer/prompts';
import { Agent } from '../agent';
import { loadConfig, validateConfig, ConfigError } from '../config';

const marked = new Marked(markedTerminal() as any);

/**
 * Show welcome banner
 */
function showWelcomeBanner(): void {
  console.clear();
  console.log(
    chalk.cyan.bold('\n╔═══════════════════════════════════════════════╗')
  );
  console.log(chalk.cyan.bold('║     AI Coding Assistant v0.1.0            ║'));
  console.log(chalk.cyan.bold('╚═══════════════════════════════════════════════╝'));
  console.log(chalk.gray('\nPowered by Azure OpenAI GPT-4.1'));
  console.log(chalk.gray('Press Ctrl+C to exit\n'));
}

/**
 * Interactive chat mode
 */
async function chatCommand(): Promise<void> {
  showWelcomeBanner();

  let agent: Agent;

  try {
    const config = loadConfig();
    validateConfig(config);
    agent = new Agent(config);
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(chalk.red.bold('\n✗ Configuration Error:'));
      console.error(chalk.red(error.message));
      console.error(
        chalk.yellow('\nPlease create a .env file with your Azure OpenAI credentials.')
      );
      process.exit(1);
    }
    throw error;
  }

  // CRITICAL: Keep event loop alive
  const keepAlive = setInterval(() => {}, 1000);

  // Handle Ctrl+C gracefully
  const cleanup = () => {
    console.log(chalk.yellow('\n\nGoodbye!'));
    clearInterval(keepAlive);
    process.exit(0);
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);

  // Main loop
  while (true) {
    try {
      const userInput = await input({
        message: chalk.green.bold('>'),
      });

      const trimmedInput = userInput.trim();

      if (trimmedInput.toLowerCase() === 'exit' || trimmedInput.toLowerCase() === 'quit') {
        cleanup();
        return;
      }

      if (trimmedInput.toLowerCase() === 'clear') {
        agent.reset();
        console.log(chalk.yellow('Conversation reset.'));
        continue;
      }

      if (!trimmedInput) {
        continue;
      }

      // Show thinking indicator
      const spinner = ora({
        text: chalk.cyan('Thinking...'),
        spinner: 'dots',
      }).start();

      try {
        const response = await agent.chat(trimmedInput);
        spinner.stop();

        console.log(chalk.blue.bold('\nAssistant:'));
        if (response) {
          const formatted = marked.parse(response);
          console.log(formatted);
        } else {
          console.log(chalk.dim('No response generated'));
        }
      } catch (error) {
        spinner.stop();
        console.error(
          chalk.red.bold('\n✗ Error:'),
          error instanceof Error ? error.message : String(error)
        );
      }
    } catch (error: any) {
      // Handle Ctrl+C in inquirer
      if (error.name === 'ExitPromptError') {
        cleanup();
        return;
      }
      throw error;
    }
  }
}

/**
 * Single question mode
 */
async function askCommand(message: string): Promise<void> {
  let agent: Agent;

  try {
    const config = loadConfig();
    validateConfig(config);
    agent = new Agent(config);
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(chalk.red.bold('\n✗ Configuration Error:'));
      console.error(chalk.red(error.message));
      console.error(
        chalk.yellow('\nPlease create a .env file with your Azure OpenAI credentials.')
      );
      process.exit(1);
    }
    throw error;
  }

  const spinner = ora({
    text: chalk.cyan('Thinking...'),
    spinner: 'dots',
  }).start();

  try {
    const response = await agent.chat(message);
    spinner.stop();

    console.log(chalk.blue.bold('\nAssistant:'));
    if (response) {
      const formatted = marked.parse(response);
      console.log(formatted);
    } else {
      console.log(chalk.dim('No response generated'));
    }
  } catch (error) {
    spinner.stop();
    console.error(
      chalk.red.bold('\n✗ Error:'),
      error instanceof Error ? error.message : String(error)
    );
    process.exit(1);
  }
}

/**
 * Version command
 */
function versionCommand(): void {
  console.log(chalk.cyan.bold('\nAI Coding Assistant v0.1.0'));
  console.log(chalk.gray('Powered by Azure OpenAI GPT-4.1'));
  console.log(chalk.gray('Production-grade TypeScript implementation\n'));
}

/**
 * Default mode - starts interactive session (like Claude Code)
 */
export async function startDefaultMode(): Promise<void> {
  await chatCommand();
}

/**
 * Setup CLI program
 */
export function createCLI(): Command {
  const program = new Command();

  program
    .name('aicode')
    .description('Production-grade AI coding assistant powered by Azure OpenAI')
    .version('0.1.0');

  program
    .command('chat')
    .description('Start an interactive chat session with the AI assistant')
    .action(chatCommand);

  program
    .command('ask <message>')
    .description('Ask a single question to the AI assistant')
    .action(askCommand);

  program
    .command('version')
    .description('Show version information')
    .action(versionCommand);

  return program;
}
