import { Pool } from 'pg';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

class DatabaseService {
  private pool: Pool;

  constructor() {
    this.pool = new Pool({
      connectionString: config.databaseUrl,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    this.pool.on('error', (err) => {
      logger.error('Unexpected error on idle client', err);
    });
  }

  async testConnection(): Promise<boolean> {
    try {
      const client = await this.pool.connect();
      const result = await client.query('SELECT NOW()');
      client.release();

      logger.info('Database connection test successful', {
        timestamp: result.rows[0]?.now,
      });

      return true;
    } catch (error) {
      logger.error('Database connection test failed:', error);
      return false;
    }
  }

  async query<T = unknown>(text: string, params?: unknown[]): Promise<T[]> {
    try {
      const start = Date.now();
      const result = await this.pool.query(text, params);
      const duration = Date.now() - start;

      logger.debug('Executed query', {
        query: text,
        duration: `${duration}ms`,
        rows: result.rowCount,
      });

      return result.rows as T[];
    } catch (error) {
      logger.error('Database query error:', {
        error,
        query: text,
        params,
      });
      throw error;
    }
  }

  async getClient() {
    return this.pool.connect();
  }

  async close(): Promise<void> {
    await this.pool.end();
    logger.info('Database connection pool closed');
  }
}

export const databaseService = new DatabaseService();