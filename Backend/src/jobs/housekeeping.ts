import { prisma } from '../lib/prisma.ts';

const OUTBOX_RETENTION_DAYS = 30;

export interface HousekeepingSummary {
  idempotencyKeysDeleted: number;
  outboxMessagesDeleted: number;
}

function daysAgo(date: Date, days: number): Date {
  return new Date(date.getTime() - days * 24 * 60 * 60 * 1000);
}

/**
 * Deletes records that have outlived their usefulness:
 *
 * - expired idempotency keys (replay protection only matters until expiry)
 * - delivered outbox messages older than the retention window
 *
 * Pending/processing outbox messages are never deleted here, so a backlog is
 * always visible rather than silently dropped.
 */
export async function runHousekeeping(now = new Date()): Promise<HousekeepingSummary> {
  const outboxCutoff = daysAgo(now, OUTBOX_RETENTION_DAYS);

  const [idempotency, outbox] = await Promise.all([
    prisma.idempotencyKey.deleteMany({ where: { expiresAt: { lt: now } } }),
    prisma.outboxMessage.deleteMany({
      where: { status: 'SENT', processedAt: { lt: outboxCutoff } },
    }),
  ]);

  return {
    idempotencyKeysDeleted: idempotency.count,
    outboxMessagesDeleted: outbox.count,
  };
}
