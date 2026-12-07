import type { RequestHandler } from 'express';
import { env } from '../config/env.ts';
import { SAFE_METHODS } from '../config/constants.ts';
import { ForbiddenError } from '../lib/errors.ts';

const allowedOrigins = new Set(env.CORS_ORIGINS);

export const originGuard: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get('origin');
  if (!origin) return next();
  if (!allowedOrigins.has(origin)) {
    throw new ForbiddenError('Origin is not allowed', { origin });
  }

  next();
};
