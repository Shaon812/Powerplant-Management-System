import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './notifications.controller.ts';
import {
  listNotificationsQuerySchema,
  notificationIdParamSchema,
} from './notifications.validation.ts';

export const notificationRoutes = Router();

notificationRoutes.use(authenticate);

notificationRoutes.get(
  '/',
  validate(listNotificationsQuerySchema, 'query'),
  controller.listNotifications,
);
notificationRoutes.get('/unread-count', controller.unreadCount);
notificationRoutes.post('/read-all', csrfProtection, controller.markAllRead);
notificationRoutes.post(
  '/:id/read',
  csrfProtection,
  validate(notificationIdParamSchema, 'params'),
  controller.markRead,
);
