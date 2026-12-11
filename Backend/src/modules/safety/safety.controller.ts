import type { Request, Response } from 'express';
import { contextFromRequest } from '../../lib/context.ts';
import { sendCreated, sendData } from '../../lib/response.ts';
import * as service from './safety.service.ts';
import type {
  CreateCorrectiveActionInput,
  CreateHazardInput,
  CreateIncidentInput,
  CreatePermitInput,
  CreateRiskAssessmentInput,
  CreateSafetyInspectionInput,
  ListCorrectiveActionsQuery,
  ListHazardsQuery,
  ListIncidentsQuery,
  ListInspectionQuery,
  ListPermitsQuery,
  ListRiskAssessmentsQuery,
  UpdateCorrectiveActionInput,
  UpdateHazardInput,
  UpdateIncidentInput,
} from './safety.validation.ts';

function paramId(req: Request): string {
  return (req.validated.params as { id: string }).id;
}

export async function listIncidents(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListIncidentsQuery;
  const result = await service.listIncidents(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getIncident(req: Request, res: Response): Promise<void> {
  sendData(res, await service.getIncident(req.auth!.user, paramId(req)));
}

export async function createIncident(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createIncident(req.validated.body as CreateIncidentInput, contextFromRequest(req)));
}

export async function updateIncident(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await service.updateIncident(paramId(req), req.validated.body as UpdateIncidentInput, contextFromRequest(req)),
  );
}

export async function closeIncident(req: Request, res: Response): Promise<void> {
  const body = req.validated.body as { rootCause: string; investigationNotes?: string };
  sendData(res, await service.closeIncident(paramId(req), body, contextFromRequest(req)));
}

export async function listHazards(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListHazardsQuery;
  const result = await service.listHazards(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getHazard(req: Request, res: Response): Promise<void> {
  sendData(res, await service.getHazard(req.auth!.user, paramId(req)));
}

export async function createHazard(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createHazard(req.validated.body as CreateHazardInput, contextFromRequest(req)));
}

export async function updateHazard(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await service.updateHazard(paramId(req), req.validated.body as UpdateHazardInput, contextFromRequest(req)),
  );
}

export async function closeHazard(req: Request, res: Response): Promise<void> {
  const { mitigation } = req.validated.body as { mitigation: string };
  sendData(res, await service.closeHazard(paramId(req), mitigation, contextFromRequest(req)));
}

export async function listRiskAssessments(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListRiskAssessmentsQuery;
  const result = await service.listRiskAssessments(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function createRiskAssessment(req: Request, res: Response): Promise<void> {
  sendCreated(
    res,
    await service.createRiskAssessment(req.validated.body as CreateRiskAssessmentInput, contextFromRequest(req)),
  );
}

export async function listSafetyInspections(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListInspectionQuery;
  const result = await service.listSafetyInspections(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function createSafetyInspection(req: Request, res: Response): Promise<void> {
  sendCreated(
    res,
    await service.createSafetyInspection(req.validated.body as CreateSafetyInspectionInput, contextFromRequest(req)),
  );
}

export async function completeSafetyInspection(req: Request, res: Response): Promise<void> {
  const body = req.validated.body as { findings: string; checklist?: unknown };
  sendData(res, await service.completeSafetyInspection(paramId(req), body, contextFromRequest(req)));
}

export async function listCorrectiveActions(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListCorrectiveActionsQuery;
  const result = await service.listCorrectiveActions(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function createCorrectiveAction(req: Request, res: Response): Promise<void> {
  sendCreated(
    res,
    await service.createCorrectiveAction(req.validated.body as CreateCorrectiveActionInput, contextFromRequest(req)),
  );
}

export async function updateCorrectiveAction(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await service.updateCorrectiveAction(
      paramId(req),
      req.validated.body as UpdateCorrectiveActionInput,
      contextFromRequest(req),
    ),
  );
}

export async function verifyCorrectiveAction(req: Request, res: Response): Promise<void> {
  const { status } = req.validated.body as { status: 'VERIFIED' | 'CANCELLED' };
  sendData(res, await service.verifyCorrectiveAction(paramId(req), status, contextFromRequest(req)));
}

export async function listPermits(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListPermitsQuery;
  const result = await service.listPermits(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getPermit(req: Request, res: Response): Promise<void> {
  sendData(res, await service.getPermit(req.auth!.user, paramId(req)));
}

export async function createPermit(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createPermit(req.validated.body as CreatePermitInput, contextFromRequest(req)));
}

export async function submitPermit(req: Request, res: Response): Promise<void> {
  sendData(res, await service.submitPermit(paramId(req), contextFromRequest(req)));
}

export async function decidePermit(req: Request, res: Response): Promise<void> {
  const { decision } = req.validated.body as { decision: 'APPROVED' | 'REJECTED' };
  sendData(res, await service.decidePermit(paramId(req), decision, contextFromRequest(req)));
}

export async function activatePermit(req: Request, res: Response): Promise<void> {
  sendData(res, await service.activatePermit(paramId(req), contextFromRequest(req)));
}

export async function closePermit(req: Request, res: Response): Promise<void> {
  sendData(res, await service.closePermit(paramId(req), contextFromRequest(req)));
}

export async function cancelPermit(req: Request, res: Response): Promise<void> {
  sendData(res, await service.cancelPermit(paramId(req), contextFromRequest(req)));
}
