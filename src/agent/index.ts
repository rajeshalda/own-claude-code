/**
 * AI Agent with Azure OpenAI integration
 */
import { AzureOpenAI } from 'openai';
import { AzureOpenAIConfig, Message, ToolCall } from '../types';
import { createToolRegistry, getToolDefinitions } from '../tools';
import { ToolDisplay } from '../ui/tool-display';

export class Agent {
  private client: AzureOpenAI;
  private deploymentName: string;
  private conversationHistory: Message[];
  private toolRegistry = createToolRegistry();
  private maxIterations = 10;

  private systemPrompt = `You are an AI coding assistant similar to Claude Code. You help users with software development tasks.

You have access to tools to:
- Read files from the filesystem
- Write new files or overwrite existing ones
- Edit files by replacing text
- Execute bash/shell commands
- List files in directories

When the user asks you to perform tasks:
1. Use the appropriate tools to accomplish the task
2. Be concise and clear in your responses
3. Execute commands and file operations as needed
4. Provide helpful feedback about what you're doing

Always use tools when needed rather than just describing what to do.`;

  constructor(config: AzureOpenAIConfig) {
    this.client = new AzureOpenAI({
      apiKey: config.apiKey,
      endpoint: config.endpoint,
      apiVersion: config.apiVersion,
      deployment: config.deploymentName,
    });
    this.deploymentName = config.deploymentName;
    this.conversationHistory = [
      {
        role: 'system',
        content: this.systemPrompt,
      },
    ];
  }

  /**
   * Process user message and return response
   */
  async chat(userMessage: string): Promise<string> {
    // Add user message to history
    this.conversationHistory.push({
      role: 'user',
      content: userMessage,
    });

    let iteration = 0;

    while (iteration < this.maxIterations) {
      iteration++;

      try {
        // Call Azure OpenAI
        const response = await this.client.chat.completions.create({
          model: this.deploymentName,
          messages: this.conversationHistory as any,
          tools: getToolDefinitions() as any,
        });

        const choice = response.choices[0];
        if (!choice) {
          throw new Error('No response from model');
        }

        const message = choice.message;

        // Add assistant response to history
        this.conversationHistory.push({
          role: 'assistant',
          content: message.content,
          tool_calls: message.tool_calls as ToolCall[] | undefined,
        });

        // Check if model wants to call tools
        if (!message.tool_calls || message.tool_calls.length === 0) {
          // No tool calls, return the response
          return message.content || 'No response generated';
        }

        // Execute tool calls
        const toolStartTime = Date.now();
        const toolNames: string[] = [];

        for (const toolCall of message.tool_calls) {
          if (toolCall.type !== 'function') continue;

          const functionName = toolCall.function.name;
          const functionArgs = JSON.parse(toolCall.function.arguments);
          toolNames.push(functionName);

          // Get tool from registry
          const tool = this.toolRegistry[functionName];
          if (!tool) {
            ToolDisplay.showToolComplete(functionName, functionArgs, 'Unknown tool', false);
            this.conversationHistory.push({
              role: 'tool',
              tool_call_id: toolCall.id,
              name: functionName,
              content: `Error: Unknown tool '${functionName}'`,
            });
            continue;
          }

          // Show tool execution start
          ToolDisplay.showToolStart(functionName, functionArgs);

          // Execute the tool
          const result = await tool.executor(functionArgs);

          // Show tool completion
          ToolDisplay.showToolComplete(
            functionName,
            functionArgs,
            result.success ? result.output : result.error || 'Unknown error',
            result.success
          );

          // Add tool result to conversation history
          this.conversationHistory.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            name: functionName,
            content: result.success ? result.output : result.error || 'Unknown error',
          });
        }

        // Show summary
        const toolDuration = (Date.now() - toolStartTime) / 1000;
        if (toolNames.length > 0) {
          ToolDisplay.showDone(toolNames.length, toolDuration);
        }
      } catch (error) {
        throw new Error(
          `Agent error: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }

    return 'Max iterations reached. Please start a new conversation.';
  }

  /**
   * Reset conversation history
   */
  reset(): void {
    this.conversationHistory = [
      {
        role: 'system',
        content: this.systemPrompt,
      },
    ];
  }

  /**
   * Get conversation history
   */
  getHistory(): Message[] {
    return [...this.conversationHistory];
  }
}
