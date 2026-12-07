import type { RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { env } from '../config/env.ts';
import { ensureRedis } from '../lib/redis.ts';

async function createStore(prefix: string) {
  if (!env.REDIS_URL) return undefined;

  try {
    const redis = await ensureRedis();
    if (!redis) return undefined;

    return new RedisStore({
      prefix,
      sendCommand: (...args: string[]) => redis.call(args[0]!, args.slice(1)) as never,
    });
  } catch {
    return undefined;
  }
}

export async function createRateLimiters(): Promise<{
  global: RequestHandler;
  auth: RequestHandler;
}> {
  const globalStore = await createStore('pp360:rl:global:');
  const authStore = await createStore('pp360:rl:auth:');

  const global = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test' || !env.RATE_LIMIT_ENABLED,
    ...(globalStore ? { store: globalStore, passOnStoreError: true } : {}),
  });

  const auth = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test' || !env.RATE_LIMIT_ENABLED,
    ...(authStore ? { store: authStore, passOnStoreError: true } : {}),
  });

  return { global, auth };
}
