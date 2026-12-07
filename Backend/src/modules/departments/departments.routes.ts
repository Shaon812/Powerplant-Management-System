import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './departments.controller.ts';
import {
  createDepartmentSchema,
  departmentIdParamSchema,
  listDepartmentsQuerySchema,
  updateDepartmentSchema,
} from './departments.validation.ts';

export const departmentRoutes = Router();

departmentRoutes.use(authenticate);

departmentRoutes.get(
  '/',
  authorize('department:read'),
  validate(listDepartmentsQuerySchema, 'query'),
  controller.list,
);
departmentRoutes.post(
  '/',
  authorize('department:create'),
  csrfProtection,
  validate(createDepartmentSchema),
  controller.create,
);
departmentRoutes.get(
  '/:id',
  authorize('department:read'),
  validate(departmentIdParamSchema, 'params'),
  controller.getById,
);
departmentRoutes.patch(
  '/:id',
  authorize('department:update'),
  csrfProtection,
  validate(departmentIdParamSchema, 'params'),
  validate(updateDepartmentSchema),
  controller.update,
);
departmentRoutes.delete(
  '/:id',
  authorize('department:update'),
  csrfProtection,
  validate(departmentIdParamSchema, 'params'),
  controller.remove,
);
