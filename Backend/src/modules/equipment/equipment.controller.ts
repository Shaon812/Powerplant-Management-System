import type { Request, Response } from 'express';
import { contextFromRequest } from '../../lib/context.ts';
import { sendCreated, sendData, sendNoContent } from '../../lib/response.ts';
import * as service from './equipment.service.ts';
import type {
  CreateEquipmentCategoryInput,
  CreateEquipmentInput,
  ListEquipmentQuery,
  UpdateEquipmentInput,
} from './equipment.validation.ts';

export async function list(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListEquipmentQuery;
  const result = await service.list(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getById(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  sendData(res, await service.getById(req.auth!.user, params.id));
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as CreateEquipmentInput;
  sendCreated(res, await service.create(input, contextFromRequest(req)));
}

export async function update(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  const input = req.validated.body as UpdateEquipmentInput;
  sendData(res, await service.update(params.id, input, contextFromRequest(req)));
}

export async function remove(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  await service.remove(params.id, contextFromRequest(req));
  sendNoContent(res);
}

export async function listCategories(_req: Request, res: Response): Promise<void> {
  sendData(res, await service.listCategories());
}

export async function createCategory(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as CreateEquipmentCategoryInput;
  sendCreated(res, await service.createCategory(input, contextFromRequest(req)));
}
