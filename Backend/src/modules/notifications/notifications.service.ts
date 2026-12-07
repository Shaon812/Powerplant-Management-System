import { NotFoundError } from '../../lib/errors.ts';
import { buildPaginationMeta, getPagination } from '../../lib/pagination.ts';
import type { AuthUser } from '../../types/auth.ts';
import * as repository from './notifications.repository.ts';
import type { ListNotificationsQuery } from './notifications.validation.ts';

export { createNotification } from './notifications.repository.ts';

export async function listNotifications(actor: AuthUser, query: ListNotificationsQuery) {
  const { skip, take, page, limit } = getPagination(query);
  const filters = {
    ...(query.unreadOnly === 'true' ? { unreadOnly: true } : {}),
    ...(query.type ? { type: query.type } : {}),
  };

  const [items, total] = await Promise.all([
    repository.listNotifications(actor.id, filters, skip, take),
    repository.countNotifications(actor.id, filters),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function unreadCount(actor: AuthUser) {
  return { unread: await repository.countUnread(actor.id) };
}

export async function markRead(actor: AuthUser, id: string) {
  const notification = await repository.findNotification(actor.id, id);
  if (!notification) throw new NotFoundError('Notification');
  if (notification.readAt) return notification;
  return repository.markRead(id);
}

export async function markAllRead(actor: AuthUser) {
  const result = await repository.markAllRead(actor.id);
  return { updated: result.count };
}
