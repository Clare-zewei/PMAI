import { createClient } from 'redis';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

class RedisService {
  private client;
  private isConnected = false;

  constructor() {
    this.client = createClient({
      url: config.redisUrl,
    });

    this.client.on('error', (err) => {
      logger.error('Redis client error:', err);
      this.isConnected = false;
    });

    this.client.on('connect', () => {
      logger.info('Redis client connected');
      this.isConnected = true;
    });

    this.client.on('disconnect', () => {
      logger.warn('Redis client disconnected');
      this.isConnected = false;
    });
  }

  async connect(): Promise<void> {
    try {
      await this.client.connect();
      this.isConnected = true;
      logger.info('Redis connection established');
    } catch (error) {
      logger.error('Failed to connect to Redis:', error);
      this.isConnected = false;
      throw error;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      if (!this.isConnected) {
        await this.connect();
      }

      const pingResult = await this.client.ping();
      const isHealthy = pingResult === 'PONG';

      logger.info('Redis connection test result:', { isHealthy, pingResult });
      return isHealthy;
    } catch (error) {
      logger.error('Redis connection test failed:', error);
      return false;
    }
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    try {
      if (!this.isConnected) {
        await this.connect();
      }

      if (ttlSeconds) {
        await this.client.setEx(key, ttlSeconds, value);
      } else {
        await this.client.set(key, value);
      }

      logger.debug('Redis SET operation completed', { key, ttl: ttlSeconds });
    } catch (error) {
      logger.error('Redis SET operation failed:', { error, key });
      throw error;
    }
  }

  async get(key: string): Promise<string | null> {
    try {
      if (!this.isConnected) {
        await this.connect();
      }

      const value = await this.client.get(key);
      logger.debug('Redis GET operation completed', { key, hasValue: !!value });
      return value;
    } catch (error) {
      logger.error('Redis GET operation failed:', { error, key });
      throw error;
    }
  }

  async del(key: string): Promise<void> {
    try {
      if (!this.isConnected) {
        await this.connect();
      }

      await this.client.del(key);
      logger.debug('Redis DEL operation completed', { key });
    } catch (error) {
      logger.error('Redis DEL operation failed:', { error, key });
      throw error;
    }
  }

  async close(): Promise<void> {
    if (this.isConnected) {
      await this.client.quit();
      this.isConnected = false;
      logger.info('Redis connection closed');
    }
  }
}

export const redisService = new RedisService();