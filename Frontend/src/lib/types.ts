/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Domain rows come from a config-driven API surface, so most record shapes are
 * intentionally structural. `Row` keeps the feature configs readable while the
 * API client still exposes strongly-typed helpers for well-known payloads.
 */
export type Row = Record<string, any>;

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  departmentId: string | null;
  roles: string[];
  permissions: string[];
  plantIds: string[];
  isSuperAdmin: boolean;
}

export interface Plant {
  id: string;
  code: string;
  name: string;
  type: string;
  status: string;
  timezone: string;
  installedCapacityMw: number | string;
  location?: string | null;
  country?: string | null;
  description?: string | null;
  _count?: { units?: number; equipment?: number; employees?: number };
}

export interface SessionRecord {
  id: string;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  ip?: string | null;
  userAgent?: string | null;
}

export interface NotificationRecord {
  id: string;
  type: string;
  title: string;
  body: string;
  channel: string;
  entityType?: string | null;
  entityId?: string | null;
  readAt?: string | null;
  createdAt: string;
}

export interface SearchResult {
  type: string;
  id: string;
  title: string;
  subtitle?: string | null;
  plantId?: string | null;
}
