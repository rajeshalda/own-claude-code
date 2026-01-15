#!/usr/bin/env node
/**
 * AI Coding Assistant - Entry point
 */
import { createCLI, startDefaultMode } from './cli';

async function main() {
  const program = createCLI();

  // If no command provided, start interactive mode by default
  if (process.argv.length === 2) {
    await startDefaultMode();
  } else {
    await program.parseAsync(process.argv);
  }
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
