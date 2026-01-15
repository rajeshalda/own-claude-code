# AI Coding Assistant

**Production-grade AI coding assistant powered by Azure OpenAI GPT-4.1**

Built with TypeScript, following Claude Code's architecture principles for performance, type safety, and scalability.

## Features

- ✅ **Type-safe architecture** - Full TypeScript implementation
- ✅ **Production-ready** - Error handling, validation, logging
- ✅ **Tool system** - Read, write, edit files, execute commands
- ✅ **Beautiful CLI** - Rich terminal UI with markdown rendering
- ✅ **Agentic workflow** - Multi-turn conversations with tool execution
- ✅ **Azure OpenAI** - GPT-4.1 with function calling

## Architecture

```
src/
├── index.ts          # Entry point
├── cli/              # CLI interface (Commander.js, Chalk, Ora)
├── agent/            # Core agent loop with Azure OpenAI
├── tools/            # Tool definitions and executors
├── config/           # Configuration management
└── types/            # TypeScript type definitions
```

## Prerequisites

- **Node.js** >= 18.0.0
- **Azure OpenAI** account with GPT-4.1 deployment
- **npm** or **yarn**

## Installation

### 1. Clone and Install Dependencies

```bash
npm install
```

### 2. Configure Azure OpenAI

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env` with your Azure OpenAI credentials:

```env
AZURE_OPENAI_API_KEY=your_api_key_here
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-4.1
AZURE_OPENAI_API_VERSION=2024-08-01-preview
```

### 3. Build the Project

```bash
npm run build
```

## Usage

### Default Interactive Mode (Like Claude Code)

Just run the command - it starts in persistent interactive mode:

```bash
# Development
npm start

# Or after installing globally
aicode
```

**The session stays open until you press Ctrl+C**

### Other Commands

#### Explicit Chat Mode

```bash
npm start chat
# or: aicode chat
```

**In-session commands:**
- Type your message and press Enter
- Press `Ctrl+C` to exit
- Type `exit` or `quit` to end session
- Type `clear` to reset conversation

### Single Question

Ask a single question:

```bash
aicode ask "Create a hello world TypeScript file"
```

### Version Info

```bash
aicode version
```

## Example Use Cases

```bash
# Create files
aicode ask "Create a TypeScript interface for a User with name, email, and age"

# Read and analyze code
aicode chat
> Read the agent/index.ts file and explain how it works

# Edit code
> Add error logging to the chat function in agent/index.ts

# Execute commands
> List all TypeScript files in the src directory

# Debug
> Check for TypeScript compilation errors
```

## Development Scripts

```bash
# Build
npm run build

# Development mode with auto-reload
npm run dev

# Watch mode (auto-compile on changes)
npm run watch

# Lint
npm run lint

# Format code
npm run format

# Clean build artifacts
npm run clean
```

## Tool System

The assistant has access to these tools:

1. **read_file** - Read file contents
2. **write_file** - Create or overwrite files
3. **edit_file** - Replace text in files
4. **bash_command** - Execute shell commands (30s timeout)
5. **list_files** - List directory contents

## How It Works

1. User sends message
2. Agent calls Azure OpenAI GPT-4.1 with tool definitions
3. Model decides which tools to call (via function calling)
4. Tools execute and return results
5. Results feed back to model
6. Model generates final response or calls more tools
7. Process repeats (max 10 iterations)

## Production Features

- **Type safety** - Full TypeScript with strict mode
- **Error handling** - Comprehensive try-catch blocks
- **Config validation** - Validates environment variables on startup
- **Timeout protection** - 30s timeout for bash commands
- **Clean architecture** - Separation of concerns (CLI, Agent, Tools, Config)
- **Beautiful UI** - Chalk colors, Ora spinners, Marked markdown

## Comparison with Claude Code

| Feature | This Tool | Claude Code |
|---------|-----------|-------------|
| Language | TypeScript | TypeScript + Python + Shell |
| Type Safety | ✅ Full | ✅ Full |
| Tool System | ✅ 5 tools | ✅ 15+ tools |
| UI | ✅ Rich CLI | ✅ Rich CLI |
| Agent Loop | ✅ Yes | ✅ Yes |
| Production Ready | ✅ Yes | ✅ Yes |
| Open Source | ✅ Yes | ✅ Yes |

## Roadmap

### Phase 1 (MVP) ✅
- [x] Core tool system
- [x] Agent loop
- [x] CLI interface
- [x] TypeScript architecture

### Phase 2 (Next)
- [ ] Add grep/search tool
- [ ] Git operations (status, diff, commit)
- [ ] File tree visualization
- [ ] Conversation persistence
- [ ] Multi-file operations

### Phase 3 (Advanced)
- [ ] Code syntax highlighting
- [ ] LSP integration
- [ ] Plugin system
- [ ] Custom skills
- [ ] Telemetry and analytics

## Contributing

This is a personal project, but improvements are welcome:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run `npm run lint` and `npm run format`
5. Submit a pull request

## License

MIT

## Acknowledgments

- Inspired by [Claude Code](https://github.com/anthropics/claude-code)
- Powered by Azure OpenAI GPT-4.1
- Built with TypeScript, Commander.js, Chalk, Ora, Marked
