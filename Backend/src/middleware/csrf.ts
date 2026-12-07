import { timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { COOKIES, SAFE_METHODS } from '../config/constants.ts';
import { ForbiddenError } from '../lib/errors.ts';

function safeCompare(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export const csrfProtection: RequestHandler = (req, _res, next) => {
  // Bearer tokens are supplied explicitly by the client and are not attached
  // automatically by browsers, so they are not vulnerable to CSRF.
  if (SAFE_METHODS.has(req.method) || !req.auth || req.auth.source === 'bearer') {
    return next();
  }

  const cookieToken = req.cookies?.[COOKIES.csrf];
  const headerToken = req.get('x-csrf-token');

  if (
    typeof cookieToken !== 'string' ||
    typeof headerToken !== 'string' ||
    !safeCompare(cookieToken, headerToken)
  ) {
    throw new ForbiddenError('Invalid or missing CSRF token');
  }

  next();
};
