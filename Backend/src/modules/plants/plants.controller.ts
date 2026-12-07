import type { Request, Response } from 'express';
import { contextFromRequest } from '../../lib/context.ts';
import { sendCreated, sendData, sendNoContent } from '../../lib/response.ts';
import * as service from './plants.service.ts';
import type { CreatePlantInput, ListPlantsQuery, UpdatePlantInput } from './plants.validation.ts';

export async function list(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListPlantsQuery;
  const result = await service.list(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getById(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  sendData(res, await service.getById(req.auth!.user, params.id));
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as CreatePlantInput;
  sendCreated(res, await service.create(input, contextFromRequest(req)));
}

export async function update(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  const input = req.validated.body as UpdatePlantInput;
  sendData(res, await service.update(params.id, input, contextFromRequest(req)));
}

export async function archive(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  await service.archive(params.id, contextFromRequest(req));
  sendNoContent(res);
}
