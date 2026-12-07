import type { Request, Response } from 'express';
import { contextFromRequest } from '../../lib/context.ts';
import { sendData } from '../../lib/response.ts';
import * as service from './rbac.service.ts';
import type { UpdateRolePermissionsInput } from './rbac.validation.ts';

export async function listRoles(_req: Request, res: Response): Promise<void> {
  sendData(res, await service.listRoles());
}

export async function listPermissions(_req: Request, res: Response): Promise<void> {
  sendData(res, await service.listPermissions());
}

export async function updateRolePermissions(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  const input = req.validated.body as UpdateRolePermissionsInput;
  sendData(res, await service.updateRolePermissions(params.id, input, contextFromRequest(req)));
}
