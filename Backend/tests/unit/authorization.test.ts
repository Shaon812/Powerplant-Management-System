import { describe, expect, it, vi } from 'vitest';
import type { Request } from 'express';
import { authorize } from '../../src/middleware/authorize.ts';
import { assertPlantAccess, allowedPlantIds } from '../../src/middleware/plant-scope.ts';
import { ForbiddenError } from '../../src/lib/errors.ts';
import type { AuthUser } from '../../src/types/auth.ts';

function buildAuthUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 'user-1',
    email: 'user@powerplant360.local',
    firstName: 'Test',
    lastName: 'User',
    status: 'ACTIVE',
    tokenVersion: 0,
    departmentId: null,
    roles: ['OPERATOR'],
    permissions: ['plant:read', 'unit:read'],
    plantIds: ['plant-1'],
    isSuperAdmin: false,
    ...overrides,
  };
}

function buildRequest(user: AuthUser): Request {
  return { auth: { user, sessionId: 'session-1' } } as unknown as Request;
}

describe('authorize', () => {
  it('allows a request holding every required permission', () => {
    const next = vi.fn();
    authorize('plant:read', 'unit:read')(buildRequest(buildAuthUser()), {} as never, next);
    expect(next).toHaveBeenCalledOnce();
  });

  it('rejects a request missing a permission', () => {
    expect(() =>
      authorize('plant:create')(buildRequest(buildAuthUser()), {} as never, vi.fn()),
    ).toThrow(ForbiddenError);
  });

  it('allows super admins regardless of explicit permissions', () => {
    const next = vi.fn();
    authorize('anything:goes')(
      buildRequest(buildAuthUser({ isSuperAdmin: true, permissions: [] })),
      {} as never,
      next,
    );
    expect(next).toHaveBeenCalledOnce();
  });
});

describe('plant scope', () => {
  it('returns null for super admins', () => {
    expect(allowedPlantIds(buildAuthUser({ isSuperAdmin: true }))).toBeNull();
  });

  it('enforces plant membership', () => {
    expect(() => assertPlantAccess(buildAuthUser(), 'plant-2')).toThrow(ForbiddenError);
    expect(() => assertPlantAccess(buildAuthUser(), 'plant-1')).not.toThrow();
  });

  it('lets super admins access any plant', () => {
    expect(() =>
      assertPlantAccess(buildAuthUser({ isSuperAdmin: true }), 'plant-999'),
    ).not.toThrow();
  });
});
