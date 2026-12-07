import type { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../lib/errors.ts';

export function authorize(...requiredPermissions: string[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.auth) {
      throw new UnauthorizedError('Authentication required');
    }

    const { permissions, isSuperAdmin } = req.auth.user;
    const allowed =
      isSuperAdmin ||
      permissions.includes('*') ||
      requiredPermissions.every((permission) => permissions.includes(permission));

    if (!allowed) {
      throw new ForbiddenError(`Missing required permission: ${requiredPermissions.join(', ')}`, {
        requiredPermissions,
      });
    }

    next();
  };
}
