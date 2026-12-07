import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './plants.controller.ts';
import {
  createPlantSchema,
  listPlantsQuerySchema,
  plantIdParamSchema,
  updatePlantSchema,
} from './plants.validation.ts';

export const plantRoutes = Router();

plantRoutes.use(authenticate);

plantRoutes.get(
  '/',
  authorize('plant:read'),
  validate(listPlantsQuerySchema, 'query'),
  controller.list,
);
plantRoutes.post(
  '/',
  authorize('plant:create'),
  csrfProtection,
  validate(createPlantSchema),
  controller.create,
);
plantRoutes.get(
  '/:id',
  authorize('plant:read'),
  validate(plantIdParamSchema, 'params'),
  controller.getById,
);
plantRoutes.patch(
  '/:id',
  authorize('plant:update'),
  csrfProtection,
  validate(plantIdParamSchema, 'params'),
  validate(updatePlantSchema),
  controller.update,
);
plantRoutes.delete(
  '/:id',
  authorize('plant:delete'),
  csrfProtection,
  validate(plantIdParamSchema, 'params'),
  controller.archive,
);
