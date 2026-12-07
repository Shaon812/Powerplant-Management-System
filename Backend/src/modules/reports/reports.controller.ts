import type { Request, Response } from 'express';
import { sendData } from '../../lib/response.ts';
import * as service from './reports.service.ts';
import type {
  GenerationReportQuery,
  InventoryReportQuery,
  ReportRangeQuery,
} from './reports.validation.ts';

export async function generation(req: Request, res: Response): Promise<void> {
  sendData(res, await service.generationReport(req.auth!.user, req.validated.query as GenerationReportQuery));
}

export async function outages(req: Request, res: Response): Promise<void> {
  sendData(res, await service.outageReport(req.auth!.user, req.validated.query as ReportRangeQuery));
}

export async function maintenance(req: Request, res: Response): Promise<void> {
  sendData(res, await service.maintenanceReport(req.auth!.user, req.validated.query as ReportRangeQuery));
}

export async function inventory(req: Request, res: Response): Promise<void> {
  sendData(res, await service.inventoryReport(req.auth!.user, req.validated.query as InventoryReportQuery));
}

export async function safety(req: Request, res: Response): Promise<void> {
  sendData(res, await service.safetyReport(req.auth!.user, req.validated.query as ReportRangeQuery));
}

export async function attendance(req: Request, res: Response): Promise<void> {
  sendData(res, await service.attendanceReport(req.auth!.user, req.validated.query as ReportRangeQuery));
}
