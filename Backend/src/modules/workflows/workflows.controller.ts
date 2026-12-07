import type { Request, Response } from 'express';
import { contextFromRequest } from '../../lib/context.ts';
import { sendCreated, sendData } from '../../lib/response.ts';
import * as service from './workflows.service.ts';
import type {
  CreateWorkflowDefinitionInput,
  ListWorkflowsQuery,
  StartWorkflowInput,
  UpdateWorkflowDefinitionInput,
} from './workflows.validation.ts';

function paramId(req: Request): string {
  return (req.validated.params as { id: string }).id;
}

export async function listDefinitions(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as { entityType?: string; isActive?: 'true' | 'false' };
  sendData(res, await service.listDefinitions(req.auth!.user, query));
}

export async function getDefinition(req: Request, res: Response): Promise<void> {
  sendData(res, await service.getDefinition(req.auth!.user, paramId(req)));
}

export async function createDefinition(req: Request, res: Response): Promise<void> {
  sendCreated(
    res,
    await service.createDefinition(req.validated.body as CreateWorkflowDefinitionInput, contextFromRequest(req)),
  );
}

export async function updateDefinition(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await service.updateDefinition(
      paramId(req),
      req.validated.body as UpdateWorkflowDefinitionInput,
      contextFromRequest(req),
    ),
  );
}

export async function listWorkflows(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListWorkflowsQuery;
  const result = await service.listWorkflows(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getWorkflow(req: Request, res: Response): Promise<void> {
  sendData(res, await service.getWorkflow(req.auth!.user, paramId(req)));
}

export async function startWorkflow(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.startWorkflow(req.validated.body as StartWorkflowInput, contextFromRequest(req)));
}

export async function actOnWorkflow(req: Request, res: Response): Promise<void> {
  const { decision, comment } = req.validated.body as { decision: 'APPROVED' | 'REJECTED'; comment?: string };
  sendData(res, await service.actOnWorkflow(paramId(req), decision, comment, contextFromRequest(req)));
}

export async function cancelWorkflow(req: Request, res: Response): Promise<void> {
  sendData(res, await service.cancelWorkflow(paramId(req), contextFromRequest(req)));
}
