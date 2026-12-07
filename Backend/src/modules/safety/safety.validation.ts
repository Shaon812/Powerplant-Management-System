import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination.ts';

export const safetyIdParamSchema = z.object({ id: z.string().uuid() });

const dateRange = {
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
};

export const severityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
export const riskLevelEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'EXTREME']);
export const incidentTypeEnum = z.enum([
  'INJURY',
  'NEAR_MISS',
  'PROPERTY_DAMAGE',
  'ENVIRONMENTAL',
  'FIRE',
  'CHEMICAL',
  'ELECTRICAL',
  'OTHER',
]);
export const correctActionStatusEnum = z.enum([
  'OPEN',
  'IN_PROGRESS',
  'COMPLETED',
  'VERIFIED',
  'CANCELLED',
]);
export const permitTypeEnum = z.enum([
  'ELECTRICAL',
  'MECHANICAL',
  'CONFINED_SPACE',
  'HOT_WORK',
  'WORK_AT_HEIGHT',
  'GENERAL',
]);
export const permitStatusEnum = z.enum([
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'REJECTED',
  'ACTIVE',
  'CLOSED',
  'EXPIRED',
  'CANCELLED',
]);

// Incidents -----------------------------------------------------------------
export const listIncidentsQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  unitId: z.string().uuid().optional(),
  type: incidentTypeEnum.optional(),
  severity: severityEnum.optional(),
  status: z.string().trim().max(40).optional(),
  search: z.string().trim().max(200).optional(),
  sort: z.string().trim().max(60).optional(),
  ...dateRange,
});

export const createIncidentSchema = z.object({
  plantId: z.string().uuid(),
  unitId: z.string().uuid().optional(),
  type: incidentTypeEnum,
  severity: severityEnum,
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(4000),
  occurredAt: z.coerce.date(),
  location: z.string().trim().max(300).optional(),
});

export const updateIncidentSchema = z
  .object({
    unitId: z.string().uuid().nullable().optional(),
    type: incidentTypeEnum.optional(),
    severity: severityEnum.optional(),
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().min(1).max(4000).optional(),
    location: z.string().trim().max(300).nullable().optional(),
    status: z.string().trim().max(40).optional(),
    rootCause: z.string().trim().max(4000).nullable().optional(),
    investigationNotes: z.string().trim().max(4000).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const closeIncidentSchema = z.object({
  rootCause: z.string().trim().min(1).max(4000),
  investigationNotes: z.string().trim().max(4000).optional(),
});

// Hazards -------------------------------------------------------------------
export const listHazardsQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  riskLevel: riskLevelEnum.optional(),
  status: z.string().trim().max(40).optional(),
  search: z.string().trim().max(200).optional(),
});

export const createHazardSchema = z.object({
  plantId: z.string().uuid(),
  unitId: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(4000),
  riskLevel: riskLevelEnum,
});

export const updateHazardSchema = z
  .object({
    unitId: z.string().uuid().nullable().optional(),
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().min(1).max(4000).optional(),
    riskLevel: riskLevelEnum.optional(),
    status: z.string().trim().max(40).optional(),
    mitigation: z.string().trim().max(4000).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const closeHazardSchema = z.object({
  mitigation: z.string().trim().min(1).max(4000),
});

// Risk assessments ----------------------------------------------------------
export const listRiskAssessmentsQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  hazardId: z.string().uuid().optional(),
  ...dateRange,
});

export const createRiskAssessmentSchema = z.object({
  plantId: z.string().uuid(),
  hazardId: z.string().uuid().optional(),
  activity: z.string().trim().min(1).max(300),
  likelihood: z.number().int().min(1).max(5),
  severity: z.number().int().min(1).max(5),
  controls: z.string().trim().min(1).max(4000),
  reviewAt: z.coerce.date().optional(),
});

// Safety inspections --------------------------------------------------------
export const listInspectionQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  status: z.string().trim().max(40).optional(),
  ...dateRange,
});

export const createSafetyInspectionSchema = z.object({
  plantId: z.string().uuid(),
  area: z.string().trim().min(1).max(200),
  scheduledAt: z.coerce.date(),
  checklist: z.unknown().optional(),
});

export const completeSafetyInspectionSchema = z.object({
  findings: z.string().trim().min(1).max(4000),
  checklist: z.unknown().optional(),
});

// Corrective actions --------------------------------------------------------
export const listCorrectiveActionsQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  incidentId: z.string().uuid().optional(),
  hazardId: z.string().uuid().optional(),
  status: correctActionStatusEnum.optional(),
  dueBefore: z.coerce.date().optional(),
});

export const createCorrectiveActionSchema = z
  .object({
    incidentId: z.string().uuid().optional(),
    hazardId: z.string().uuid().optional(),
    description: z.string().trim().min(1).max(4000),
    assignedToId: z.string().uuid().optional(),
    dueAt: z.coerce.date().optional(),
  })
  .refine((value) => Boolean(value.incidentId) || Boolean(value.hazardId), {
    message: 'Either incidentId or hazardId is required',
  });

export const updateCorrectiveActionSchema = z
  .object({
    description: z.string().trim().min(1).max(4000).optional(),
    assignedToId: z.string().uuid().nullable().optional(),
    dueAt: z.coerce.date().nullable().optional(),
    status: correctActionStatusEnum.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const verifyCorrectiveActionSchema = z.object({
  status: z.enum(['VERIFIED', 'CANCELLED']),
});

// Permits to work -----------------------------------------------------------
export const listPermitsQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  unitId: z.string().uuid().optional(),
  workOrderId: z.string().uuid().optional(),
  type: permitTypeEnum.optional(),
  status: permitStatusEnum.optional(),
  ...dateRange,
});

export const createPermitSchema = z.object({
  plantId: z.string().uuid(),
  unitId: z.string().uuid().optional(),
  workOrderId: z.string().uuid().optional(),
  type: permitTypeEnum,
  description: z.string().trim().min(1).max(4000),
  validFrom: z.coerce.date(),
  validTo: z.coerce.date(),
  safetyPrecautions: z.string().trim().max(4000).optional(),
  submit: z.boolean().default(false),
});

export const decidePermitSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  comment: z.string().trim().max(2000).optional(),
});

export const permitActionSchema = z.object({
  comment: z.string().trim().max(2000).optional(),
});

export type ListIncidentsQuery = z.infer<typeof listIncidentsQuerySchema>;
export type CreateIncidentInput = z.infer<typeof createIncidentSchema>;
export type UpdateIncidentInput = z.infer<typeof updateIncidentSchema>;
export type ListHazardsQuery = z.infer<typeof listHazardsQuerySchema>;
export type CreateHazardInput = z.infer<typeof createHazardSchema>;
export type UpdateHazardInput = z.infer<typeof updateHazardSchema>;
export type ListRiskAssessmentsQuery = z.infer<typeof listRiskAssessmentsQuerySchema>;
export type CreateRiskAssessmentInput = z.infer<typeof createRiskAssessmentSchema>;
export type ListInspectionQuery = z.infer<typeof listInspectionQuerySchema>;
export type CreateSafetyInspectionInput = z.infer<typeof createSafetyInspectionSchema>;
export type ListCorrectiveActionsQuery = z.infer<typeof listCorrectiveActionsQuerySchema>;
export type CreateCorrectiveActionInput = z.infer<typeof createCorrectiveActionSchema>;
export type UpdateCorrectiveActionInput = z.infer<typeof updateCorrectiveActionSchema>;
export type ListPermitsQuery = z.infer<typeof listPermitsQuerySchema>;
export type CreatePermitInput = z.infer<typeof createPermitSchema>;
