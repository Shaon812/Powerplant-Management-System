import { Router } from 'express';
import { prisma } from '../../lib/prisma.ts';
import { pingRedis } from '../../lib/redis.ts';
import { documentStorageStatus } from '../../lib/storage.ts';

export const healthRoutes = Router();

healthRoutes.get('/live', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

healthRoutes.get('/ready', async (_req, res) => {
  const [database, redis] = await Promise.all([
    prisma.$queryRaw`SELECT 1`.then(() => true).catch(() => false),
    pingRedis().catch(() => false),
  ]);

  const ready = database;
  res.status(ready ? 200 : 503).json({
    status: ready ? 'ready' : 'degraded',
    checks: { database, redis },
    documentStorage: documentStorageStatus(),
  });
});
