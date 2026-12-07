import { z } from 'zod';

export const departmentIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const listDepartmentsQuerySchema = z.object({
  plantId: z.string().uuid().optional(),
  search: z.string().trim().min(1).max(100).optional(),
});

export const createDepartmentSchema = z.object({
  code: z.string().trim().min(1).max(30),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
  plantId: z.string().uuid().optional(),
});

export const updateDepartmentSchema = z
  .object({
    code: z.string().trim().min(1).max(30).optional(),
    name: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(500).nullable().optional(),
    plantId: z.string().uuid().nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;
export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>;
export type ListDepartmentsQuery = z.infer<typeof listDepartmentsQuerySchema>;
