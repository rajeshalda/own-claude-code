#!/usr/bin/env node

const readline = require('readline');

console.log('Starting test...');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

process.on('SIGINT', () => {
  console.log('\nExiting...');
  rl.close();
  process.exit(0);
});

const question = (prompt) => {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
};

async function main() {
  console.log('Entering loop...');
  while (true) {
    const answer = await question('> ');
    console.log('You said:', answer);

    if (answer.trim() === 'exit') {
      console.log('Goodbye!');
      rl.close();
      process.exit(0);
    }
  }
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
