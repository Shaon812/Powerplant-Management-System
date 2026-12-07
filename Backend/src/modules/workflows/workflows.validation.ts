import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination.ts';

export const workflowIdParamSchema = z.object({ id: z.string().uuid() });
export const workflowDefinitionIdParamSchema = z.object({ id: z.string().uuid() });

export const workflowStatusEnum = z.enum([
  'PENDING',
  'IN_PROGRESS',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
  'EXPIRED',
]);

export const approvalDecisionEnum = z.enum(['APPROVED', 'REJECTED']);

export const listWorkflowDefinitionsQuerySchema = z.object({
  entityType: z.string().trim().max(80).optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

const workflowStepSchema = z.object({
  order: z.number().int().min(1),
  name: z.string().trim().min(1).max(160),
  approverRoleId: z.string().uuid().optional(),
  requiredPermission: z.string().trim().max(120).optional(),
  isFinal: z.boolean().default(false),
});

export const createWorkflowDefinitionSchema = z.object({
  code: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(160),
  entityType: z.string().trim().min(1).max(80),
  isActive: z.boolean().default(true),
  steps: z.array(workflowStepSchema).min(1).max(20),
});

export const updateWorkflowDefinitionSchema = z
  .object({
    name: z.string().trim().min(1).max(160).optional(),
    entityType: z.string().trim().min(1).max(80).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const listWorkflowsQuerySchema = paginationSchema.extend({
  entityType: z.string().trim().max(80).optional(),
  entityId: z.string().uuid().optional(),
  definitionId: z.string().uuid().optional(),
  status: workflowStatusEnum.optional(),
});

export const startWorkflowSchema = z.object({
  definitionId: z.string().uuid(),
  entityType: z.string().trim().min(1).max(80),
  entityId: z.string().uuid(),
});

export const actOnWorkflowSchema = z.object({
  decision: approvalDecisionEnum,
  comment: z.string().trim().max(2000).optional(),
});

export type ListWorkflowsQuery = z.infer<typeof listWorkflowsQuerySchema>;
export type CreateWorkflowDefinitionInput = z.infer<typeof createWorkflowDefinitionSchema>;
export type UpdateWorkflowDefinitionInput = z.infer<typeof updateWorkflowDefinitionSchema>;
export type StartWorkflowInput = z.infer<typeof startWorkflowSchema>;
