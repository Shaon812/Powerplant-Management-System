import { z } from 'zod';

export const roleIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const updateRolePermissionsSchema = z.object({
  permissionKeys: z.array(z.string().trim().min(1)).max(500),
});

export type UpdateRolePermissionsInput = z.infer<typeof updateRolePermissionsSchema>;
