import { QUEUES, startWorker } from './lib/queue.ts';
import { logger } from './lib/logger.ts';
import { prisma } from './lib/prisma.ts';
import { closeRedis } from './lib/redis.ts';

async function main(): Promise<void> {
  logger.info('Starting PowerPlant360 background worker');

  await startWorker(QUEUES.notifications, async (job) => {
    logger.info({ jobId: job.id, name: job.name }, 'Processing notification job');
  });

  await startWorker(QUEUES.reports, async (job) => {
    logger.info({ jobId: job.id, name: job.name }, 'Processing report job');
  });

  await startWorker(QUEUES.maintenance, async (job) => {
    logger.info({ jobId: job.id, name: job.name }, 'Processing maintenance job');
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down worker');
    await prisma.$disconnect().catch(() => undefined);
    await closeRedis().catch(() => undefined);
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((error) => {
  logger.fatal({ err: error }, 'Worker failed to start');
  process.exit(1);
});
