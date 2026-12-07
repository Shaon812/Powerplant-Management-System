import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination.ts';

export const plantIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const listPlantsQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).max(100).optional(),
  type: z
    .enum([
      'THERMAL',
      'HYDRO',
      'GAS',
      'COAL',
      'NUCLEAR',
      'SOLAR',
      'WIND',
      'DIESEL',
      'COMBINED_CYCLE',
      'OTHER',
    ])
    .optional(),
  status: z.enum(['ACTIVE', 'CONSTRUCTION', 'DECOMMISSIONED', 'SUSPENDED']).optional(),
  sort: z.string().trim().max(40).optional(),
});

export const createPlantSchema = z.object({
  code: z.string().trim().min(1).max(30),
  name: z.string().trim().min(1).max(150),
  type: z.enum([
    'THERMAL',
    'HYDRO',
    'GAS',
    'COAL',
    'NUCLEAR',
    'SOLAR',
    'WIND',
    'DIESEL',
    'COMBINED_CYCLE',
    'OTHER',
  ]),
  status: z.enum(['ACTIVE', 'CONSTRUCTION', 'DECOMMISSIONED', 'SUSPENDED']).default('ACTIVE'),
  location: z.string().trim().max(200).optional(),
  country: z.string().trim().max(80).optional(),
  timezone: z.string().trim().max(60).default('UTC'),
  installedCapacityMw: z.number().nonnegative().max(1_000_000),
  commissionedAt: z.coerce.date().optional(),
  description: z.string().trim().max(2000).optional(),
});

export const updatePlantSchema = z
  .object({
    code: z.string().trim().min(1).max(30).optional(),
    name: z.string().trim().min(1).max(150).optional(),
    type: z
      .enum([
        'THERMAL',
        'HYDRO',
        'GAS',
        'COAL',
        'NUCLEAR',
        'SOLAR',
        'WIND',
        'DIESEL',
        'COMBINED_CYCLE',
        'OTHER',
      ])
      .optional(),
    status: z.enum(['ACTIVE', 'CONSTRUCTION', 'DECOMMISSIONED', 'SUSPENDED']).optional(),
    location: z.string().trim().max(200).nullable().optional(),
    country: z.string().trim().max(80).nullable().optional(),
    timezone: z.string().trim().max(60).optional(),
    installedCapacityMw: z.number().nonnegative().max(1_000_000).optional(),
    commissionedAt: z.coerce.date().nullable().optional(),
    description: z.string().trim().max(2000).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export type ListPlantsQuery = z.infer<typeof listPlantsQuerySchema>;
export type CreatePlantInput = z.infer<typeof createPlantSchema>;
export type UpdatePlantInput = z.infer<typeof updatePlantSchema>;
