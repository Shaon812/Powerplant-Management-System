import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './reports.controller.ts';
import {
  attendanceReportQuerySchema,
  generationReportQuerySchema,
  inventoryReportQuerySchema,
  maintenanceReportQuerySchema,
  outageReportQuerySchema,
  safetyReportQuerySchema,
} from './reports.validation.ts';

export const reportRoutes = Router();

reportRoutes.use(authenticate, authorize('report:read'));

reportRoutes.get('/generation', validate(generationReportQuerySchema, 'query'), controller.generation);
reportRoutes.get('/outages', validate(outageReportQuerySchema, 'query'), controller.outages);
reportRoutes.get('/maintenance', validate(maintenanceReportQuerySchema, 'query'), controller.maintenance);
reportRoutes.get('/inventory', validate(inventoryReportQuerySchema, 'query'), controller.inventory);
reportRoutes.get('/safety', validate(safetyReportQuerySchema, 'query'), controller.safety);
reportRoutes.get('/attendance', validate(attendanceReportQuerySchema, 'query'), controller.attendance);
