/**
 * Tool system - definitions and executors
 */
import * as fs from 'fs/promises';
import * as path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { glob } from 'glob';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { Tool, ToolRegistry, ToolExecutionResult } from '../types';

const execAsync = promisify(exec);

/**
 * Read file tool
 */
async function readFile(args: Record<string, unknown>): Promise<ToolExecutionResult> {
  try {
    const filePath = args.file_path as string;
    const content = await fs.readFile(filePath, 'utf-8');
    return {
      success: true,
      output: `File contents of ${filePath}:\n${content}`,
    };
  } catch (error) {
    return {
      success: false,
      output: '',
      error: `Error reading file: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * Write file tool
 */
async function writeFile(args: Record<string, unknown>): Promise<ToolExecutionResult> {
  try {
    const filePath = args.file_path as string;
    const content = args.content as string;

    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(filePath, content, 'utf-8');

    return {
      success: true,
      output: `Successfully wrote to ${filePath}`,
    };
  } catch (error) {
    return {
      success: false,
      output: '',
      error: `Error writing file: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * Edit file tool
 */
async function editFile(args: Record<string, unknown>): Promise<ToolExecutionResult> {
  try {
    const filePath = args.file_path as string;
    const oldText = args.old_text as string;
    const newText = args.new_text as string;

    let content = await fs.readFile(filePath, 'utf-8');

    if (!content.includes(oldText)) {
      return {
        success: false,
        output: '',
        error: `Text to replace not found in ${filePath}`,
      };
    }

    content = content.replace(oldText, newText);
    await fs.writeFile(filePath, content, 'utf-8');

    return {
      success: true,
      output: `Successfully edited ${filePath}`,
    };
  } catch (error) {
    return {
      success: false,
      output: '',
      error: `Error editing file: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * Bash command tool
 */
async function bashCommand(args: Record<string, unknown>): Promise<ToolExecutionResult> {
  try {
    const command = args.command as string;
    const { stdout, stderr } = await execAsync(command, { timeout: 30000 });

    return {
      success: true,
      output: `Command output:\n${stdout || stderr}`,
    };
  } catch (error) {
    return {
      success: false,
      output: '',
      error: `Error executing command: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * Glob tool - Fast file pattern matching
 */
async function globFiles(args: Record<string, unknown>): Promise<ToolExecutionResult> {
  try {
    const pattern = args.pattern as string;
    const cwd = (args.path as string) || process.cwd();

    const matches = await glob(pattern, {
      cwd,
      dot: true,
      ignore: ['**/node_modules/**', '**/.git/**'],
    });

    if (matches.length === 0) {
      return {
        success: true,
        output: `No files match pattern: ${pattern}`,
      };
    }

    return {
      success: true,
      output: `Found ${matches.length} file(s) matching "${pattern}":\n${matches.join('\n')}`,
    };
  } catch (error) {
    return {
      success: false,
      output: '',
      error: `Error in glob search: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * Grep tool - Content search using grep/findstr
 */
async function grepContent(args: Record<string, unknown>): Promise<ToolExecutionResult> {
  try {
    const pattern = args.pattern as string;
    const pathArg = (args.path as string) || '.';
    const fileGlob = (args.glob as string) || '*';

    // Use findstr on Windows, grep on Unix
    const isWindows = process.platform === 'win32';
    let command: string;

    if (isWindows) {
      // Windows findstr command
      command = `findstr /S /N /I /C:"${pattern}" ${path.join(pathArg, fileGlob)}`;
    } else {
      // Unix grep command
      command = `grep -rn -i "${pattern}" ${pathArg} --include="${fileGlob}"`;
    }

    const { stdout, stderr } = await execAsync(command, { timeout: 30000 });

    if (!stdout && !stderr) {
      return {
        success: true,
        output: `No matches found for: ${pattern}`,
      };
    }

    return {
      success: true,
      output: `Search results for "${pattern}":\n${stdout || stderr}`,
    };
  } catch (error: any) {
    // grep/findstr returns non-zero exit code when no matches found
    if (error.code === 1) {
      return {
        success: true,
        output: `No matches found for: ${args.pattern}`,
      };
    }
    return {
      success: false,
      output: '',
      error: `Error in grep search: ${error.message}`,
    };
  }
}

/**
 * LS tool - List directory contents with details
 */
async function listDirectory(args: Record<string, unknown>): Promise<ToolExecutionResult> {
  try {
    const directory = (args.path as string) || '.';
    const showHidden = (args.show_hidden as boolean) || false;

    const entries = await fs.readdir(directory, { withFileTypes: true });
    const filtered = showHidden ? entries : entries.filter((e) => !e.name.startsWith('.'));

    const details = await Promise.all(
      filtered.map(async (entry) => {
        const fullPath = path.join(directory, entry.name);
        try {
          const stats = await fs.stat(fullPath);
          const type = entry.isDirectory() ? 'DIR ' : 'FILE';
          const size = entry.isDirectory() ? '' : ` (${stats.size} bytes)`;
          return `${type} ${entry.name}${size}`;
        } catch {
          return `${entry.isDirectory() ? 'DIR ' : 'FILE'} ${entry.name}`;
        }
      })
    );

    return {
      success: true,
      output: `Contents of ${directory}:\n${details.join('\n')}`,
    };
  } catch (error) {
    return {
      success: false,
      output: '',
      error: `Error listing directory: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * WebFetch tool - Fetch content from URLs
 */
async function webFetch(args: Record<string, unknown>): Promise<ToolExecutionResult> {
  try {
    const url = args.url as string;
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    // Parse HTML and extract text content
    const $ = cheerio.load(response.data);

    // Remove script and style tags
    $('script, style').remove();

    // Get text content
    const text = $('body').text().trim().replace(/\s+/g, ' ').substring(0, 5000);

    return {
      success: true,
      output: `Content from ${url}:\n${text}\n\n(truncated to 5000 chars)`,
    };
  } catch (error: any) {
    return {
      success: false,
      output: '',
      error: `Error fetching URL: ${error.message}`,
    };
  }
}

/**
 * Git Status tool
 */
async function gitStatus(_args: Record<string, unknown>): Promise<ToolExecutionResult> {
  try {
    const { stdout } = await execAsync('git status', { timeout: 10000 });
    return {
      success: true,
      output: `Git status:\n${stdout}`,
    };
  } catch (error: any) {
    return {
      success: false,
      output: '',
      error: `Error running git status: ${error.message}`,
    };
  }
}

/**
 * Git Diff tool
 */
async function gitDiff(args: Record<string, unknown>): Promise<ToolExecutionResult> {
  try {
    const files = (args.files as string) || '';
    const command = files ? `git diff ${files}` : 'git diff';
    const { stdout } = await execAsync(command, { timeout: 10000 });

    if (!stdout) {
      return {
        success: true,
        output: 'No changes to show',
      };
    }

    return {
      success: true,
      output: `Git diff:\n${stdout}`,
    };
  } catch (error: any) {
    return {
      success: false,
      output: '',
      error: `Error running git diff: ${error.message}`,
    };
  }
}

/**
 * Git Log tool
 */
async function gitLog(args: Record<string, unknown>): Promise<ToolExecutionResult> {
  try {
    const count = (args.count as number) || 10;
    const { stdout } = await execAsync(`git log -${count} --oneline`, { timeout: 10000 });

    return {
      success: true,
      output: `Recent commits (last ${count}):\n${stdout}`,
    };
  } catch (error: any) {
    return {
      success: false,
      output: '',
      error: `Error running git log: ${error.message}`,
    };
  }
}

/**
 * TodoWrite tool - Create/update task list
 */
async function todoWrite(args: Record<string, unknown>): Promise<ToolExecutionResult> {
  try {
    const todos = args.todos as Array<{ task: string; status: string }>;
    const todoPath = '.ai-todo.json';

    await fs.writeFile(todoPath, JSON.stringify(todos, null, 2), 'utf-8');

    return {
      success: true,
      output: `Updated ${todos.length} todos in ${todoPath}`,
    };
  } catch (error: any) {
    return {
      success: false,
      output: '',
      error: `Error writing todos: ${error.message}`,
    };
  }
}

/**
 * TodoRead tool - Read task list
 */
async function todoRead(_args: Record<string, unknown>): Promise<ToolExecutionResult> {
  try {
    const todoPath = '.ai-todo.json';

    try {
      const content = await fs.readFile(todoPath, 'utf-8');
      const todos = JSON.parse(content);

      const formatted = todos.map((t: any, i: number) =>
        `${i + 1}. [${t.status}] ${t.task}`
      ).join('\n');

      return {
        success: true,
        output: `Current todos:\n${formatted}`,
      };
    } catch {
      return {
        success: true,
        output: 'No todos found. Create some with todo_write.',
      };
    }
  } catch (error: any) {
    return {
      success: false,
      output: '',
      error: `Error reading todos: ${error.message}`,
    };
  }
}

/**
 * Tool definitions
 */
const toolDefinitions: Tool[] = [
  {
    type: 'function',
    function: {
      name: 'read_file',
      description: 'Read the contents of a file from the filesystem',
      parameters: {
        type: 'object',
        properties: {
          file_path: {
            type: 'string',
            description: 'The absolute or relative path to the file to read',
          },
        },
        required: ['file_path'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Write content to a file. Creates new file or overwrites existing one.',
      parameters: {
        type: 'object',
        properties: {
          file_path: {
            type: 'string',
            description: 'The absolute or relative path to the file to write',
          },
          content: {
            type: 'string',
            description: 'The content to write to the file',
          },
        },
        required: ['file_path', 'content'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'edit_file',
      description: 'Edit a file by replacing old_text with new_text',
      parameters: {
        type: 'object',
        properties: {
          file_path: {
            type: 'string',
            description: 'The path to the file to edit',
          },
          old_text: {
            type: 'string',
            description: 'The exact text to find and replace',
          },
          new_text: {
            type: 'string',
            description: 'The new text to replace with',
          },
        },
        required: ['file_path', 'old_text', 'new_text'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'bash_command',
      description: 'Execute a bash/shell command and return the output',
      parameters: {
        type: 'object',
        properties: {
          command: {
            type: 'string',
            description: 'The bash command to execute',
          },
        },
        required: ['command'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'glob',
      description:
        'Fast file pattern matching tool. Supports glob patterns like "**/*.js" or "src/**/*.ts". Returns matching file paths. Use this to find files by name patterns.',
      parameters: {
        type: 'object',
        properties: {
          pattern: {
            type: 'string',
            description: 'The glob pattern to match files against (e.g., "**/*.ts", "src/**/*.js")',
          },
          path: {
            type: 'string',
            description: 'The directory to search in (default: current working directory)',
          },
        },
        required: ['pattern'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'grep',
      description:
        'Powerful content search tool for finding text/code patterns in files. Searches file contents recursively. ALWAYS use this for searching code content.',
      parameters: {
        type: 'object',
        properties: {
          pattern: {
            type: 'string',
            description: 'The text or pattern to search for',
          },
          path: {
            type: 'string',
            description: 'The directory to search in (default: current directory)',
          },
          glob: {
            type: 'string',
            description: 'File pattern to filter (e.g., "*.js", "*.ts")',
          },
        },
        required: ['pattern'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'ls',
      description: 'List directory contents with file/directory types and sizes',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'The directory path to list (default: current directory)',
          },
          show_hidden: {
            type: 'boolean',
            description: 'Show hidden files (starting with .)',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'web_fetch',
      description: 'Fetch and extract text content from a web URL',
      parameters: {
        type: 'object',
        properties: {
          url: {
            type: 'string',
            description: 'The URL to fetch content from',
          },
        },
        required: ['url'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'git_status',
      description: 'Show the working tree status (git status)',
      parameters: {
        type: 'object',
        properties: {},
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'git_diff',
      description: 'Show changes between commits, commit and working tree, etc (git diff)',
      parameters: {
        type: 'object',
        properties: {
          files: {
            type: 'string',
            description: 'Specific files to diff (optional)',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'git_log',
      description: 'Show commit logs (git log)',
      parameters: {
        type: 'object',
        properties: {
          count: {
            type: 'number',
            description: 'Number of commits to show (default: 10)',
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'todo_write',
      description: 'Create or update a task list',
      parameters: {
        type: 'object',
        properties: {
          todos: {
            type: 'array',
            description: 'Array of todo items with task and status',
            items: {
              type: 'object',
              properties: {
                task: { type: 'string' },
                status: { type: 'string' },
              },
            },
          },
        },
        required: ['todos'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'todo_read',
      description: 'Read the current task list',
      parameters: {
        type: 'object',
        properties: {},
        required: [],
      },
    },
  },
];

/**
 * Build tool registry with executors
 */
export function createToolRegistry(): ToolRegistry {
  return {
    read_file: {
      definition: toolDefinitions[0],
      executor: readFile,
    },
    write_file: {
      definition: toolDefinitions[1],
      executor: writeFile,
    },
    edit_file: {
      definition: toolDefinitions[2],
      executor: editFile,
    },
    bash_command: {
      definition: toolDefinitions[3],
      executor: bashCommand,
    },
    glob: {
      definition: toolDefinitions[4],
      executor: globFiles,
    },
    grep: {
      definition: toolDefinitions[5],
      executor: grepContent,
    },
    ls: {
      definition: toolDefinitions[6],
      executor: listDirectory,
    },
    web_fetch: {
      definition: toolDefinitions[7],
      executor: webFetch,
    },
    git_status: {
      definition: toolDefinitions[8],
      executor: gitStatus,
    },
    git_diff: {
      definition: toolDefinitions[9],
      executor: gitDiff,
    },
    git_log: {
      definition: toolDefinitions[10],
      executor: gitLog,
    },
    todo_write: {
      definition: toolDefinitions[11],
      executor: todoWrite,
    },
    todo_read: {
      definition: toolDefinitions[12],
      executor: todoRead,
    },
  };
}

export function getToolDefinitions(): Tool[] {
  return toolDefinitions;
}
