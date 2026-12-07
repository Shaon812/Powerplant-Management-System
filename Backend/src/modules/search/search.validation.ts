import { z } from 'zod';

export const searchQuerySchema = z.object({
  q: z.string().trim().min(2).max(100),
  types: z.string().trim().max(300).optional(),
  limit: z.coerce.number().int().min(1).max(20).default(5),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;
