import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './rbac.controller.ts';
import { roleIdParamSchema, updateRolePermissionsSchema } from './rbac.validation.ts';

export const rbacRoutes = Router();

rbacRoutes.use(authenticate);

rbacRoutes.get('/roles', authorize('role:read'), controller.listRoles);
rbacRoutes.put(
  '/roles/:id/permissions',
  authorize('role:update'),
  csrfProtection,
  validate(roleIdParamSchema, 'params'),
  validate(updateRolePermissionsSchema),
  controller.updateRolePermissions,
);
rbacRoutes.get('/permissions', authorize('role:read'), controller.listPermissions);
