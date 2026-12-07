import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './workflows.controller.ts';
import {
  actOnWorkflowSchema,
  createWorkflowDefinitionSchema,
  listWorkflowDefinitionsQuerySchema,
  listWorkflowsQuerySchema,
  startWorkflowSchema,
  updateWorkflowDefinitionSchema,
  workflowDefinitionIdParamSchema,
  workflowIdParamSchema,
} from './workflows.validation.ts';

export const workflowRoutes = Router();

workflowRoutes.use(authenticate);

// Definitions ---------------------------------------------------------------
workflowRoutes.get(
  '/workflow-definitions',
  authorize('workflow:read'),
  validate(listWorkflowDefinitionsQuerySchema, 'query'),
  controller.listDefinitions,
);
workflowRoutes.post(
  '/workflow-definitions',
  authorize('settings:update'),
  csrfProtection,
  validate(createWorkflowDefinitionSchema),
  controller.createDefinition,
);
workflowRoutes.get(
  '/workflow-definitions/:id',
  authorize('workflow:read'),
  validate(workflowDefinitionIdParamSchema, 'params'),
  controller.getDefinition,
);
workflowRoutes.patch(
  '/workflow-definitions/:id',
  authorize('settings:update'),
  csrfProtection,
  validate(workflowDefinitionIdParamSchema, 'params'),
  validate(updateWorkflowDefinitionSchema),
  controller.updateDefinition,
);

// Instances -----------------------------------------------------------------
workflowRoutes.get(
  '/workflows',
  authorize('workflow:read'),
  validate(listWorkflowsQuerySchema, 'query'),
  controller.listWorkflows,
);
workflowRoutes.post(
  '/workflows',
  authorize('workflow:approve'),
  csrfProtection,
  validate(startWorkflowSchema),
  controller.startWorkflow,
);
workflowRoutes.get(
  '/workflows/:id',
  authorize('workflow:read'),
  validate(workflowIdParamSchema, 'params'),
  controller.getWorkflow,
);
workflowRoutes.post(
  '/workflows/:id/decision',
  authorize('workflow:approve'),
  csrfProtection,
  validate(workflowIdParamSchema, 'params'),
  validate(actOnWorkflowSchema),
  controller.actOnWorkflow,
);
workflowRoutes.post(
  '/workflows/:id/cancel',
  authorize('workflow:approve'),
  csrfProtection,
  validate(workflowIdParamSchema, 'params'),
  controller.cancelWorkflow,
);
