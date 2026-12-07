import type { Request, Response } from 'express';
import { contextFromRequest } from '../../lib/context.ts';
import { sendCreated, sendData, sendNoContent } from '../../lib/response.ts';
import * as service from './operations.service.ts';
import type {
  CreateGenerationInput,
  CreateOperationalEventInput,
  CreateOutageInput,
  CreateShiftAssignmentInput,
  CreateShiftDefinitionInput,
  CreateShiftLogInput,
  CreateUnitStatusEventInput,
  UpdateOperationalEventInput,
  UpdateOutageInput,
  UpdateShiftAssignmentInput,
  UpdateShiftDefinitionInput,
  UpdateShiftLogInput,
  VerifyGenerationInput,
} from './operations.validation.ts';
import type { z } from 'zod';
import type {
  listGenerationQuerySchema,
  listOperationalEventsQuerySchema,
  listOutagesQuerySchema,
  listShiftAssignmentsQuerySchema,
  listShiftLogsQuerySchema,
  listUnitStatusEventsQuerySchema,
} from './operations.validation.ts';

type Query<Schema extends z.ZodType> = z.infer<Schema>;

export async function listShiftDefinitions(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as { plantId?: string };
  sendData(res, await service.listShiftDefinitions(req.auth!.user, query.plantId));
}

export async function createShiftDefinition(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as CreateShiftDefinitionInput;
  sendCreated(res, await service.createShiftDefinition(input, contextFromRequest(req)));
}

export async function updateShiftDefinition(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  const input = req.validated.body as UpdateShiftDefinitionInput;
  sendData(res, await service.updateShiftDefinition(params.id, input, contextFromRequest(req)));
}

export async function listShiftAssignments(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as Query<typeof listShiftAssignmentsQuerySchema>;
  const result = await service.listShiftAssignments(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function createShiftAssignment(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as CreateShiftAssignmentInput;
  sendCreated(res, await service.createShiftAssignment(input, contextFromRequest(req)));
}

export async function updateShiftAssignment(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  const input = req.validated.body as UpdateShiftAssignmentInput;
  sendData(res, await service.updateShiftAssignment(params.id, input, contextFromRequest(req)));
}

export async function deleteShiftAssignment(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  await service.deleteShiftAssignment(params.id, contextFromRequest(req));
  sendNoContent(res);
}

export async function listShiftLogs(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as Query<typeof listShiftLogsQuerySchema>;
  const result = await service.listShiftLogs(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function createShiftLog(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as CreateShiftLogInput;
  sendCreated(res, await service.createShiftLog(input, contextFromRequest(req)));
}

export async function getShiftLog(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  sendData(res, await service.getShiftLog(req.auth!.user, params.id));
}

export async function updateShiftLog(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  const input = req.validated.body as UpdateShiftLogInput;
  sendData(res, await service.updateShiftLog(params.id, input, contextFromRequest(req)));
}

export async function listGeneration(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as Query<typeof listGenerationQuerySchema>;
  const result = await service.listGeneration(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getGeneration(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  sendData(res, await service.getGeneration(req.auth!.user, params.id));
}

export async function createGeneration(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as CreateGenerationInput;
  sendCreated(res, await service.createGeneration(input, contextFromRequest(req)));
}

export async function verifyGeneration(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  const input = req.validated.body as VerifyGenerationInput;
  sendData(
    res,
    await service.verifyGeneration(params.id, input.notes, contextFromRequest(req)),
  );
}

export async function listOutages(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as Query<typeof listOutagesQuerySchema>;
  const result = await service.listOutages(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getOutage(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  sendData(res, await service.getOutage(req.auth!.user, params.id));
}

export async function createOutage(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as CreateOutageInput;
  sendCreated(res, await service.createOutage(input, contextFromRequest(req)));
}

export async function updateOutage(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  const input = req.validated.body as UpdateOutageInput;
  sendData(res, await service.updateOutage(params.id, input, contextFromRequest(req)));
}

export async function listOperationalEvents(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as Query<typeof listOperationalEventsQuerySchema>;
  const result = await service.listOperationalEvents(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getOperationalEvent(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  sendData(res, await service.getOperationalEvent(req.auth!.user, params.id));
}

export async function createOperationalEvent(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as CreateOperationalEventInput;
  sendCreated(res, await service.createOperationalEvent(input, contextFromRequest(req)));
}

export async function updateOperationalEvent(req: Request, res: Response): Promise<void> {
  const params = req.validated.params as { id: string };
  const input = req.validated.body as UpdateOperationalEventInput;
  sendData(res, await service.updateOperationalEvent(params.id, input, contextFromRequest(req)));
}

export async function listUnitStatusEvents(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as Query<typeof listUnitStatusEventsQuerySchema>;
  const result = await service.listUnitStatusEvents(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function createUnitStatusEvent(req: Request, res: Response): Promise<void> {
  const input = req.validated.body as CreateUnitStatusEventInput;
  sendCreated(res, await service.createUnitStatusEvent(input, contextFromRequest(req)));
}
