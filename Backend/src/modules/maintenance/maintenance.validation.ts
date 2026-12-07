import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination.ts';

export const maintenanceIdParamSchema = z.object({ id: z.string().uuid() });
export const workOrderTaskParamSchema = z.object({
  id: z.string().uuid(),
  taskId: z.string().uuid(),
});

export const maintenanceTypeEnum = z.enum([
  'PREVENTIVE',
  'CORRECTIVE',
  'BREAKDOWN',
  'PREDICTIVE',
  'INSPECTION',
]);

export const workOrderStatusEnum = z.enum([
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'REJECTED',
  'IN_PROGRESS',
  'ON_HOLD',
  'PENDING_VERIFICATION',
  'CLOSED',
  'CANCELLED',
  'REOPENED',
]);

export const priorityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL', 'EMERGENCY']);
export const severityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

const dateRange = {
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
};

export const listWorkOrdersQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  unitId: z.string().uuid().optional(),
  equipmentId: z.string().uuid().optional(),
  status: workOrderStatusEnum.optional(),
  type: maintenanceTypeEnum.optional(),
  priority: priorityEnum.optional(),
  assignedToId: z.string().uuid().optional(),
  search: z.string().trim().max(200).optional(),
  ...dateRange,
});

export const createWorkOrderSchema = z.object({
  plantId: z.string().uuid(),
  unitId: z.string().uuid().optional(),
  equipmentId: z.string().uuid().optional(),
  maintenancePlanId: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(8000),
  type: maintenanceTypeEnum,
  priority: priorityEnum.default('MEDIUM'),
  plannedStart: z.coerce.date().optional(),
  plannedEnd: z.coerce.date().optional(),
  estimatedCost: z.number().nonnegative().optional(),
  safetyNotes: z.string().trim().max(4000).optional(),
  submitForApproval: z.boolean().default(false),
  tasks: z
    .array(
      z.object({
        description: z.string().trim().min(1).max(500),
        estimatedHours: z.number().nonnegative().optional(),
      }),
    )
    .max(100)
    .optional(),
  checklist: z.array(z.string().trim().min(1).max(300)).max(100).optional(),
});

export const updateWorkOrderSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().min(1).max(8000).optional(),
    type: maintenanceTypeEnum.optional(),
    priority: priorityEnum.optional(),
    unitId: z.string().uuid().nullable().optional(),
    equipmentId: z.string().uuid().nullable().optional(),
    plannedStart: z.coerce.date().nullable().optional(),
    plannedEnd: z.coerce.date().nullable().optional(),
    estimatedCost: z.number().nonnegative().nullable().optional(),
    actualCost: z.number().nonnegative().nullable().optional(),
    downtimeMinutes: z.number().int().nonnegative().nullable().optional(),
    safetyNotes: z.string().trim().max(4000).nullable().optional(),
    completionNotes: z.string().trim().max(8000).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const approveWorkOrderSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  comment: z.string().trim().max(2000).optional(),
});

export const assignWorkOrderSchema = z.object({
  assignedToId: z.string().uuid(),
  role: z.string().trim().max(60).default('TECHNICIAN'),
  comment: z.string().trim().max(2000).optional(),
});

export const transitionWorkOrderSchema = z.object({
  comment: z.string().trim().max(2000).optional(),
  completionNotes: z.string().trim().max(8000).optional(),
  actualCost: z.number().nonnegative().optional(),
  downtimeMinutes: z.number().int().nonnegative().optional(),
});

export const addWorkOrderCommentSchema = z.object({
  body: z.string().trim().min(1).max(4000),
});

export const completeTaskSchema = z.object({
  isCompleted: z.boolean().default(true),
});

export const listMaintenancePlansQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  equipmentId: z.string().uuid().optional(),
  type: maintenanceTypeEnum.optional(),
  isActive: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(200).optional(),
});

export const createMaintenancePlanSchema = z.object({
  equipmentId: z.string().uuid(),
  code: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(200),
  type: maintenanceTypeEnum,
  frequencyDays: z.number().int().positive().optional(),
  lastPerformedAt: z.coerce.date().optional(),
  nextDueAt: z.coerce.date().optional(),
  isActive: z.boolean().default(true),
  tasks: z
    .array(
      z.object({
        description: z.string().trim().min(1).max(500),
        estimatedHours: z.number().nonnegative().optional(),
      }),
    )
    .max(100)
    .optional(),
});

export const updateMaintenancePlanSchema = z
  .object({
    code: z.string().trim().min(1).max(40).optional(),
    name: z.string().trim().min(1).max(200).optional(),
    type: maintenanceTypeEnum.optional(),
    frequencyDays: z.number().int().positive().nullable().optional(),
    lastPerformedAt: z.coerce.date().nullable().optional(),
    nextDueAt: z.coerce.date().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const listFailuresQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  equipmentId: z.string().uuid().optional(),
  severity: severityEnum.optional(),
  status: z.string().trim().max(40).optional(),
  ...dateRange,
});

export const createFailureSchema = z.object({
  equipmentId: z.string().uuid(),
  workOrderId: z.string().uuid().optional(),
  occurredAt: z.coerce.date(),
  description: z.string().trim().min(1).max(4000),
  severity: severityEnum,
  rootCause: z.string().trim().max(4000).optional(),
  correctiveAction: z.string().trim().max(4000).optional(),
});

export const updateFailureSchema = z
  .object({
    description: z.string().trim().min(1).max(4000).optional(),
    severity: severityEnum.optional(),
    rootCause: z.string().trim().max(4000).nullable().optional(),
    correctiveAction: z.string().trim().max(4000).nullable().optional(),
    status: z.string().trim().max(40).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const listInspectionsQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  equipmentId: z.string().uuid().optional(),
  status: z.string().trim().max(40).optional(),
  ...dateRange,
});

export const createInspectionSchema = z.object({
  equipmentId: z.string().uuid(),
  workOrderId: z.string().uuid().optional(),
  type: z.string().trim().min(1).max(80),
  scheduledAt: z.coerce.date(),
  status: z.string().trim().max(40).default('SCHEDULED'),
  notes: z.string().trim().max(4000).optional(),
  findings: z
    .array(
      z.object({
        description: z.string().trim().min(1).max(2000),
        severity: severityEnum,
        actionRequired: z.string().trim().max(2000).optional(),
      }),
    )
    .max(100)
    .optional(),
});

export const updateInspectionSchema = z
  .object({
    completedAt: z.coerce.date().nullable().optional(),
    status: z.string().trim().max(40).optional(),
    notes: z.string().trim().max(4000).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export type CreateWorkOrderInput = z.infer<typeof createWorkOrderSchema>;
export type UpdateWorkOrderInput = z.infer<typeof updateWorkOrderSchema>;
export type ListWorkOrdersQuery = z.infer<typeof listWorkOrdersQuerySchema>;
export type CreateMaintenancePlanInput = z.infer<typeof createMaintenancePlanSchema>;
export type UpdateMaintenancePlanInput = z.infer<typeof updateMaintenancePlanSchema>;
export type ListMaintenancePlansQuery = z.infer<typeof listMaintenancePlansQuerySchema>;
export type CreateFailureInput = z.infer<typeof createFailureSchema>;
export type UpdateFailureInput = z.infer<typeof updateFailureSchema>;
export type ListFailuresQuery = z.infer<typeof listFailuresQuerySchema>;
export type CreateInspectionInput = z.infer<typeof createInspectionSchema>;
export type UpdateInspectionInput = z.infer<typeof updateInspectionSchema>;
export type ListInspectionsQuery = z.infer<typeof listInspectionsQuerySchema>;
