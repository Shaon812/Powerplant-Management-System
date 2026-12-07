import type { Request, Response } from 'express';
import { contextFromRequest } from '../../lib/context.ts';
import { sendCreated, sendData, sendNoContent } from '../../lib/response.ts';
import * as service from './workforce.service.ts';
import type {
  AddEmployeeSkillInput,
  CreateAttendanceInput,
  CreateCertificationInput,
  CreateEmployeeInput,
  CreateLeaveRequestInput,
  CreateSkillInput,
  CreateTrainingInput,
  ListAttendanceQuery,
  ListCertificationsQuery,
  ListEmployeesQuery,
  ListLeaveRequestsQuery,
  ListTrainingQuery,
  UpdateAttendanceInput,
  UpdateCertificationInput,
  UpdateEmployeeInput,
  UpdateTrainingInput,
} from './workforce.validation.ts';

export async function listEmployees(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListEmployeesQuery;
  const result = await service.listEmployees(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function getEmployee(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.getEmployee(req.auth!.user, id));
}

export async function createEmployee(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createEmployee(req.validated.body as CreateEmployeeInput, contextFromRequest(req)));
}

export async function updateEmployee(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.updateEmployee(id, req.validated.body as UpdateEmployeeInput, contextFromRequest(req)));
}

export async function archiveEmployee(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  await service.archiveEmployee(id, contextFromRequest(req));
  sendNoContent(res);
}

export async function listSkills(req: Request, res: Response): Promise<void> {
  const { search } = req.validated.query as { search?: string };
  sendData(res, await service.listSkills(search));
}

export async function createSkill(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createSkill(req.validated.body as CreateSkillInput, contextFromRequest(req)));
}

export async function addEmployeeSkill(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendCreated(
    res,
    await service.addEmployeeSkill(id, req.validated.body as AddEmployeeSkillInput, contextFromRequest(req)),
  );
}

export async function listAttendance(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListAttendanceQuery;
  const result = await service.listAttendance(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function createAttendance(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createAttendance(req.validated.body as CreateAttendanceInput, contextFromRequest(req)));
}

export async function updateAttendance(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.updateAttendance(id, req.validated.body as UpdateAttendanceInput, contextFromRequest(req)));
}

export async function listLeaveRequests(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListLeaveRequestsQuery;
  const result = await service.listLeaveRequests(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function createLeaveRequest(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createLeaveRequest(req.validated.body as CreateLeaveRequestInput, contextFromRequest(req)));
}

export async function decideLeaveRequest(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  const { decision } = req.validated.body as { decision: 'APPROVED' | 'REJECTED' | 'CANCELLED' };
  sendData(res, await service.decideLeaveRequest(id, decision, contextFromRequest(req)));
}

export async function listTraining(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListTrainingQuery;
  const result = await service.listTraining(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function createTraining(req: Request, res: Response): Promise<void> {
  sendCreated(res, await service.createTraining(req.validated.body as CreateTrainingInput, contextFromRequest(req)));
}

export async function updateTraining(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(res, await service.updateTraining(id, req.validated.body as UpdateTrainingInput, contextFromRequest(req)));
}

export async function listCertifications(req: Request, res: Response): Promise<void> {
  const query = req.validated.query as ListCertificationsQuery;
  const result = await service.listCertifications(req.auth!.user, query);
  sendData(res, result.items, 200, result.meta);
}

export async function createCertification(req: Request, res: Response): Promise<void> {
  sendCreated(
    res,
    await service.createCertification(req.validated.body as CreateCertificationInput, contextFromRequest(req)),
  );
}

export async function updateCertification(req: Request, res: Response): Promise<void> {
  const { id } = req.validated.params as { id: string };
  sendData(
    res,
    await service.updateCertification(id, req.validated.body as UpdateCertificationInput, contextFromRequest(req)),
  );
}
