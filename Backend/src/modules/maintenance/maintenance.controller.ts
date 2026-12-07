import type { Request, Response } from 'express';
import { contextFromRequest } from '../../lib/context.ts';
import { sendCreated, sendData, sendNoContent } from '../../lib/response.ts';
import * as service from './maintenance.service.ts';
import type {
  CreateFailureInput,
  CreateInspectionInput,
  CreateMaintenancePlanInput,
  CreateWorkOrderInput,
  ListFailuresQuery,
  ListInspectionsQuery,
  ListMaintenancePlansQuery,
  ListWorkOrdersQuery,
  UpdateFailureInput,
  UpdateInspectionInput,
  UpdateMaintenancePlanInput,
  UpdateWorkOrderInput,
} from './maintenance.validation.ts';

export async function listWorkOrders(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListWorkOrdersQuery;
  const result = await service.listWorkOrders(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getWorkOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.getWorkOrder(req.auth!.user, id));
}

export async function createWorkOrder(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createWorkOrder(req.validated.body as CreateWorkOrderInput, contextFromRequest(req)));
}

export async function updateWorkOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.updateWorkOrder(id, req.validated.body as UpdateWorkOrderInput, contextFromRequest(req)));
}

export async function submitWorkOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.submitWorkOrder(id, contextFromRequest(req)));
}

export async function decideWorkOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  const { decision, comment } = req.validated.body as { decision: 'APPROVED' | 'REJECTED'; comment?: string };
  sendData(res, await service.decideWorkOrder(id, decision, comment, contextFromRequest(req)));
}

export async function assignWorkOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  const body = req.validated.body as { assignedToId: string; role: string; comment?: string };
  sendData(res, await service.assignWorkOrder(id, body, contextFromRequest(req)));
}

export async function startWorkOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.startWorkOrder(id, contextFromRequest(req)));
}

export async function holdWorkOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  const { comment } = req.validated.body as { comment?: string };
  sendData(res, await service.holdWorkOrder(id, comment, contextFromRequest(req)));
}

export async function completeWorkOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  const body = req.validated.body as {
    comment?: string;
    completionNotes?: string;
    actualCost?: number;
    downtimeMinutes?: number;
  };
  sendData(res, await service.completeWorkOrder(id, body, contextFromRequest(req)));
}

export async function closeWorkOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  const { comment } = req.validated.body as { comment?: string };
  sendData(res, await service.closeWorkOrder(id, comment, contextFromRequest(req)));
}

export async function cancelWorkOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  const { comment } = req.validated.body as { comment?: string };
  sendData(res, await service.cancelWorkOrder(id, comment, contextFromRequest(req)));
}

export async function addComment(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  const { body } = req.validated.body as { body: string };
  sendCreated(res, await service.addWorkOrderComment(id, body, contextFromRequest(req)));
}

export async function completeTask(req: Request, res: Response): Promise<void> {
  const { id, taskId } = req.validated.params as { id: string; taskId: string };
  const { isCompleted } = req.validated.body as { isCompleted: boolean };
  sendData(res, await service.setTaskCompletion(id, taskId, isCompleted, contextFromRequest(req)));
}

export async function archiveWorkOrder(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  await service.archiveWorkOrder(id, contextFromRequest(req));
  sendNoContent(res);
}

export async function listMaintenancePlans(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListMaintenancePlansQuery;
  const result = await service.listMaintenancePlans(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getMaintenancePlan(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.getMaintenancePlan(req.auth!.user, id));
}

export async function createMaintenancePlan(req: Request, res: Response): Promise<void> {
  sendCreated(
    res,
    await service.createMaintenancePlan(req.validated.body as CreateMaintenancePlanInput, contextFromRequest(req)),
  );
}

export async function updateMaintenancePlan(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(
    res,
    await service.updateMaintenancePlan(id, req.validated.body as UpdateMaintenancePlanInput, contextFromRequest(req)),
  );
}

export async function listFailures(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListFailuresQuery;
  const result = await service.listFailures(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function createFailure(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createFailure(req.validated.body as CreateFailureInput, contextFromRequest(req)));
}

export async function updateFailure(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.updateFailure(id, req.validated.body as UpdateFailureInput, contextFromRequest(req)));
}

export async function listInspections(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListInspectionsQuery;
  const result = await service.listInspections(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function createInspection(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createInspection(req.validated.body as CreateInspectionInput, contextFromRequest(req)));
}

export async function updateInspection(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.updateInspection(id, req.validated.body as UpdateInspectionInput, contextFromRequest(req)));
}
