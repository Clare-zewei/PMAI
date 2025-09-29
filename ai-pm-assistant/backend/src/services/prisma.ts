import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

class PrismaService {
  private static instance: PrismaService;
  public client: PrismaClient;

  private constructor() {
    this.client = new PrismaClient({
      log: [
        {
          emit: 'event',
          level: 'query',
        },
        {
          emit: 'event',
          level: 'error',
        },
        {
          emit: 'event',
          level: 'info',
        },
        {
          emit: 'event',
          level: 'warn',
        },
      ],
    });

    // Log queries in development
    if (process.env.NODE_ENV === 'development') {
      this.client.$on('query', (e) => {
        logger.debug('Prisma Query', {
          query: e.query,
          params: e.params,
          duration: `${e.duration}ms`,
        });
      });
    }

    this.client.$on('error', (e) => {
      logger.error('Prisma Error', e);
    });

    this.client.$on('info', (e) => {
      logger.info('Prisma Info', e);
    });

    this.client.$on('warn', (e) => {
      logger.warn('Prisma Warning', e);
    });
  }

  public static getInstance(): PrismaService {
    if (!PrismaService.instance) {
      PrismaService.instance = new PrismaService();
    }
    return PrismaService.instance;
  }

  public async connect(): Promise<void> {
    try {
      await this.client.$connect();
      logger.info('Prisma client connected successfully');
    } catch (error) {
      logger.error('Failed to connect Prisma client:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    try {
      await this.client.$disconnect();
      logger.info('Prisma client disconnected');
    } catch (error) {
      logger.error('Error disconnecting Prisma client:', error);
      throw error;
    }
  }

  public async testConnection(): Promise<boolean> {
    try {
      await this.client.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      logger.error('Prisma connection test failed:', error);
      return false;
    }
  }
}

export const prismaService = PrismaService.getInstance();
export const prisma = prismaService.client;