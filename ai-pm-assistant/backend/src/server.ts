import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import { healthRouter } from './routes/health.js';
import { testRouter } from './routes/test.js';
import { projectsRouter } from './routes/projects.js';
import { modulesRouter } from './routes/modules.js';
import { tasksRouter } from './routes/tasks.js';
import { cyclesRouter } from './routes/cycles.js';
import { prismaService } from './services/prisma.js';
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

app.use('/health', healthRouter);
app.use('/api/test', testRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/modules', modulesRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/cycles', cyclesRouter);

app.use(errorHandler);

const startServer = async (): Promise<void> => {
  try {
    // Connect to Prisma
    await prismaService.connect();

    app.listen(config.port, '0.0.0.0', () => {
      logger.info(`Server running on port ${config.port}`);
      logger.info(`Environment: ${config.nodeEnv}`);
      logger.info('Database connected via Prisma');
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

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await prismaService.disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  await prismaService.disconnect();
  process.exit(0);
});

startServer();