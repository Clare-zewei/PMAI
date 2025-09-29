import { Router, Request, Response } from 'express';
import { claudeService } from '../services/claude.js';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

const router = Router();

interface TestClaudeResponse {
  status: 'success' | 'error';
  message: string;
  model: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
  };
  responseTime: number;
  environmentCheck?: {
    apiKeySet: boolean;
    modelVersion: string;
  };
  errorDetails?: {
    type: string;
    code?: string;
    retryable?: boolean;
  };
}

router.get('/claude', async (req: Request, res: Response): Promise<void> => {
  const startTime = Date.now();

  try {
    logger.info('Claude API test initiated', {
      model: config.claudeModel,
      apiKeySet: !!config.anthropicApiKey,
      apiKeyLength: config.anthropicApiKey ? config.anthropicApiKey.length : 0
    });

    // Environment variable check
    if (!config.anthropicApiKey) {
      const response: TestClaudeResponse = {
        status: 'error',
        message: 'ANTHROPIC_API_KEY is not set in environment variables',
        model: config.claudeModel,
        responseTime: Date.now() - startTime,
        environmentCheck: {
          apiKeySet: false,
          modelVersion: config.claudeModel
        }
      };

      logger.error('Claude API test failed: No API key');
      res.status(500).json(response);
      return;
    }

    // Test Claude API connection
    const testPrompt = "Hello Claude, please respond with 'Connection successful' if you receive this.";

    logger.info('Sending test prompt to Claude', {
      prompt: testPrompt,
      model: config.claudeModel
    });

    const result = await claudeService.sendMessage([
      { role: 'user', content: testPrompt }
    ]);

    const responseTime = Date.now() - startTime;

    const response: TestClaudeResponse = {
      status: 'success',
      message: result.content,
      model: config.claudeModel,
      usage: {
        prompt_tokens: result.usage.inputTokens,
        completion_tokens: result.usage.outputTokens
      },
      responseTime,
      environmentCheck: {
        apiKeySet: true,
        modelVersion: config.claudeModel
      }
    };

    logger.info('Claude API test successful', {
      responseTime,
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      model: config.claudeModel
    });

    res.json(response);
  } catch (error) {
    const responseTime = Date.now() - startTime;

    let errorMessage = 'Unknown error occurred';
    let errorType = 'unknown';
    let errorCode: string | undefined;
    let retryable = false;

    if (error instanceof Error) {
      errorMessage = error.message;

      // Categorize error types
      if (errorMessage.includes('rate_limit')) {
        errorType = 'rate_limit';
        errorCode = 'RATE_LIMIT_EXCEEDED';
        retryable = true;
      } else if (errorMessage.includes('authentication')) {
        errorType = 'authentication';
        errorCode = 'INVALID_API_KEY';
        retryable = false;
      } else if (errorMessage.includes('timeout')) {
        errorType = 'timeout';
        errorCode = 'REQUEST_TIMEOUT';
        retryable = true;
      } else if (errorMessage.includes('model') || errorMessage.includes('not_found')) {
        errorType = 'model_not_found';
        errorCode = 'MODEL_NOT_FOUND';
        retryable = false;
      } else if (errorMessage.includes('network')) {
        errorType = 'network';
        errorCode = 'NETWORK_ERROR';
        retryable = true;
      }
    }

    const response: TestClaudeResponse = {
      status: 'error',
      message: errorMessage,
      model: config.claudeModel,
      responseTime,
      environmentCheck: {
        apiKeySet: !!config.anthropicApiKey,
        modelVersion: config.claudeModel
      },
      errorDetails: {
        type: errorType,
        code: errorCode,
        retryable
      }
    };

    logger.error('Claude API test failed', {
      error: errorMessage,
      errorType,
      errorCode,
      responseTime,
      model: config.claudeModel
    });

    const statusCode = errorType === 'authentication' ? 401 :
                       errorType === 'rate_limit' ? 429 :
                       errorType === 'timeout' ? 504 :
                       500;

    res.status(statusCode).json(response);
  }
});

// Additional test endpoint to simulate different error scenarios
router.post('/claude/simulate-error', async (req: Request, res: Response): Promise<void> => {
  const { scenario } = req.body as { scenario?: string };
  const startTime = Date.now();

  logger.info('Simulating Claude API error scenario', { scenario });

  let response: TestClaudeResponse;

  switch (scenario) {
    case 'invalid_key':
      response = {
        status: 'error',
        message: 'Claude API authentication failed. Please check your API key.',
        model: config.claudeModel,
        responseTime: Date.now() - startTime,
        errorDetails: {
          type: 'authentication',
          code: 'INVALID_API_KEY',
          retryable: false
        }
      };
      res.status(401).json(response);
      break;

    case 'rate_limit':
      response = {
        status: 'error',
        message: 'Claude API rate limit exceeded. Please try again later.',
        model: config.claudeModel,
        responseTime: Date.now() - startTime,
        errorDetails: {
          type: 'rate_limit',
          code: 'RATE_LIMIT_EXCEEDED',
          retryable: true
        }
      };
      res.status(429).json(response);
      break;

    case 'timeout':
      response = {
        status: 'error',
        message: 'Claude API request timed out. Please try again.',
        model: config.claudeModel,
        responseTime: 30000,
        errorDetails: {
          type: 'timeout',
          code: 'REQUEST_TIMEOUT',
          retryable: true
        }
      };
      res.status(504).json(response);
      break;

    case 'model_not_found':
      response = {
        status: 'error',
        message: `Model ${config.claudeModel} not found`,
        model: config.claudeModel,
        responseTime: Date.now() - startTime,
        errorDetails: {
          type: 'model_not_found',
          code: 'MODEL_NOT_FOUND',
          retryable: false
        }
      };
      res.status(404).json(response);
      break;

    default:
      response = {
        status: 'error',
        message: 'Unknown scenario. Use: invalid_key, rate_limit, timeout, or model_not_found',
        model: config.claudeModel,
        responseTime: Date.now() - startTime
      };
      res.status(400).json(response);
  }
});

// Endpoint to check current configuration
router.get('/claude/config', (req: Request, res: Response): void => {
  const response = {
    apiKeySet: !!config.anthropicApiKey,
    apiKeyLength: config.anthropicApiKey ? config.anthropicApiKey.length : 0,
    model: config.claudeModel,
    nodeEnv: config.nodeEnv,
    apiKeyPrefix: config.anthropicApiKey ? config.anthropicApiKey.substring(0, 10) + '...' : 'NOT_SET'
  };

  logger.info('Claude configuration check', response);
  res.json(response);
});

export { router as testRouter };