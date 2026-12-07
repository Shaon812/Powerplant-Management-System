import type { Request, Response } from 'express';
import { contextFromRequest } from '../../lib/context.ts';
import { sendData, sendNoContent } from '../../lib/response.ts';
import * as service from './settings.service.ts';

function paramKey(req: Request): string {
  return (req.validated.params as { key: string }).key;
}

export async function listSettings(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as { search?: string };
  sendData(res, await service.listSettings(req.auth!.user, query));
}

export async function getSetting(req: Request, res: Response): Promise<void> {
  sendData(res, await service.getSetting(req.auth!.user, paramKey(req)));
}

export async function setSetting(req: Request, res: Response): Promise<void> {
  const body = req.validated.body as { value: unknown; description?: string };
  sendData(res, await service.setSetting(paramKey(req), body, contextFromRequest(req)));
}

export async function deleteSetting(req: Request, res: Response): Promise<void> {
  await service.deleteSetting(paramKey(req), contextFromRequest(req));
  sendNoContent(res);
}
