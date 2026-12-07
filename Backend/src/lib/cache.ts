import { CACHE_PREFIX } from '../config/constants.ts';
import { logger } from './logger.ts';
import { ensureRedis } from './redis.ts';

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

const memory = new Map<string, MemoryEntry>();

function key(name: string): string {
  return name.startsWith(CACHE_PREFIX) ? name : `${CACHE_PREFIX}${name}`;
}

export async function cacheGet<T>(name: string): Promise<T | null> {
  const cacheKey = key(name);

  try {
    const redis = await ensureRedis();
    if (redis) {
      const raw = await redis.get(cacheKey);
      return raw ? (JSON.parse(raw) as T) : null;
    }
  } catch (error) {
    logger.warn({ err: error, cacheKey }, 'Redis cache read failed; using memory fallback');
  }

  const entry = memory.get(cacheKey);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memory.delete(cacheKey);
    return null;
  }

  return JSON.parse(entry.value) as T;
}

export async function cacheSet(name: string, value: unknown, ttlSeconds: number): Promise<void> {
  const cacheKey = key(name);
  const serialized = JSON.stringify(value);

  try {
    const redis = await ensureRedis();
    if (redis) {
      await redis.set(cacheKey, serialized, 'EX', ttlSeconds);
      return;
    }
  } catch (error) {
    logger.warn({ err: error, cacheKey }, 'Redis cache write failed; using memory fallback');
  }

  memory.set(cacheKey, {
    value: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function cacheDel(name: string): Promise<void> {
  const cacheKey = key(name);
  memory.delete(cacheKey);

  try {
    const redis = await ensureRedis();
    if (redis) await redis.del(cacheKey);
  } catch (error) {
    logger.warn({ err: error, cacheKey }, 'Redis cache delete failed');
  }
}
