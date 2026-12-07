import type { Prisma } from '../generated/prisma/client.ts';
import { logger } from '../lib/logger.ts';
import { sendMail } from '../lib/mailer.ts';
import { prisma } from '../lib/prisma.ts';

/** Outbox message types that this worker knows how to handle. */
export const OUTBOX_TYPES = {
  notificationDispatch: 'notification.dispatch',
} as const;

const MAX_ATTEMPTS = 5;
const DEFAULT_BATCH_SIZE = 25;

type OutboxClient = Pick<typeof prisma, 'outboxMessage'> | Prisma.TransactionClient;

export async function enqueueOutbox(
  type: string,
  payload: Prisma.InputJsonValue,
  client: OutboxClient = prisma,
): Promise<void> {
  await client.outboxMessage.create({ data: { type, payload } });
}

async function handleNotificationDispatch(payload: Prisma.JsonValue): Promise<void> {
  const notificationId =
    payload && typeof payload === 'object' && !Array.isArray(payload)
      ? (payload as { notificationId?: unknown }).notificationId
      : undefined;

  if (typeof notificationId !== 'string') {
    throw new Error('Outbox payload is missing notificationId');
  }

  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
    select: { channel: true, userId: true, title: true, body: true },
  });

  if (!notification) {
    // The notification was deleted before delivery; nothing left to do.
    return;
  }

  if (notification.channel === 'IN_APP') {
    // In-app notifications are delivered by the database row itself.
    return;
  }

  if (notification.channel !== 'EMAIL') {
    // SMS/PUSH need additional providers. The message is retried and eventually
    // marked FAILED so the gap is visible instead of silently dropped.
    throw new Error(`No delivery provider configured for channel ${notification.channel}`);
  }

  const recipient = await prisma.user.findUnique({
    where: { id: notification.userId },
    select: { email: true, status: true, deletedAt: true },
  });

  if (!recipient || recipient.deletedAt || recipient.status !== 'ACTIVE') {
    throw new Error('Notification recipient is not an active user');
  }

  await sendMail({
    to: recipient.email,
    subject: notification.title,
    text: notification.body,
  });
}

async function handleMessage(type: string, payload: Prisma.JsonValue): Promise<void> {
  switch (type) {
    case OUTBOX_TYPES.notificationDispatch:
      return handleNotificationDispatch(payload);
    default:
      throw new Error(`Unknown outbox message type: ${type}`);
  }
}

export interface OutboxDrainResult {
  processed: number;
  failed: number;
  remaining: number;
}

/**
 * Claims and processes a batch of pending outbox messages.
 *
 * Messages are claimed with a conditional update so multiple workers cannot
 * process the same row concurrently. Failures are retried with exponential
 * backoff until MAX_ATTEMPTS, then left in FAILED for inspection.
 */
export async function drainOutbox(limit = DEFAULT_BATCH_SIZE): Promise<OutboxDrainResult> {
  const messages = await prisma.outboxMessage.findMany({
    where: { status: 'PENDING', availableAt: { lte: new Date() } },
    orderBy: { createdAt: 'asc' },
    take: limit,
  });

  let processed = 0;
  let failed = 0;

  for (const message of messages) {
    const claimed = await prisma.outboxMessage.updateMany({
      where: { id: message.id, status: 'PENDING' },
      data: { status: 'PROCESSING', attempts: { increment: 1 } },
    });

    if (claimed.count === 0) continue;

    try {
      await handleMessage(message.type, message.payload);
      await prisma.outboxMessage.update({
        where: { id: message.id },
        data: { status: 'SENT', processedAt: new Date(), lastError: null },
      });
      processed += 1;
    } catch (error) {
      const attempts = message.attempts + 1;
      const exhausted = attempts >= MAX_ATTEMPTS;
      const backoffMs = Math.min(attempts * attempts * 60_000, 6 * 60 * 60 * 1000);
      const lastError = error instanceof Error ? error.message : String(error);

      await prisma.outboxMessage.update({
        where: { id: message.id },
        data: {
          status: exhausted ? 'FAILED' : 'PENDING',
          availableAt: exhausted ? message.availableAt : new Date(Date.now() + backoffMs),
          lastError,
        },
      });

      if (exhausted) {
        failed += 1;
        logger.error(
          { outboxMessageId: message.id, type: message.type, lastError },
          'Outbox message exhausted retries',
        );
      }
    }
  }

  const remaining = await prisma.outboxMessage.count({
    where: { status: { in: ['PENDING', 'PROCESSING'] } },
  });

  return { processed, failed, remaining };
}
