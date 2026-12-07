import type { Request } from 'express';
import type { AuthUser } from '../types/auth.ts';

export interface ServiceContext {
  actor: AuthUser;
  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

export function contextFromRequest(req: Request): ServiceContext {
  return {
    actor: req.auth!.user,
    ip: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
    requestId: req.requestId ?? null,
  };
}
