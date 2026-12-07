import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination.ts';
import { passwordSchema } from '../auth/auth.validation.ts';

export const userIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const listUsersQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).max(100).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'LOCKED']).optional(),
  role: z.string().trim().min(1).optional(),
  departmentId: z.string().uuid().optional(),
  plantId: z.string().uuid().optional(),
});

export const createUserSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase()),
  password: passwordSchema,
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(30).optional(),
  employeeNo: z.string().trim().max(50).optional(),
  departmentId: z.string().uuid().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'LOCKED']).default('ACTIVE'),
  roleCodes: z.array(z.string().trim().min(1)).min(1),
  plantIds: z.array(z.string().uuid()).default([]),
  mustChangePassword: z.boolean().default(true),
});

export const updateUserSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email()
      .transform((value) => value.toLowerCase())
      .optional(),
    firstName: z.string().trim().min(1).max(100).optional(),
    lastName: z.string().trim().min(1).max(100).optional(),
    phone: z.string().trim().max(30).nullable().optional(),
    employeeNo: z.string().trim().max(50).nullable().optional(),
    departmentId: z.string().uuid().nullable().optional(),
    status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'LOCKED']).optional(),
    mustChangePassword: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export const setRolesSchema = z.object({
  roleCodes: z.array(z.string().trim().min(1)).min(1),
});

export const setPlantsSchema = z.object({
  plantIds: z.array(z.string().uuid()),
});

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type SetRolesInput = z.infer<typeof setRolesSchema>;
export type SetPlantsInput = z.infer<typeof setPlantsSchema>;
