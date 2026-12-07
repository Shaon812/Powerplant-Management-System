import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './users.controller.ts';
import {
  createUserSchema,
  listUsersQuerySchema,
  setPlantsSchema,
  setRolesSchema,
  updateUserSchema,
  userIdParamSchema,
} from './users.validation.ts';

export const userRoutes = Router();

userRoutes.use(authenticate);

userRoutes.get(
  '/',
  authorize('user:read'),
  validate(listUsersQuerySchema, 'query'),
  controller.list,
);
userRoutes.post(
  '/',
  authorize('user:create'),
  csrfProtection,
  validate(createUserSchema),
  controller.create,
);
userRoutes.get(
  '/:id',
  authorize('user:read'),
  validate(userIdParamSchema, 'params'),
  controller.getById,
);
userRoutes.patch(
  '/:id',
  authorize('user:update'),
  csrfProtection,
  validate(userIdParamSchema, 'params'),
  validate(updateUserSchema),
  controller.update,
);
userRoutes.delete(
  '/:id',
  authorize('user:delete'),
  csrfProtection,
  validate(userIdParamSchema, 'params'),
  controller.remove,
);
userRoutes.put(
  '/:id/roles',
  authorize('user:update'),
  csrfProtection,
  validate(userIdParamSchema, 'params'),
  validate(setRolesSchema),
  controller.setRoles,
);
userRoutes.put(
  '/:id/plants',
  authorize('user:update'),
  csrfProtection,
  validate(userIdParamSchema, 'params'),
  validate(setPlantsSchema),
  controller.setPlants,
);
