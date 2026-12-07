export const COOKIES = {
  access: 'pp360_at',
  refresh: 'pp360_rt',
  csrf: 'pp360_csrf',
} as const;

export const REFRESH_COOKIE_PATH = '/api/v1/auth';

export const QUEUES = {
  outbox: 'pp360:outbox',
  notifications: 'pp360:notifications',
  reports: 'pp360:reports',
  maintenance: 'pp360:maintenance',
} as const;

export const CACHE_PREFIX = 'pp360:';

export const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
