import { z } from 'zod';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../config/constants.ts';
import type { PaginationMeta } from './response.ts';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

export function getPagination(input: PaginationInput): {
  skip: number;
  take: number;
  page: number;
  limit: number;
} {
  return {
    skip: (input.page - 1) * input.limit,
    take: input.limit,
    page: input.page,
    limit: input.limit,
  };
}

export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrevious: page > 1,
  };
}

export function sortOrder(sort?: string): 'asc' | 'desc' {
  return sort?.startsWith('-') ? 'desc' : 'asc';
}

export function sortField(sort: string | undefined, allowed: string[], fallback: string): string {
  const field = sort?.replace(/^-/, '');
  return field && allowed.includes(field) ? field : fallback;
}
