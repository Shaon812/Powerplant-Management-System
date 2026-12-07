import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination.ts';

export const notificationIdParamSchema = z.object({ id: z.string().uuid() });

export const listNotificationsQuerySchema = paginationSchema.extend({
  unreadOnly: z.enum(['true', 'false']).optional(),
  type: z.string().trim().max(80).optional(),
});

export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;
