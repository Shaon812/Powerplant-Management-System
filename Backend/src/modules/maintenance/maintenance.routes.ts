import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './maintenance.controller.ts';
import {
  addWorkOrderCommentSchema,
  approveWorkOrderSchema,
  assignWorkOrderSchema,
  completeTaskSchema,
  createFailureSchema,
  createInspectionSchema,
  createMaintenancePlanSchema,
  createWorkOrderSchema,
  listFailuresQuerySchema,
  listInspectionsQuerySchema,
  listMaintenancePlansQuerySchema,
  listWorkOrdersQuerySchema,
  maintenanceIdParamSchema,
  transitionWorkOrderSchema,
  updateFailureSchema,
  updateInspectionSchema,
  updateMaintenancePlanSchema,
  updateWorkOrderSchema,
  workOrderTaskParamSchema,
} from './maintenance.validation.ts';

export const maintenanceRoutes = Router();

maintenanceRoutes.use(authenticate);

// Work orders ---------------------------------------------------------------
maintenanceRoutes.get(
  '/work-orders',
  authorize('work_order:read'),
  validate(listWorkOrdersQuerySchema, 'query'),
  controller.listWorkOrders,
);
maintenanceRoutes.post(
  '/work-orders',
  authorize('work_order:create'),
  csrfProtection,
  validate(createWorkOrderSchema),
  controller.createWorkOrder,
);
maintenanceRoutes.get(
  '/work-orders/:id',
  authorize('work_order:read'),
  validate(maintenanceIdParamSchema, 'params'),
  controller.getWorkOrder,
);
maintenanceRoutes.patch(
  '/work-orders/:id',
  authorize('work_order:update'),
  csrfProtection,
  validate(maintenanceIdParamSchema, 'params'),
  validate(updateWorkOrderSchema),
  controller.updateWorkOrder,
);
maintenanceRoutes.delete(
  '/work-orders/:id',
  authorize('work_order:update'),
  csrfProtection,
  validate(maintenanceIdParamSchema, 'params'),
  controller.archiveWorkOrder,
);

maintenanceRoutes.post(
  '/work-orders/:id/submit',
  authorize('work_order:update'),
  csrfProtection,
  validate(maintenanceIdParamSchema, 'params'),
  controller.submitWorkOrder,
);
maintenanceRoutes.post(
  '/work-orders/:id/decision',
  authorize('work_order:approve'),
  csrfProtection,
  validate(maintenanceIdParamSchema, 'params'),
  validate(approveWorkOrderSchema),
  controller.decideWorkOrder,
);
maintenanceRoutes.post(
  '/work-orders/:id/assign',
  authorize('work_order:assign'),
  csrfProtection,
  validate(maintenanceIdParamSchema, 'params'),
  validate(assignWorkOrderSchema),
  controller.assignWorkOrder,
);
maintenanceRoutes.post(
  '/work-orders/:id/start',
  authorize('work_order:execute'),
  csrfProtection,
  validate(maintenanceIdParamSchema, 'params'),
  validate(transitionWorkOrderSchema),
  controller.startWorkOrder,
);
maintenanceRoutes.post(
  '/work-orders/:id/hold',
  authorize('work_order:execute'),
  csrfProtection,
  validate(maintenanceIdParamSchema, 'params'),
  validate(transitionWorkOrderSchema),
  controller.holdWorkOrder,
);
maintenanceRoutes.post(
  '/work-orders/:id/complete',
  authorize('work_order:execute'),
  csrfProtection,
  validate(maintenanceIdParamSchema, 'params'),
  validate(transitionWorkOrderSchema),
  controller.completeWorkOrder,
);
maintenanceRoutes.post(
  '/work-orders/:id/close',
  authorize('work_order:close'),
  csrfProtection,
  validate(maintenanceIdParamSchema, 'params'),
  validate(transitionWorkOrderSchema),
  controller.closeWorkOrder,
);
maintenanceRoutes.post(
  '/work-orders/:id/cancel',
  authorize('work_order:update'),
  csrfProtection,
  validate(maintenanceIdParamSchema, 'params'),
  validate(transitionWorkOrderSchema),
  controller.cancelWorkOrder,
);
maintenanceRoutes.post(
  '/work-orders/:id/comments',
  authorize('work_order:update'),
  csrfProtection,
  validate(maintenanceIdParamSchema, 'params'),
  validate(addWorkOrderCommentSchema),
  controller.addComment,
);
maintenanceRoutes.patch(
  '/work-orders/:id/tasks/:taskId',
  authorize('work_order:execute'),
  csrfProtection,
  validate(workOrderTaskParamSchema, 'params'),
  validate(completeTaskSchema),
  controller.completeTask,
);

// Maintenance plans ---------------------------------------------------------
maintenanceRoutes.get(
  '/maintenance-plans',
  authorize('maintenance_plan:read'),
  validate(listMaintenancePlansQuerySchema, 'query'),
  controller.listMaintenancePlans,
);
maintenanceRoutes.post(
  '/maintenance-plans',
  authorize('maintenance_plan:create'),
  csrfProtection,
  validate(createMaintenancePlanSchema),
  controller.createMaintenancePlan,
);
maintenanceRoutes.get(
  '/maintenance-plans/:id',
  authorize('maintenance_plan:read'),
  validate(maintenanceIdParamSchema, 'params'),
  controller.getMaintenancePlan,
);
maintenanceRoutes.patch(
  '/maintenance-plans/:id',
  authorize('maintenance_plan:update'),
  csrfProtection,
  validate(maintenanceIdParamSchema, 'params'),
  validate(updateMaintenancePlanSchema),
  controller.updateMaintenancePlan,
);

// Equipment failures --------------------------------------------------------
maintenanceRoutes.get(
  '/equipment-failures',
  authorize('equipment:read'),
  validate(listFailuresQuerySchema, 'query'),
  controller.listFailures,
);
maintenanceRoutes.post(
  '/equipment-failures',
  authorize('equipment:update'),
  csrfProtection,
  validate(createFailureSchema),
  controller.createFailure,
);
maintenanceRoutes.patch(
  '/equipment-failures/:id',
  authorize('equipment:update'),
  csrfProtection,
  validate(maintenanceIdParamSchema, 'params'),
  validate(updateFailureSchema),
  controller.updateFailure,
);

// Inspections ---------------------------------------------------------------
maintenanceRoutes.get(
  '/inspections',
  authorize('equipment:read'),
  validate(listInspectionsQuerySchema, 'query'),
  controller.listInspections,
);
maintenanceRoutes.post(
  '/inspections',
  authorize('equipment:update'),
  csrfProtection,
  validate(createInspectionSchema),
  controller.createInspection,
);
maintenanceRoutes.patch(
  '/inspections/:id',
  authorize('equipment:update'),
  csrfProtection,
  validate(maintenanceIdParamSchema, 'params'),
  validate(updateInspectionSchema),
  controller.updateInspection,
);
