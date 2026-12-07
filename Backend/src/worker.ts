import { QUEUES, getQueue, startWorker, closeQueues, closeWorkers } from './lib/queue.ts';
import { drainOutbox } from './jobs/outbox.ts';
import { runComplianceScan } from './jobs/compliance.ts';
import { runHousekeeping } from './jobs/housekeeping.ts';
import { logger } from './lib/logger.ts';
import { prisma } from './lib/prisma.ts';
import { closeRedis } from './lib/redis.ts';

const OUTBOX_INTERVAL_MS = 60_000;
const COMPLIANCE_INTERVAL_MS = 6 * 60 * 60 * 1000;
const HOUSEKEEPING_INTERVAL_MS = 24 * 60 * 60 * 1000;

async function scheduleRecurringJobs(): Promise<void> {
  const outboxQueue = await getQueue(QUEUES.outbox);
  if (outboxQueue) {
    await outboxQueue.upsertJobScheduler(
      'outbox-drain',
      { every: OUTBOX_INTERVAL_MS },
      { name: 'outbox.drain', data: {} },
    );
  }

  const maintenanceQueue = await getQueue(QUEUES.maintenance);
  if (maintenanceQueue) {
    await maintenanceQueue.upsertJobScheduler(
      'compliance-scan',
      { every: COMPLIANCE_INTERVAL_MS },
      { name: 'compliance.scan', data: {} },
    );
    await maintenanceQueue.upsertJobScheduler(
      'housekeeping',
      { every: HOUSEKEEPING_INTERVAL_MS },
      { name: 'housekeeping.run', data: {} },
    );
  }
}

async function main(): Promise<void> {
  logger.info('Starting PowerPlant360 background worker');

  await startWorker(QUEUES.outbox, async (job) => {
    const result = await drainOutbox();
    if (result.processed > 0 || result.failed > 0) {
      logger.info({ jobId: job.id, ...result }, 'Outbox drained');
    }
    return result;
  });

  await startWorker(QUEUES.maintenance, async (job) => {
    if (job.name === 'compliance.scan') {
      const summary = await runComplianceScan();
      logger.info({ jobId: job.id, ...summary }, 'Compliance scan finished');
      return summary;
    }
    if (job.name === 'housekeeping.run') {
      const summary = await runHousekeeping();
      logger.info({ jobId: job.id, ...summary }, 'Housekeeping finished');
      return summary;
    }
    logger.warn({ jobId: job.id, name: job.name }, 'Unknown maintenance job');
    return null;
  });

  await startWorker(QUEUES.notifications, async (job) => {
    logger.info({ jobId: job.id, name: job.name }, 'Processing notification job');
  });

  await scheduleRecurringJobs();

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down worker');
    await closeWorkers().catch(() => undefined);
    await closeQueues().catch(() => undefined);
    await prisma.$disconnect().catch(() => undefined);
    await closeRedis().catch(() => undefined);
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch(async (error) => {
  logger.error({ err: error }, 'Background worker failed to start');
  await prisma.$disconnect().catch(() => undefined);
  await closeRedis().catch(() => undefined);
  process.exit(1);
});
