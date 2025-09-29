import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import { redisService } from '../services/redis.js';
import crypto from 'crypto';

export interface ParseProjectRequest {
  projectType: 'innovation' | 'maintenance';
  description: string;
  teamSize: number;
  estimatedWeeks?: number | null;
}

export interface ParsedTask {
  title: string;
  description: string;
  estimatedHours: number;
  weekNumber: number;
  dependencies: string[];
}

export interface ParsedModule {
  name: string;
  description: string;
  order: number;
  tasks: ParsedTask[];
}

export interface ParsedProjectSummary {
  totalModules: number;
  totalTasks: number;
  totalHours: number;
  criticalPath: string[];
}

export interface ParsedProject {
  suggestedWeeks: number;
  modules: ParsedModule[];
  summary: ParsedProjectSummary;
}

export interface ParseProjectResponse {
  success: boolean;
  data?: ParsedProject;
  metadata?: {
    aiModel: string;
    processingTime: number;
    cached: boolean;
    similarityMatch?: boolean;
  };
  error?: {
    code: string;
    message: string;
    suggestion?: string;
  };
  fallback?: {
    template: string;
  };
}

class ClaudeProjectParserService {
  private client: Anthropic;
  private maxRetries = 3;
  private timeoutMs = 30000;
  private cachePrefix = 'parse:';
  private cacheTTL = 7 * 24 * 60 * 60; // 7 days
  private similarityThreshold = 0.9;

  constructor() {
    this.client = new Anthropic({
      apiKey: config.anthropicApiKey,
      maxRetries: this.maxRetries,
      timeout: this.timeoutMs,
    });
  }

  async parseProject(request: ParseProjectRequest): Promise<ParseProjectResponse> {
    const startTime = Date.now();

    try {
      // Input validation
      this.validateInput(request);

      // Check cache first
      const cacheResult = await this.checkCache(request);
      if (cacheResult) {
        logger.info('Cache hit for project parsing', {
          projectType: request.projectType,
          teamSize: request.teamSize,
          similarity: cacheResult.similarity
        });

        return {
          success: true,
          data: cacheResult.data,
          metadata: {
            aiModel: config.claudeModel,
            processingTime: Date.now() - startTime,
            cached: true,
            similarityMatch: cacheResult.similarity < 1.0
          }
        };
      }

      // Generate Claude prompt
      const prompt = this.buildPrompt(request);

      logger.info('Sending project parsing request to Claude', {
        projectType: request.projectType,
        teamSize: request.teamSize,
        descriptionLength: request.description.length,
        estimatedWeeks: request.estimatedWeeks
      });

      // Call Claude API with retry logic
      const response = await this.callClaudeWithRetry(prompt);

      // Extract and validate JSON
      const parsedProject = this.extractAndValidateJSON(response.content);

      // Post-process the result
      const optimizedProject = this.postProcessProject(parsedProject, request);

      // Cache the result
      await this.cacheResult(request, optimizedProject);

      const processingTime = Date.now() - startTime;

      logger.info('Project parsing completed successfully', {
        processingTime,
        modules: optimizedProject.modules.length,
        totalTasks: optimizedProject.summary.totalTasks,
        suggestedWeeks: optimizedProject.suggestedWeeks,
        inputTokens: response.usage.inputTokens,
        outputTokens: response.usage.outputTokens
      });

      return {
        success: true,
        data: optimizedProject,
        metadata: {
          aiModel: config.claudeModel,
          processingTime,
          cached: false
        }
      };

    } catch (error) {
      return this.handleError(error, Date.now() - startTime);
    }
  }

  private validateInput(request: ParseProjectRequest): void {
    if (!request.description || request.description.length < 50) {
      throw new Error('Project description must be at least 50 characters');
    }
    if (request.description.length > 2000) {
      throw new Error('Project description must not exceed 2000 characters');
    }
    if (request.teamSize < 1 || request.teamSize > 20) {
      throw new Error('Team size must be between 1 and 20');
    }
    if (request.estimatedWeeks && (request.estimatedWeeks < 2 || request.estimatedWeeks > 52)) {
      throw new Error('Estimated weeks must be between 2 and 52');
    }
  }

  private buildPrompt(request: ParseProjectRequest): string {
    const teamSizeGuidance = this.getTeamSizeGuidance(request.teamSize);
    const projectTypeGuidance = this.getProjectTypeGuidance(request.projectType);

    return `You are a professional project management expert, skilled at converting vague project descriptions into executable project plans. You need to:

1. Analyze project requirements and identify main modules
2. Generate specific, executable tasks for each module
3. Estimate hours for each task (8-40 hour range)
4. Identify dependencies between tasks
5. Suggest reasonable execution order and time arrangement

<project_context>
Project Type: ${request.projectType}
Team Size: ${request.teamSize} people
Expected Duration: ${request.estimatedWeeks ? `${request.estimatedWeeks} weeks` : 'Need your suggestion'}
</project_context>

<project_description>
${request.description}
</project_description>

<requirements>
1. Project Type Guidelines:
${projectTypeGuidance}

2. Team Size Considerations:
${teamSizeGuidance}

3. Task Requirements:
   - Each task should be 8-40 hours
   - Description should be specific and executable
   - Mark clear dependency relationships
   - Tasks should be realistic and achievable
   - Consider testing and documentation needs

4. Module Organization:
   - Logical grouping of related tasks
   - Clear module boundaries
   - Reasonable execution order
   - Consider dependencies between modules
</requirements>

Please output strictly in the following JSON format, without any other explanatory text:

{
  "suggestedWeeks": number,
  "modules": [
    {
      "name": "Module Name",
      "description": "Module description",
      "order": 1,
      "tasks": [
        {
          "title": "Task Title",
          "description": "Specific task description",
          "estimatedHours": number,
          "weekNumber": number,
          "dependencies": ["Previous Task Title"]
        }
      ]
    }
  ],
  "summary": {
    "totalModules": number,
    "totalTasks": number,
    "totalHours": number,
    "criticalPath": ["Task 1", "Task 2", "Task 3"]
  }
}`;
  }

  private getTeamSizeGuidance(teamSize: number): string {
    if (teamSize <= 3) {
      return `   - Small team (${teamSize} people): Create larger task granularity to reduce coordination overhead
   - Focus on sequential execution with minimal dependencies
   - Each person should handle complete feature modules
   - Minimize handoffs between team members`;
    } else if (teamSize <= 8) {
      return `   - Medium team (${teamSize} people): Moderate task splitting to support parallel development
   - Balance between granularity and coordination
   - Allow for some parallel work streams
   - Consider specialized roles (frontend, backend, testing)`;
    } else {
      return `   - Large team (${teamSize} people): Fine-grained tasks for easy assignment and management
   - Enable maximum parallelization
   - Clear interfaces between team members
   - Consider component-based architecture`;
    }
  }

  private getProjectTypeGuidance(projectType: string): string {
    if (projectType === 'innovation') {
      return `   - Innovation project: Include research, prototype, and iteration phases
   - Allow for experimentation and learning
   - Plan for multiple iterations and refinements
   - Include user feedback and validation cycles
   - Consider technology research and proof-of-concept tasks`;
    } else {
      return `   - Maintenance project: Focus on stability, testing, and documentation
   - Emphasize backward compatibility
   - Include thorough testing phases
   - Plan for gradual rollout and migration
   - Consider impact analysis and risk mitigation`;
    }
  }

  private async callClaudeWithRetry(prompt: string): Promise<{ content: string; usage: { inputTokens: number; outputTokens: number } }> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await this.client.messages.create({
          model: config.claudeModel,
          max_tokens: 4000,
          temperature: 0.3, // Lower temperature for more consistent structured output
          messages: [
            { role: 'user', content: prompt }
          ],
        });

        const content = response.content[0];
        if (content?.type !== 'text') {
          throw new Error('Unexpected response format from Claude API');
        }

        return {
          content: content.text,
          usage: {
            inputTokens: response.usage.input_tokens,
            outputTokens: response.usage.output_tokens,
          },
        };
      } catch (error) {
        lastError = error as Error;

        if (attempt < this.maxRetries) {
          const backoffMs = Math.pow(2, attempt) * 1000; // Exponential backoff
          logger.warn(`Claude API call failed, retrying in ${backoffMs}ms`, {
            attempt,
            error: lastError.message
          });
          await new Promise(resolve => setTimeout(resolve, backoffMs));
        }
      }
    }

    throw lastError;
  }

  private extractAndValidateJSON(response: string): ParsedProject {
    try {
      // Remove markdown code blocks if present
      let jsonStr = response.trim();
      if (jsonStr.startsWith('```json')) {
        jsonStr = jsonStr.slice(7);
      }
      if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.slice(3);
      }
      if (jsonStr.endsWith('```')) {
        jsonStr = jsonStr.slice(0, -3);
      }

      const parsed = JSON.parse(jsonStr.trim());

      // Validate required structure
      if (!parsed.suggestedWeeks || !parsed.modules || !parsed.summary) {
        throw new Error('Missing required fields in parsed JSON');
      }

      // Validate modules structure
      if (!Array.isArray(parsed.modules) || parsed.modules.length === 0) {
        throw new Error('Modules must be a non-empty array');
      }

      for (const module of parsed.modules) {
        if (!module.name || !module.description || !Array.isArray(module.tasks)) {
          throw new Error('Invalid module structure');
        }

        for (const task of module.tasks) {
          if (!task.title || !task.description || !task.estimatedHours || !task.weekNumber) {
            throw new Error('Invalid task structure');
          }
          if (task.estimatedHours < 8 || task.estimatedHours > 40) {
            // Auto-correct hours within valid range
            task.estimatedHours = Math.min(40, Math.max(8, task.estimatedHours));
          }
        }
      }

      return parsed as ParsedProject;
    } catch (error) {
      logger.error('Failed to extract JSON from Claude response', {
        error: (error as Error).message,
        responseLength: response.length,
        responseSample: response.substring(0, 200)
      });
      throw new Error('Failed to parse Claude response as valid JSON');
    }
  }

  private postProcessProject(project: ParsedProject, request: ParseProjectRequest): ParsedProject {
    // Remove circular dependencies
    this.removeCircularDependencies(project);

    // Calculate critical path
    project.summary.criticalPath = this.calculateCriticalPath(project);

    // Ensure summary values are correct
    project.summary.totalModules = project.modules.length;
    project.summary.totalTasks = project.modules.reduce((sum, module) => sum + module.tasks.length, 0);
    project.summary.totalHours = project.modules.reduce(
      (sum, module) => sum + module.tasks.reduce((taskSum, task) => taskSum + task.estimatedHours, 0),
      0
    );

    // Set module orders if missing
    project.modules.forEach((module, index) => {
      if (!module.order) {
        module.order = index + 1;
      }
    });

    return project;
  }

  private removeCircularDependencies(project: ParsedProject): void {
    const allTasks = project.modules.flatMap(module => module.tasks);
    const taskNames = new Set(allTasks.map(task => task.title));

    for (const module of project.modules) {
      for (const task of module.tasks) {
        // Remove dependencies that don't exist
        task.dependencies = task.dependencies.filter(dep => taskNames.has(dep));

        // Remove self-dependencies
        task.dependencies = task.dependencies.filter(dep => dep !== task.title);
      }
    }

    // TODO: Implement more sophisticated circular dependency detection
    // For now, we'll just remove obvious circular references
  }

  private calculateCriticalPath(project: ParsedProject): string[] {
    // Simplified critical path calculation
    // Find the longest chain of dependencies
    const allTasks = project.modules.flatMap(module => module.tasks);
    const taskMap = new Map(allTasks.map(task => [task.title, task]));

    let longestPath: string[] = [];

    for (const task of allTasks) {
      const path = this.findLongestPathFromTask(task, taskMap, new Set());
      if (path.length > longestPath.length) {
        longestPath = path;
      }
    }

    return longestPath;
  }

  private findLongestPathFromTask(
    task: ParsedTask,
    taskMap: Map<string, ParsedTask>,
    visited: Set<string>
  ): string[] {
    if (visited.has(task.title)) {
      return []; // Avoid infinite loops
    }

    visited.add(task.title);

    let longestPath = [task.title];

    for (const depName of task.dependencies) {
      const depTask = taskMap.get(depName);
      if (depTask) {
        const depPath = this.findLongestPathFromTask(depTask, taskMap, new Set(visited));
        if (depPath.length + 1 > longestPath.length) {
          longestPath = [...depPath, task.title];
        }
      }
    }

    return longestPath;
  }

  private generateCacheKey(request: ParseProjectRequest): string {
    const content = `${request.projectType}:${request.teamSize}:${request.estimatedWeeks || 'null'}:${request.description}`;
    return this.cachePrefix + crypto.createHash('sha256').update(content).digest('hex');
  }

  private async checkCache(request: ParseProjectRequest): Promise<{ data: ParsedProject; similarity: number } | null> {
    try {
      const exactKey = this.generateCacheKey(request);
      const cached = await redisService.get(exactKey);

      if (cached) {
        return {
          data: JSON.parse(cached),
          similarity: 1.0
        };
      }

      // TODO: Implement similarity matching for cache hits
      // For now, we only do exact matches

      return null;
    } catch (error) {
      logger.warn('Cache check failed', { error: (error as Error).message });
      return null;
    }
  }

  private async cacheResult(request: ParseProjectRequest, result: ParsedProject): Promise<void> {
    try {
      const key = this.generateCacheKey(request);
      await redisService.set(key, JSON.stringify(result), this.cacheTTL);

      logger.debug('Cached project parsing result', {
        key: key.substring(0, 20) + '...',
        ttl: this.cacheTTL
      });
    } catch (error) {
      logger.warn('Failed to cache result', { error: (error as Error).message });
    }
  }

  private handleError(error: unknown, processingTime: number): ParseProjectResponse {
    let errorCode = 'UNKNOWN_ERROR';
    let errorMessage = 'An unknown error occurred';
    let suggestion = 'Please try again later';

    if (error instanceof Error) {
      errorMessage = error.message;

      if (errorMessage.includes('rate_limit') || errorMessage.includes('429')) {
        errorCode = 'RATE_LIMIT_EXCEEDED';
        errorMessage = 'Claude API rate limit exceeded';
        suggestion = 'Please wait a moment and try again';
      } else if (errorMessage.includes('authentication') || errorMessage.includes('401')) {
        errorCode = 'AUTHENTICATION_ERROR';
        errorMessage = 'Claude API authentication failed';
        suggestion = 'Please check API configuration';
      } else if (errorMessage.includes('timeout') || processingTime > this.timeoutMs) {
        errorCode = 'TIMEOUT_ERROR';
        errorMessage = 'Request timed out';
        suggestion = 'Please try with a shorter description or retry';
      } else if (errorMessage.includes('JSON') || errorMessage.includes('parse')) {
        errorCode = 'PARSE_ERROR';
        errorMessage = 'Failed to parse AI response';
        suggestion = 'The AI response was malformed, please try again';
      } else if (errorMessage.includes('characters') || errorMessage.includes('size')) {
        errorCode = 'VALIDATION_ERROR';
        errorMessage = errorMessage;
        suggestion = 'Please adjust your input and try again';
      } else {
        errorCode = 'CLAUDE_API_ERROR';
        errorMessage = 'AI service temporarily unavailable';
        suggestion = 'Please try again later or use a template';
      }
    }

    logger.error('Project parsing failed', {
      errorCode,
      errorMessage,
      processingTime,
      error
    });

    return {
      success: false,
      error: {
        code: errorCode,
        message: errorMessage,
        suggestion
      },
      fallback: {
        template: 'basic_project_template'
      }
    };
  }
}

export const claudeProjectParser = new ClaudeProjectParserService();