import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './equipment.controller.ts';
import {
  createEquipmentCategorySchema,
  createEquipmentSchema,
  equipmentIdParamSchema,
  listEquipmentQuerySchema,
  updateEquipmentSchema,
} from './equipment.validation.ts';

export const equipmentRoutes = Router();

equipmentRoutes.use(authenticate);

equipmentRoutes.get(
  '/equipment-categories',
  authorize('equipment_category:read'),
  controller.listCategories,
);
equipmentRoutes.post(
  '/equipment-categories',
  authorize('equipment_category:create'),
  csrfProtection,
  validate(createEquipmentCategorySchema),
  controller.createCategory,
);

equipmentRoutes.get(
  '/equipment',
  authorize('equipment:read'),
  validate(listEquipmentQuerySchema, 'query'),
  controller.list,
);
equipmentRoutes.post(
  '/equipment',
  authorize('equipment:create'),
  csrfProtection,
  validate(createEquipmentSchema),
  controller.create,
);
equipmentRoutes.get(
  '/equipment/:id',
  authorize('equipment:read'),
  validate(equipmentIdParamSchema, 'params'),
  controller.getById,
);
equipmentRoutes.patch(
  '/equipment/:id',
  authorize('equipment:update'),
  csrfProtection,
  validate(equipmentIdParamSchema, 'params'),
  validate(updateEquipmentSchema),
  controller.update,
);
equipmentRoutes.delete(
  '/equipment/:id',
  authorize('equipment:delete'),
  csrfProtection,
  validate(equipmentIdParamSchema, 'params'),
  controller.remove,
);
