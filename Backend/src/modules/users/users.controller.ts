import type { Request, Response } from 'express';
import { contextFromRequest } from '../../lib/context.ts';
import { sendCreated, sendData, sendNoContent } from '../../lib/response.ts';
import * as service from './users.service.ts';
import type {
  CreateUserInput,
  ListUsersQuery,
  SetPlantsInput,
  SetRolesInput,
  UpdateUserInput,
} from './users.validation.ts';

export async function list(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListUsersQuery;
  const result = await service.list(query);
  sendData(res, result.items, 200, result.meta);
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as CreateUserInput;
  const user = await service.create(input, contextFromRequest(req));
  sendCreated(res, user);
}

export async function getById(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  const user = await service.getById(params.id);
  sendData(res, user);
}

export async function update(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  const input = req.validated.body as UpdateUserInput;
  const user = await service.update(params.id, input, contextFromRequest(req));
  sendData(res, user);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  await service.remove(params.id, contextFromRequest(req));
  sendNoContent(res);
}

export async function setRoles(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  const input = req.validated.body as SetRolesInput;
  const user = await service.setRoles(params.id, input, contextFromRequest(req));
  sendData(res, user);
}

export async function setPlants(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  const input = req.validated.body as SetPlantsInput;
  const user = await service.setPlants(params.id, input, contextFromRequest(req));
  sendData(res, user);
}
