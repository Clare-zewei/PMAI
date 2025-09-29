import dotenv from 'dotenv';

dotenv.config();

interface Config {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  redisUrl: string;
  anthropicApiKey: string;
  claudeModel: string;
  jwtSecret: string;
}

const config: Config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '8000', 10),
  databaseUrl: process.env.DATABASE_URL || 'postgresql://aipm_user:aipm_password@localhost:5432/aipm_db',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  claudeModel: process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-20241022',
  jwtSecret: process.env.JWT_SECRET || 'dev_secret_key',
};

if (!config.anthropicApiKey && config.nodeEnv === 'production') {
  throw new Error('ANTHROPIC_API_KEY is required in production');
}

export { config };