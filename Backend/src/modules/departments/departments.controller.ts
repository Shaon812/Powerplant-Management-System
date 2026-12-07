import type { Request, Response } from 'express';
import { contextFromRequest } from '../../lib/context.ts';
import { sendCreated, sendData, sendNoContent } from '../../lib/response.ts';
import * as service from './departments.service.ts';
import type {
  CreateDepartmentInput,
  ListDepartmentsQuery,
  UpdateDepartmentInput,
} from './departments.validation.ts';

export async function list(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListDepartmentsQuery;
  sendData(res, await service.list(req.auth!.user, query));
}

export async function getById(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  sendData(res, await service.getById(req.auth!.user, params.id));
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as CreateDepartmentInput;
  sendCreated(res, await service.create(input, contextFromRequest(req)));
}

export async function update(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  const input = req.validated.body as UpdateDepartmentInput;
  sendData(res, await service.update(params.id, input, contextFromRequest(req)));
}

export async function remove(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  await service.remove(params.id, contextFromRequest(req));
  sendNoContent(res);
}
