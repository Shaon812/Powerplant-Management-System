import { z } from 'zod';

export const dashboardQuerySchema = z.object({
  plantId: z.string().uuid().optional(),
});

export type DashboardQuery = z.infer<typeof dashboardQuerySchema>;
