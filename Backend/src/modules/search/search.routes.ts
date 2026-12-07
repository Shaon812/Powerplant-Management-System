import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './search.controller.ts';
import { searchQuerySchema } from './search.validation.ts';

export const searchRoutes = Router();

searchRoutes.use(authenticate);

searchRoutes.get(
  '/',
  authorize('search:read'),
  validate(searchQuerySchema, 'query'),
  controller.search,
);
