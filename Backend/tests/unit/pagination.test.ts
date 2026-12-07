import { describe, expect, it } from 'vitest';
import {
  buildPaginationMeta,
  getPagination,
  sortField,
  sortOrder,
} from '../../src/lib/pagination.ts';

describe('pagination helpers', () => {
  it('computes skip and take from page and limit', () => {
    expect(getPagination({ page: 3, limit: 20 })).toEqual({
      skip: 40,
      take: 20,
      page: 3,
      limit: 20,
    });
  });

  it('builds pagination metadata', () => {
    expect(buildPaginationMeta(45, 2, 20)).toEqual({
      page: 2,
      limit: 20,
      total: 45,
      totalPages: 3,
      hasNext: true,
      hasPrevious: true,
    });
  });

  it('never reports zero total pages', () => {
    expect(buildPaginationMeta(0, 1, 20).totalPages).toBe(1);
  });

  it('parses descending sort markers', () => {
    expect(sortOrder('-createdAt')).toBe('desc');
    expect(sortOrder('createdAt')).toBe('asc');
    expect(sortOrder(undefined)).toBe('asc');
  });

  it('rejects unknown sort fields', () => {
    expect(sortField('-passwordHash', ['name', 'createdAt'], 'name')).toBe('name');
    expect(sortField('-createdAt', ['name', 'createdAt'], 'name')).toBe('createdAt');
  });
});
