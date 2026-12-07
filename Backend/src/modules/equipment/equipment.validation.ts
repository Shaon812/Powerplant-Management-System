import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination.ts';

export const equipmentIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const categoryIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const equipmentStatusEnum = z.enum([
  'OPERATIONAL',
  'STANDBY',
  'UNDER_MAINTENANCE',
  'FAULTY',
  'OUT_OF_SERVICE',
  'RETIRED',
]);

export const equipmentConditionEnum = z.enum(['EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'CRITICAL']);

export const criticalityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

export const listEquipmentQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  unitId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  status: equipmentStatusEnum.optional(),
  criticality: criticalityEnum.optional(),
  search: z.string().trim().min(1).max(100).optional(),
  sort: z.string().trim().max(40).optional(),
});

export const createEquipmentSchema = z.object({
  plantId: z.string().uuid(),
  unitId: z.string().uuid().optional(),
  systemId: z.string().uuid().optional(),
  categoryId: z.string().uuid(),
  code: z.string().trim().min(1).max(50),
  name: z.string().trim().min(1).max(150),
  manufacturer: z.string().trim().max(120).optional(),
  model: z.string().trim().max(120).optional(),
  serialNumber: z.string().trim().max(120).optional(),
  installedAt: z.coerce.date().optional(),
  ratedCapacity: z.number().nonnegative().optional(),
  criticality: criticalityEnum.default('MEDIUM'),
  condition: equipmentConditionEnum.default('GOOD'),
  status: equipmentStatusEnum.default('OPERATIONAL'),
  parentId: z.string().uuid().optional(),
  warrantyExpiresAt: z.coerce.date().optional(),
  specifications: z.record(z.string(), z.unknown()).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const updateEquipmentSchema = z
  .object({
    unitId: z.string().uuid().nullable().optional(),
    systemId: z.string().uuid().nullable().optional(),
    categoryId: z.string().uuid().optional(),
    code: z.string().trim().min(1).max(50).optional(),
    name: z.string().trim().min(1).max(150).optional(),
    manufacturer: z.string().trim().max(120).nullable().optional(),
    model: z.string().trim().max(120).nullable().optional(),
    serialNumber: z.string().trim().max(120).nullable().optional(),
    installedAt: z.coerce.date().nullable().optional(),
    ratedCapacity: z.number().nonnegative().nullable().optional(),
    criticality: criticalityEnum.optional(),
    condition: equipmentConditionEnum.optional(),
    status: equipmentStatusEnum.optional(),
    parentId: z.string().uuid().nullable().optional(),
    warrantyExpiresAt: z.coerce.date().nullable().optional(),
    specifications: z.record(z.string(), z.unknown()).nullable().optional(),
    notes: z.string().trim().max(2000).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export const createEquipmentCategorySchema = z.object({
  code: z.string().trim().min(1).max(50),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
  parentId: z.string().uuid().optional(),
});

export type ListEquipmentQuery = z.infer<typeof listEquipmentQuerySchema>;
export type CreateEquipmentInput = z.infer<typeof createEquipmentSchema>;
export type UpdateEquipmentInput = z.infer<typeof updateEquipmentSchema>;
export type CreateEquipmentCategoryInput = z.infer<typeof createEquipmentCategorySchema>;
