import { enqueueOutbox, OUTBOX_TYPES } from '../../jobs/outbox.ts';
import { prisma } from '../../lib/prisma.ts';

export interface NotifyInput {
  userId: string;
  type: string;
  title: string;
  body: string;
  entityType?: string | null;
  entityId?: string | null;
  channel?: 'IN_APP' | 'EMAIL' | 'SMS' | 'PUSH';
}

export async function createNotification(input: NotifyInput) {
  const channel = input.channel ?? 'IN_APP';

  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      channel,
    },
  });

  // In-app notifications are delivered by the row itself. External channels go
  // through the transactional outbox so the worker can retry delivery.
  if (channel !== 'IN_APP') {
    await enqueueOutbox(OUTBOX_TYPES.notificationDispatch, { notificationId: notification.id });
  }

  return notification;
}

export function listNotifications(
  userId: string,
  where: { unreadOnly?: boolean; type?: string },
  skip: number,
  take: number,
) {
  return prisma.notification.findMany({
    where: {
      userId,
      ...(where.unreadOnly ? { readAt: null } : {}),
      ...(where.type ? { type: where.type } : {}),
    },
    orderBy: { createdAt: 'desc' },
    skip,
    take,
  });
}

export function countNotifications(
  userId: string,
  where: { unreadOnly?: boolean; type?: string },
) {
  return prisma.notification.count({
    where: {
      userId,
      ...(where.unreadOnly ? { readAt: null } : {}),
      ...(where.type ? { type: where.type } : {}),
    },
  });
}

export function countUnread(userId: string) {
  return prisma.notification.count({ where: { userId, readAt: null } });
}

export function findNotification(userId: string, id: string) {
  return prisma.notification.findFirst({ where: { id, userId } });
}

export function markRead(id: string) {
  return prisma.notification.update({ where: { id }, data: { readAt: new Date() } });
}

export function markAllRead(userId: string) {
  return prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}
