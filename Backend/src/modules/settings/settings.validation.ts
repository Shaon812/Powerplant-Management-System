import { z } from 'zod';

export const settingKeyParamSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Key may contain letters, digits, dot, underscore and hyphen only'),
});

export const listSettingsQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
});

export const upsertSettingSchema = z.object({
  value: z.unknown(),
  description: z.string().trim().max(500).optional(),
});
