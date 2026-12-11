import { timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import { env } from '../../config/env.ts';
import { drainOutbox } from '../../jobs/outbox.ts';
import { runComplianceScan } from '../../jobs/compliance.ts';
import { runHousekeeping } from '../../jobs/housekeeping.ts';
import { logger } from '../../lib/logger.ts';

const JOBS = {
  outbox: drainOutbox,
  compliance: runComplianceScan,
  housekeeping: runHousekeeping,
} as const;

type JobName = keyof typeof JOBS;

function isJobName(value: string): value is JobName {
  return value in JOBS;
}

function secretMatches(provided: string | undefined): boolean {
  if (!env.CRON_SECRET || !provided) return false;
  const expected = Buffer.from(env.CRON_SECRET);
  const actual = Buffer.from(provided);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/**
 * Endpoints used by Vercel Cron (or any external scheduler) to run the jobs
 * that normally live in the long-running BullMQ worker. Protected by
 * CRON_SECRET, which Vercel sends as `Authorization: Bearer <secret>`.
 */
export const jobRoutes = Router();

jobRoutes.all('/:job', async (req, res, next) => {
  if (!env.CRON_SECRET) {
    res.status(404).json({ error: 'Job runner is not configured' });
    return;
  }

  const header = req.get('authorization') ?? '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7).trim() : undefined;
  const provided = bearer ?? req.get('x-cron-secret');

  if (!secretMatches(provided)) {
    res.status(401).json({ error: 'Invalid cron secret' });
    return;
  }

  const job = String(req.params.job);
  if (!isJobName(job)) {
    res.status(404).json({ error: `Unknown job: ${job}` });
    return;
  }

  try {
    const summary = await JOBS[job]();
    logger.info({ job, summary }, 'Scheduled job finished');
    res.json({ data: { job, summary } });
  } catch (error) {
    next(error);
  }
});
