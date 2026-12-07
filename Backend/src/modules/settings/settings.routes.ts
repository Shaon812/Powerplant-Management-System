import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './settings.controller.ts';
import {
  listSettingsQuerySchema,
  settingKeyParamSchema,
  upsertSettingSchema,
} from './settings.validation.ts';

export const settingRoutes = Router();

settingRoutes.use(authenticate);

settingRoutes.get(
  '/',
  authorize('settings:read'),
  validate(listSettingsQuerySchema, 'query'),
  controller.listSettings,
);
settingRoutes.get(
  '/:key',
  authorize('settings:read'),
  validate(settingKeyParamSchema, 'params'),
  controller.getSetting,
);
settingRoutes.put(
  '/:key',
  authorize('settings:update'),
  csrfProtection,
  validate(settingKeyParamSchema, 'params'),
  validate(upsertSettingSchema),
  controller.setSetting,
);
settingRoutes.delete(
  '/:key',
  authorize('settings:update'),
  csrfProtection,
  validate(settingKeyParamSchema, 'params'),
  controller.deleteSetting,
);
