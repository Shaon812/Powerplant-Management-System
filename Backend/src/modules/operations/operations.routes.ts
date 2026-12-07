import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './operations.controller.ts';
import {
  createGenerationSchema,
  createOperationalEventSchema,
  createOutageSchema,
  createShiftAssignmentSchema,
  createShiftDefinitionSchema,
  createShiftLogSchema,
  createUnitStatusEventSchema,
  listGenerationQuerySchema,
  listOperationalEventsQuerySchema,
  listOutagesQuerySchema,
  listShiftAssignmentsQuerySchema,
  listShiftDefinitionsQuerySchema,
  listShiftLogsQuerySchema,
  listUnitStatusEventsQuerySchema,
  operationIdParamSchema,
  updateOperationalEventSchema,
  updateOutageSchema,
  updateShiftAssignmentSchema,
  updateShiftDefinitionSchema,
  updateShiftLogSchema,
  verifyGenerationSchema,
} from './operations.validation.ts';

export const operationRoutes = Router();

operationRoutes.use(authenticate);

// Shift definitions ---------------------------------------------------------
operationRoutes.get(
  '/shift-definitions',
  authorize('shift:read'),
  validate(listShiftDefinitionsQuerySchema, 'query'),
  controller.listShiftDefinitions,
);
operationRoutes.post(
  '/shift-definitions',
  authorize('shift:create'),
  csrfProtection,
  validate(createShiftDefinitionSchema),
  controller.createShiftDefinition,
);
operationRoutes.patch(
  '/shift-definitions/:id',
  authorize('shift:update'),
  csrfProtection,
  validate(operationIdParamSchema, 'params'),
  validate(updateShiftDefinitionSchema),
  controller.updateShiftDefinition,
);

// Shift assignments ---------------------------------------------------------
operationRoutes.get(
  '/shift-assignments',
  authorize('shift:read'),
  validate(listShiftAssignmentsQuerySchema, 'query'),
  controller.listShiftAssignments,
);
operationRoutes.post(
  '/shift-assignments',
  authorize('shift:assign'),
  csrfProtection,
  validate(createShiftAssignmentSchema),
  controller.createShiftAssignment,
);
operationRoutes.patch(
  '/shift-assignments/:id',
  authorize('shift:update'),
  csrfProtection,
  validate(operationIdParamSchema, 'params'),
  validate(updateShiftAssignmentSchema),
  controller.updateShiftAssignment,
);
operationRoutes.delete(
  '/shift-assignments/:id',
  authorize('shift:update'),
  csrfProtection,
  validate(operationIdParamSchema, 'params'),
  controller.deleteShiftAssignment,
);

// Shift logs ----------------------------------------------------------------
operationRoutes.get(
  '/shift-logs',
  authorize('shift:read'),
  validate(listShiftLogsQuerySchema, 'query'),
  controller.listShiftLogs,
);
operationRoutes.post(
  '/shift-logs',
  authorize('shift:create'),
  csrfProtection,
  validate(createShiftLogSchema),
  controller.createShiftLog,
);
operationRoutes.get(
  '/shift-logs/:id',
  authorize('shift:read'),
  validate(operationIdParamSchema, 'params'),
  controller.getShiftLog,
);
operationRoutes.patch(
  '/shift-logs/:id',
  authorize('shift:update'),
  csrfProtection,
  validate(operationIdParamSchema, 'params'),
  validate(updateShiftLogSchema),
  controller.updateShiftLog,
);

// Generation ----------------------------------------------------------------
operationRoutes.get(
  '/generation',
  authorize('generation:read'),
  validate(listGenerationQuerySchema, 'query'),
  controller.listGeneration,
);
operationRoutes.post(
  '/generation',
  authorize('generation:create'),
  csrfProtection,
  validate(createGenerationSchema),
  controller.createGeneration,
);
operationRoutes.get(
  '/generation/:id',
  authorize('generation:read'),
  validate(operationIdParamSchema, 'params'),
  controller.getGeneration,
);
operationRoutes.post(
  '/generation/:id/verify',
  authorize('generation:verify'),
  csrfProtection,
  validate(operationIdParamSchema, 'params'),
  validate(verifyGenerationSchema),
  controller.verifyGeneration,
);

// Outages -------------------------------------------------------------------
operationRoutes.get(
  '/outages',
  authorize('outage:read'),
  validate(listOutagesQuerySchema, 'query'),
  controller.listOutages,
);
operationRoutes.post(
  '/outages',
  authorize('outage:create'),
  csrfProtection,
  validate(createOutageSchema),
  controller.createOutage,
);
operationRoutes.get(
  '/outages/:id',
  authorize('outage:read'),
  validate(operationIdParamSchema, 'params'),
  controller.getOutage,
);
operationRoutes.patch(
  '/outages/:id',
  authorize('outage:update'),
  csrfProtection,
  validate(operationIdParamSchema, 'params'),
  validate(updateOutageSchema),
  controller.updateOutage,
);

// Operational events --------------------------------------------------------
operationRoutes.get(
  '/operational-events',
  authorize('operation:read'),
  validate(listOperationalEventsQuerySchema, 'query'),
  controller.listOperationalEvents,
);
operationRoutes.post(
  '/operational-events',
  authorize('operation:create'),
  csrfProtection,
  validate(createOperationalEventSchema),
  controller.createOperationalEvent,
);
operationRoutes.get(
  '/operational-events/:id',
  authorize('operation:read'),
  validate(operationIdParamSchema, 'params'),
  controller.getOperationalEvent,
);
operationRoutes.patch(
  '/operational-events/:id',
  authorize('operation:update'),
  csrfProtection,
  validate(operationIdParamSchema, 'params'),
  validate(updateOperationalEventSchema),
  controller.updateOperationalEvent,
);

// Unit status ---------------------------------------------------------------
operationRoutes.get(
  '/unit-status-events',
  authorize('unit:read'),
  validate(listUnitStatusEventsQuerySchema, 'query'),
  controller.listUnitStatusEvents,
);
operationRoutes.post(
  '/unit-status-events',
  authorize('unit:update'),
  csrfProtection,
  validate(createUnitStatusEventSchema),
  controller.createUnitStatusEvent,
);
