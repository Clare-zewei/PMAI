import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

interface ClaudeMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ClaudeResponse {
  content: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
}

class ClaudeService {
  private client: Anthropic;
  private maxRetries = 3;
  private timeoutMs = 30000;

  constructor() {
    this.client = new Anthropic({
      apiKey: config.anthropicApiKey,
      maxRetries: this.maxRetries,
      timeout: this.timeoutMs,
    });
  }

  async sendMessage(
    messages: ClaudeMessage[],
    systemPrompt?: string
  ): Promise<ClaudeResponse> {
    try {
      logger.info('Sending message to Claude API', {
        messageCount: messages.length,
        model: config.claudeModel,
        hasSystemPrompt: !!systemPrompt,
      });

      const response = await this.client.messages.create({
        model: config.claudeModel,
        max_tokens: 4000,
        temperature: 0.7,
        system: systemPrompt,
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content,
        })),
      });

      const content = response.content[0];
      if (content?.type !== 'text') {
        throw new Error('Unexpected response format from Claude API');
      }

      const result: ClaudeResponse = {
        content: content.text,
        usage: {
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
        },
      };

      logger.info('Received response from Claude API', {
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
        responseLength: result.content.length,
      });

      return result;
    } catch (error) {
      logger.error('Error calling Claude API:', error);

      if (error instanceof Error) {
        if (error.message.includes('rate_limit')) {
          throw new Error('Claude API rate limit exceeded. Please try again later.');
        }
        if (error.message.includes('authentication')) {
          throw new Error('Claude API authentication failed. Please check your API key.');
        }
        if (error.message.includes('timeout')) {
          throw new Error('Claude API request timed out. Please try again.');
        }
      }

      throw new Error('Failed to get response from Claude API');
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const testResponse = await this.sendMessage([
        { role: 'user', content: 'Hello, please respond with "Connection successful"' }
      ]);

      return testResponse.content.includes('Connection successful');
    } catch (error) {
      logger.error('Claude API connection test failed:', error);
      return false;
    }
  }

  async generateProjectSuggestions(projectDescription: string): Promise<string> {
    const systemPrompt = `You are an experienced project manager. Based on the project description provided, generate helpful suggestions for project planning, including potential tasks, milestones, and considerations. Keep your response structured and actionable.`;

    const response = await this.sendMessage([
      {
        role: 'user',
        content: `Please analyze this project description and provide suggestions: ${projectDescription}`
      }
    ], systemPrompt);

    return response.content;
  }

  async generateTaskBreakdown(taskDescription: string): Promise<string> {
    const systemPrompt = `You are an experienced project manager. Break down the given task into smaller, manageable subtasks. Provide clear, actionable steps that can be easily tracked and completed.`;

    const response = await this.sendMessage([
      {
        role: 'user',
        content: `Please break down this task into subtasks: ${taskDescription}`
      }
    ], systemPrompt);

    return response.content;
  }
}

export const claudeService = new ClaudeService();