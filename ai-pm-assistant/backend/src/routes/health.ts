import { Router, Request, Response } from 'express';
import { databaseService } from '../services/database.js';
import { redisService } from '../services/redis.js';
import { claudeService } from '../services/claude.js';
import { logger } from '../utils/logger.js';

const router = Router();

interface HealthResponse {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  uptime: number;
  services: {
    database: 'connected' | 'disconnected';
    redis: 'connected' | 'disconnected';
    claude: 'connected' | 'disconnected';
  };
}

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    logger.info('Health check requested');

    const [dbHealthy, redisHealthy, claudeHealthy] = await Promise.allSettled([
      databaseService.testConnection(),
      redisService.testConnection(),
      claudeService.testConnection(),
    ]);

    const services = {
      database: dbHealthy.status === 'fulfilled' && dbHealthy.value ? 'connected' : 'disconnected',
      redis: redisHealthy.status === 'fulfilled' && redisHealthy.value ? 'connected' : 'disconnected',
      claude: claudeHealthy.status === 'fulfilled' && claudeHealthy.value ? 'connected' : 'disconnected',
    };

    const allServicesHealthy = Object.values(services).every(status => status === 'connected');

    const healthResponse: HealthResponse = {
      status: allServicesHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services,
    };

    const statusCode = allServicesHealthy ? 200 : 503;

    logger.info('Health check completed', {
      status: healthResponse.status,
      services: healthResponse.services,
    });

    res.status(statusCode).json(healthResponse);
  } catch (error) {
    logger.error('Health check failed:', error);

    const errorResponse: HealthResponse = {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: {
        database: 'disconnected',
        redis: 'disconnected',
        claude: 'disconnected',
      },
    };

    res.status(503).json(errorResponse);
  }
});

router.get('/liveness', (req: Request, res: Response): void => {
  res.status(200).json({
    status: 'alive',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

router.get('/readiness', async (req: Request, res: Response): Promise<void> => {
  try {
    const dbHealthy = await databaseService.testConnection();

    if (dbHealthy) {
      res.status(200).json({
        status: 'ready',
        timestamp: new Date().toISOString(),
      });
    } else {
      res.status(503).json({
        status: 'not ready',
        timestamp: new Date().toISOString(),
        reason: 'Database not available',
      });
    }
  } catch (error) {
    logger.error('Readiness check failed:', error);
    res.status(503).json({
      status: 'not ready',
      timestamp: new Date().toISOString(),
      reason: 'Service error',
    });
  }
});

export { router as healthRouter };