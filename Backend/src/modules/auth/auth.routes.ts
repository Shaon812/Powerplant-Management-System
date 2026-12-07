import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './auth.controller.ts';
import {
  changePasswordSchema,
  firebaseSchema,
  loginSchema,
  sessionIdSchema,
} from './auth.validation.ts';

export const authRoutes = Router();

authRoutes.post('/login', validate(loginSchema), controller.login);
authRoutes.post('/firebase', validate(firebaseSchema), controller.firebase);
authRoutes.post('/refresh', controller.refresh);
authRoutes.post('/logout', controller.logout);

authRoutes.get('/me', authenticate, controller.me);
authRoutes.post('/logout-all', authenticate, csrfProtection, controller.logoutAll);
authRoutes.post(
  '/change-password',
  authenticate,
  csrfProtection,
  validate(changePasswordSchema),
  controller.changePassword,
);
authRoutes.get('/sessions', authenticate, controller.sessions);
authRoutes.delete(
  '/sessions/:id',
  authenticate,
  csrfProtection,
  validate(sessionIdSchema, 'params'),
  controller.revokeSession,
);
