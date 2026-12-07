import type { AuthUser } from '../types/auth.ts';
import { ForbiddenError } from '../lib/errors.ts';

export function allowedPlantIds(auth: AuthUser): string[] | null {
  return auth.isSuperAdmin ? null : auth.plantIds;
}

export function plantWhere(auth: AuthUser): { plantId?: { in: string[] } } {
  const ids = allowedPlantIds(auth);
  if (ids === null) return {};
  return { plantId: { in: ids } };
}

export function assertPlantAccess(auth: AuthUser, plantId: string): void {
  const ids = allowedPlantIds(auth);
  if (ids === null) return;

  if (!ids.includes(plantId)) {
    throw new ForbiddenError('You do not have access to this plant', { plantId });
  }
}

export function assertAnyPlantAccess(auth: AuthUser): void {
  const ids = allowedPlantIds(auth);
  if (ids !== null && ids.length === 0) {
    throw new ForbiddenError('You do not have access to any plant');
  }
}
