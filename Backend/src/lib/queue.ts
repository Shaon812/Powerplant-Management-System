import { Queue, Worker, type JobsOptions, type Processor } from 'bullmq';
import { QUEUES } from '../config/constants.ts';
import { logger } from './logger.ts';
import { ensureRedis } from './redis.ts';

const queues = new Map<string, Queue>();
const workers: Worker[] = [];

export async function getQueue(name: string): Promise<Queue | null> {
  const connection = await ensureRedis();
  if (!connection) return null;

  let queue = queues.get(name);
  if (!queue) {
    queue = new Queue(name, { connection });
    queues.set(name, queue);
  }

  return queue;
}

export async function enqueue(
  queueName: string,
  jobName: string,
  data: Record<string, unknown>,
  options?: JobsOptions,
): Promise<void> {
  const queue = await getQueue(queueName);
  if (!queue) {
    logger.warn({ queueName, jobName }, 'Queue unavailable; job dropped');
    return;
  }

  await queue.add(jobName, data, {
    removeOnComplete: 500,
    removeOnFail: 1_000,
    attempts: 3,
    backoff: { type: 'exponential', delay: 2_000 },
    ...options,
  });
}

export async function startWorker(queueName: string, processor: Processor): Promise<Worker | null> {
  const connection = await ensureRedis();
  if (!connection) {
    logger.warn({ queueName }, 'Redis unavailable; worker not started');
    return null;
  }

  const worker = new Worker(queueName, processor, { connection });
  worker.on('failed', (job, error) => {
    logger.error({ err: error, queueName, jobId: job?.id }, 'Background job failed');
  });
  workers.push(worker);
  return worker;
}

export async function closeQueues(): Promise<void> {
  await Promise.all([...queues.values()].map((queue) => queue.close()));
  queues.clear();
}

export async function closeWorkers(): Promise<void> {
  await Promise.all(workers.map((worker) => worker.close()));
  workers.length = 0;
}

export { QUEUES };
