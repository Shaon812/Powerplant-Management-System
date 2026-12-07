import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination.ts';

export const operationIdParamSchema = z.object({ id: z.string().uuid() });

export const unitStatusEnum = z.enum([
  'RUNNING',
  'STANDBY',
  'SHUTDOWN',
  'MAINTENANCE',
  'FORCED_OUTAGE',
  'PLANNED_OUTAGE',
]);

const dateRange = {
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
};

const plantListBase = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  ...dateRange,
});

export const listShiftDefinitionsQuerySchema = z.object({
  plantId: z.string().uuid().optional(),
});

export const createShiftDefinitionSchema = z.object({
  plantId: z.string().uuid(),
  code: z.string().trim().min(1).max(20),
  name: z.string().trim().min(1).max(80),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Expected HH:MM'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Expected HH:MM'),
  isActive: z.boolean().default(true),
});

export const updateShiftDefinitionSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    startTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    endTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const listShiftAssignmentsQuerySchema = plantListBase.extend({
  userId: z.string().uuid().optional(),
  shiftDefinitionId: z.string().uuid().optional(),
  status: z.enum(['ASSIGNED', 'CONFIRMED', 'ABSENT', 'COMPLETED']).optional(),
});

export const createShiftAssignmentSchema = z.object({
  plantId: z.string().uuid(),
  shiftDefinitionId: z.string().uuid(),
  userId: z.string().uuid(),
  date: z.coerce.date(),
  notes: z.string().trim().max(500).optional(),
});

export const updateShiftAssignmentSchema = z
  .object({
    status: z.enum(['ASSIGNED', 'CONFIRMED', 'ABSENT', 'COMPLETED']).optional(),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const listShiftLogsQuerySchema = plantListBase.extend({
  unitId: z.string().uuid().optional(),
  shiftDefinitionId: z.string().uuid().optional(),
});

export const createShiftLogSchema = z.object({
  plantId: z.string().uuid(),
  shiftDefinitionId: z.string().uuid(),
  unitId: z.string().uuid().optional(),
  shiftDate: z.coerce.date(),
  operatorId: z.string().uuid().optional(),
  summary: z.string().trim().min(1).max(4000),
  handoverNotes: z.string().trim().max(4000).optional(),
  unresolvedIssues: z.string().trim().max(4000).optional(),
});

export const updateShiftLogSchema = z
  .object({
    summary: z.string().trim().min(1).max(4000).optional(),
    handoverNotes: z.string().trim().max(4000).nullable().optional(),
    unresolvedIssues: z.string().trim().max(4000).nullable().optional(),
    operatorId: z.string().uuid().nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const listGenerationQuerySchema = plantListBase.extend({
  unitId: z.string().uuid().optional(),
  verified: z.enum(['true', 'false']).optional(),
});

export const createGenerationSchema = z
  .object({
    plantId: z.string().uuid(),
    unitId: z.string().uuid(),
    shiftLogId: z.string().uuid().optional(),
    intervalStart: z.coerce.date(),
    intervalEnd: z.coerce.date(),
    grossMwh: z.number().nonnegative(),
    netMwh: z.number().nonnegative(),
    source: z.enum(['MANUAL', 'SCADA', 'ESTIMATED']).default('MANUAL'),
    notes: z.string().trim().max(2000).optional(),
  })
  .refine((value) => value.intervalEnd > value.intervalStart, {
    message: 'intervalEnd must be after intervalStart',
    path: ['intervalEnd'],
  });

export const verifyGenerationSchema = z.object({
  notes: z.string().trim().max(2000).optional(),
});

export const outageTypeEnum = z.enum(['PLANNED', 'FORCED', 'EMERGENCY']);
export const outageStatusEnum = z.enum(['OPEN', 'ONGOING', 'RESOLVED', 'CANCELLED']);

export const listOutagesQuerySchema = plantListBase.extend({
  unitId: z.string().uuid().optional(),
  type: outageTypeEnum.optional(),
  status: outageStatusEnum.optional(),
});

export const createOutageSchema = z.object({
  plantId: z.string().uuid(),
  unitId: z.string().uuid(),
  type: outageTypeEnum,
  reason: z.string().trim().min(1).max(2000),
  plannedStart: z.coerce.date(),
  plannedEnd: z.coerce.date().optional(),
  actualStart: z.coerce.date().optional(),
});

export const updateOutageSchema = z
  .object({
    reason: z.string().trim().min(1).max(2000).optional(),
    plannedStart: z.coerce.date().optional(),
    plannedEnd: z.coerce.date().nullable().optional(),
    actualStart: z.coerce.date().nullable().optional(),
    actualEnd: z.coerce.date().nullable().optional(),
    status: outageStatusEnum.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const severityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

export const listOperationalEventsQuerySchema = plantListBase.extend({
  unitId: z.string().uuid().optional(),
  severity: severityEnum.optional(),
  resolved: z.enum(['true', 'false']).optional(),
});

export const createOperationalEventSchema = z.object({
  plantId: z.string().uuid(),
  unitId: z.string().uuid().optional(),
  type: z.string().trim().min(1).max(80),
  severity: severityEnum,
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(4000),
  occurredAt: z.coerce.date(),
});

export const updateOperationalEventSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().min(1).max(4000).optional(),
    severity: severityEnum.optional(),
    resolvedAt: z.coerce.date().nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const listUnitStatusEventsQuerySchema = paginationSchema.extend({
  unitId: z.string().uuid().optional(),
  plantId: z.string().uuid().optional(),
  ...dateRange,
});

export const createUnitStatusEventSchema = z.object({
  unitId: z.string().uuid(),
  status: unitStatusEnum,
  reason: z.string().trim().max(1000).optional(),
  startedAt: z.coerce.date().optional(),
});

export type CreateShiftDefinitionInput = z.infer<typeof createShiftDefinitionSchema>;
export type UpdateShiftDefinitionInput = z.infer<typeof updateShiftDefinitionSchema>;
export type CreateShiftAssignmentInput = z.infer<typeof createShiftAssignmentSchema>;
export type UpdateShiftAssignmentInput = z.infer<typeof updateShiftAssignmentSchema>;
export type CreateShiftLogInput = z.infer<typeof createShiftLogSchema>;
export type UpdateShiftLogInput = z.infer<typeof updateShiftLogSchema>;
export type CreateGenerationInput = z.infer<typeof createGenerationSchema>;
export type VerifyGenerationInput = z.infer<typeof verifyGenerationSchema>;
export type CreateOutageInput = z.infer<typeof createOutageSchema>;
export type UpdateOutageInput = z.infer<typeof updateOutageSchema>;
export type CreateOperationalEventInput = z.infer<typeof createOperationalEventSchema>;
export type UpdateOperationalEventInput = z.infer<typeof updateOperationalEventSchema>;
export type CreateUnitStatusEventInput = z.infer<typeof createUnitStatusEventSchema>;
