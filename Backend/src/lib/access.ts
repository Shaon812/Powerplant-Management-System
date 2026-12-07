import type { AuthUser } from '../types/auth.ts';
import { ForbiddenError } from './errors.ts';

export function hasPermission(actor: AuthUser, permission: string): boolean {
  return (
    actor.isSuperAdmin ||
    actor.permissions.includes('*') ||
    actor.permissions.includes(permission)
  );
}

export function requirePermission(actor: AuthUser, ...permissions: string[]): void {
  const missing = permissions.filter((permission) => !hasPermission(actor, permission));
  if (missing.length > 0) {
    throw new ForbiddenError(`Missing required permission: ${missing.join(', ')}`, {
      requiredPermissions: missing,
    });
  }
}
