import type { Request, Response } from 'express';
import { sendData } from '../../lib/response.ts';
import * as service from './notifications.service.ts';
import type { ListNotificationsQuery } from './notifications.validation.ts';

export async function listNotifications(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListNotificationsQuery;
  const result = await service.listNotifications(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function unreadCount(req: Request, res: Response): Promise<void> {
  sendData(res, await service.unreadCount(req.auth!.user));
}

export async function markRead(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.markRead(req.auth!.user, id));
}

export async function markAllRead(req: Request, res: Response): Promise<void> {
  sendData(res, await service.markAllRead(req.auth!.user));
}
