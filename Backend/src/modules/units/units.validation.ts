import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination.ts';

export const unitIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const listUnitsQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  status: z
    .enum(['RUNNING', 'STANDBY', 'SHUTDOWN', 'MAINTENANCE', 'FORCED_OUTAGE', 'PLANNED_OUTAGE'])
    .optional(),
  search: z.string().trim().min(1).max(100).optional(),
  sort: z.string().trim().max(40).optional(),
});

export const createUnitSchema = z.object({
  plantId: z.string().uuid(),
  code: z.string().trim().min(1).max(30),
  name: z.string().trim().min(1).max(150),
  capacityMw: z.number().positive().max(1_000_000),
  status: z
    .enum(['RUNNING', 'STANDBY', 'SHUTDOWN', 'MAINTENANCE', 'FORCED_OUTAGE', 'PLANNED_OUTAGE'])
    .default('SHUTDOWN'),
  commissionedAt: z.coerce.date().optional(),
  description: z.string().trim().max(2000).optional(),
});

export const updateUnitSchema = z
  .object({
    code: z.string().trim().min(1).max(30).optional(),
    name: z.string().trim().min(1).max(150).optional(),
    capacityMw: z.number().positive().max(1_000_000).optional(),
    status: z
      .enum(['RUNNING', 'STANDBY', 'SHUTDOWN', 'MAINTENANCE', 'FORCED_OUTAGE', 'PLANNED_OUTAGE'])
      .optional(),
    commissionedAt: z.coerce.date().nullable().optional(),
    description: z.string().trim().max(2000).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export type ListUnitsQuery = z.infer<typeof listUnitsQuerySchema>;
export type CreateUnitInput = z.infer<typeof createUnitSchema>;
export type UpdateUnitInput = z.infer<typeof updateUnitSchema>;
