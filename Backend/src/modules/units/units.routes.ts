import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './units.controller.ts';
import {
  createUnitSchema,
  listUnitsQuerySchema,
  unitIdParamSchema,
  updateUnitSchema,
} from './units.validation.ts';

export const unitRoutes = Router();

unitRoutes.use(authenticate);

unitRoutes.get(
  '/',
  authorize('unit:read'),
  validate(listUnitsQuerySchema, 'query'),
  controller.list,
);
unitRoutes.post(
  '/',
  authorize('unit:create'),
  csrfProtection,
  validate(createUnitSchema),
  controller.create,
);
unitRoutes.get(
  '/:id',
  authorize('unit:read'),
  validate(unitIdParamSchema, 'params'),
  controller.getById,
);
unitRoutes.patch(
  '/:id',
  authorize('unit:update'),
  csrfProtection,
  validate(unitIdParamSchema, 'params'),
  validate(updateUnitSchema),
  controller.update,
);
unitRoutes.delete(
  '/:id',
  authorize('unit:delete'),
  csrfProtection,
  validate(unitIdParamSchema, 'params'),
  controller.remove,
);
