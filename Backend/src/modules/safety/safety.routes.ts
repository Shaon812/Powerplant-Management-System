import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './safety.controller.ts';
import {
  closeHazardSchema,
  closeIncidentSchema,
  completeSafetyInspectionSchema,
  createCorrectiveActionSchema,
  createHazardSchema,
  createIncidentSchema,
  createPermitSchema,
  createRiskAssessmentSchema,
  createSafetyInspectionSchema,
  decidePermitSchema,
  listCorrectiveActionsQuerySchema,
  listHazardsQuerySchema,
  listIncidentsQuerySchema,
  listInspectionQuerySchema,
  listPermitsQuerySchema,
  listRiskAssessmentsQuerySchema,
  permitActionSchema,
  safetyIdParamSchema,
  updateCorrectiveActionSchema,
  updateHazardSchema,
  updateIncidentSchema,
  verifyCorrectiveActionSchema,
} from './safety.validation.ts';

export const safetyRoutes = Router();

safetyRoutes.use(authenticate);

// Incidents -----------------------------------------------------------------
safetyRoutes.get(
  '/safety-incidents',
  authorize('safety:read'),
  validate(listIncidentsQuerySchema, 'query'),
  controller.listIncidents,
);
safetyRoutes.post(
  '/safety-incidents',
  authorize('safety:create'),
  csrfProtection,
  validate(createIncidentSchema),
  controller.createIncident,
);
safetyRoutes.get(
  '/safety-incidents/:id',
  authorize('safety:read'),
  validate(safetyIdParamSchema, 'params'),
  controller.getIncident,
);
safetyRoutes.patch(
  '/safety-incidents/:id',
  authorize('safety:update'),
  csrfProtection,
  validate(safetyIdParamSchema, 'params'),
  validate(updateIncidentSchema),
  controller.updateIncident,
);
safetyRoutes.post(
  '/safety-incidents/:id/close',
  authorize('safety:approve'),
  csrfProtection,
  validate(safetyIdParamSchema, 'params'),
  validate(closeIncidentSchema),
  controller.closeIncident,
);

// Hazards -------------------------------------------------------------------
safetyRoutes.get(
  '/hazards',
  authorize('safety:read'),
  validate(listHazardsQuerySchema, 'query'),
  controller.listHazards,
);
safetyRoutes.post(
  '/hazards',
  authorize('safety:create'),
  csrfProtection,
  validate(createHazardSchema),
  controller.createHazard,
);
safetyRoutes.get(
  '/hazards/:id',
  authorize('safety:read'),
  validate(safetyIdParamSchema, 'params'),
  controller.getHazard,
);
safetyRoutes.patch(
  '/hazards/:id',
  authorize('safety:update'),
  csrfProtection,
  validate(safetyIdParamSchema, 'params'),
  validate(updateHazardSchema),
  controller.updateHazard,
);
safetyRoutes.post(
  '/hazards/:id/close',
  authorize('safety:approve'),
  csrfProtection,
  validate(safetyIdParamSchema, 'params'),
  validate(closeHazardSchema),
  controller.closeHazard,
);

// Risk assessments ----------------------------------------------------------
safetyRoutes.get(
  '/risk-assessments',
  authorize('safety:read'),
  validate(listRiskAssessmentsQuerySchema, 'query'),
  controller.listRiskAssessments,
);
safetyRoutes.post(
  '/risk-assessments',
  authorize('safety:create'),
  csrfProtection,
  validate(createRiskAssessmentSchema),
  controller.createRiskAssessment,
);

// Safety inspections --------------------------------------------------------
safetyRoutes.get(
  '/safety-inspections',
  authorize('safety:read'),
  validate(listInspectionQuerySchema, 'query'),
  controller.listSafetyInspections,
);
safetyRoutes.post(
  '/safety-inspections',
  authorize('safety:create'),
  csrfProtection,
  validate(createSafetyInspectionSchema),
  controller.createSafetyInspection,
);
safetyRoutes.post(
  '/safety-inspections/:id/complete',
  authorize('safety:update'),
  csrfProtection,
  validate(safetyIdParamSchema, 'params'),
  validate(completeSafetyInspectionSchema),
  controller.completeSafetyInspection,
);

// Corrective actions --------------------------------------------------------
safetyRoutes.get(
  '/corrective-actions',
  authorize('safety:read'),
  validate(listCorrectiveActionsQuerySchema, 'query'),
  controller.listCorrectiveActions,
);
safetyRoutes.post(
  '/corrective-actions',
  authorize('safety:create'),
  csrfProtection,
  validate(createCorrectiveActionSchema),
  controller.createCorrectiveAction,
);
safetyRoutes.patch(
  '/corrective-actions/:id',
  authorize('safety:update'),
  csrfProtection,
  validate(safetyIdParamSchema, 'params'),
  validate(updateCorrectiveActionSchema),
  controller.updateCorrectiveAction,
);
safetyRoutes.post(
  '/corrective-actions/:id/verify',
  authorize('safety:approve'),
  csrfProtection,
  validate(safetyIdParamSchema, 'params'),
  validate(verifyCorrectiveActionSchema),
  controller.verifyCorrectiveAction,
);

// Permits to work -----------------------------------------------------------
safetyRoutes.get(
  '/permits',
  authorize('safety:read'),
  validate(listPermitsQuerySchema, 'query'),
  controller.listPermits,
);
safetyRoutes.post(
  '/permits',
  authorize('permit:create'),
  csrfProtection,
  validate(createPermitSchema),
  controller.createPermit,
);
safetyRoutes.get(
  '/permits/:id',
  authorize('safety:read'),
  validate(safetyIdParamSchema, 'params'),
  controller.getPermit,
);
safetyRoutes.post(
  '/permits/:id/submit',
  authorize('permit:create'),
  csrfProtection,
  validate(safetyIdParamSchema, 'params'),
  controller.submitPermit,
);
safetyRoutes.post(
  '/permits/:id/decision',
  authorize('permit:approve'),
  csrfProtection,
  validate(safetyIdParamSchema, 'params'),
  validate(decidePermitSchema),
  controller.decidePermit,
);
safetyRoutes.post(
  '/permits/:id/activate',
  authorize('permit:close'),
  csrfProtection,
  validate(safetyIdParamSchema, 'params'),
  controller.activatePermit,
);
safetyRoutes.post(
  '/permits/:id/close',
  authorize('permit:close'),
  csrfProtection,
  validate(safetyIdParamSchema, 'params'),
  validate(permitActionSchema),
  controller.closePermit,
);
safetyRoutes.post(
  '/permits/:id/cancel',
  authorize('permit:close'),
  csrfProtection,
  validate(safetyIdParamSchema, 'params'),
  validate(permitActionSchema),
  controller.cancelPermit,
);
