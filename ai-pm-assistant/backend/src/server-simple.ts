import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import { healthRouter } from './routes/health.js';
import { testRouter } from './routes/test.js';
import { projectParserRouter } from './routes/projectParser.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(compression());
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? ['http://localhost:3000']
    : true,
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Basic routes that work without Prisma
app.use('/health', healthRouter);
app.use('/api/test', testRouter);

// Claude AI project parsing routes (no Prisma dependency)
app.use('/api/projects', projectParserRouter);

// Simple status endpoint
app.get('/api/status', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'running',
      version: '1.0.0',
      timestamp: new Date().toISOString()
    },
    message: 'API is working'
  });
});

// Temporary projects endpoint for testing
app.get('/api/projects', (req, res) => {
  res.json({
    success: true,
    data: {
      projects: [
        {
          id: '1',
          name: 'Sample Project',
          description: 'A sample project for testing',
          type: 'innovation',
          status: 'planning',
          createdAt: new Date().toISOString()
        }
      ],
      pagination: {
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1
      }
    },
    message: 'Projects retrieved successfully'
  });
});

app.use(errorHandler);

const startServer = async (): Promise<void> => {
  try {
    app.listen(config.port, '0.0.0.0', () => {
      logger.info(`Server running on port ${config.port}`);
      logger.info(`Environment: ${config.nodeEnv}`);
      logger.info('Simple server mode - Prisma disabled');
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

process.on('unhandledRejection', (reason: unknown, promise: Promise<unknown>) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception thrown:', error);
  process.exit(1);
});

startServer();