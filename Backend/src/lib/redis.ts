import { Redis } from 'ioredis';
import { env } from '../config/env.ts';
import { logger } from './logger.ts';

let client: Redis | null = null;

export function getRedis(): Redis | null {
  if (!env.REDIS_URL) return null;

  if (!client) {
    client = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
      enableReadyCheck: true,
      retryStrategy: (times) => Math.min(times * 200, 2_000),
    });

    client.on('error', (error) => {
      logger.warn({ err: error }, 'Redis connection error');
    });
  }

  return client;
}

export async function ensureRedis(): Promise<Redis | null> {
  const redis = getRedis();
  if (!redis) return null;

  if (redis.status === 'wait') {
    await redis.connect();
  }

  return redis;
}

export async function pingRedis(): Promise<boolean> {
  const redis = await ensureRedis();
  if (!redis) return false;
  const result = await redis.ping();
  return result === 'PONG';
}

export async function closeRedis(): Promise<void> {
  if (client) {
    await client.quit();
    client = null;
  }
}
