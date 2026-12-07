import { Router } from 'express';
import type { Request, Response } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { validate } from '../../middleware/validate.ts';
import { sendData } from '../../lib/response.ts';
import { overview } from './dashboard.service.ts';
import { dashboardQuerySchema, type DashboardQuery } from './dashboard.validation.ts';

export const dashboardRoutes = Router();

dashboardRoutes.use(authenticate);

dashboardRoutes.get(
  '/overview',
  authorize('dashboard:read'),
  validate(dashboardQuerySchema, 'query'),
  async (req: Request, res: Response) => {
    const query = req.validated.query as DashboardQuery;
    sendData(res, await overview(req.auth!.user, query.plantId));
  },
);
