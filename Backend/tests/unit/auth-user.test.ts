import { describe, expect, it } from 'vitest';
import { toAuthUser, type UserWithAccess } from '../../src/lib/auth-user.ts';

function buildUser(overrides: Partial<UserWithAccess> = {}): UserWithAccess {
  return {
    id: '11111111-1111-7111-8111-111111111111',
    email: 'operator@powerplant360.local',
    passwordHash: null,
    firstName: 'Sabbir',
    lastName: 'Ahmed',
    phone: null,
    employeeNo: null,
    departmentId: null,
    status: 'ACTIVE',
    emailVerified: true,
    avatarUrl: null,
    lastLoginAt: null,
    tokenVersion: 2,
    mustChangePassword: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    roles: [
      {
        userId: '11111111-1111-7111-8111-111111111111',
        roleId: 'role-1',
        role: {
          id: 'role-1',
          code: 'OPERATOR',
          name: 'Operator',
          description: null,
          isSystem: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          permissions: [
            {
              roleId: 'role-1',
              permissionId: 'perm-1',
              permission: {
                id: 'perm-1',
                key: 'unit:read',
                resource: 'unit',
                action: 'read',
                description: null,
                createdAt: new Date(),
              },
            },
            {
              roleId: 'role-1',
              permissionId: 'perm-2',
              permission: {
                id: 'perm-2',
                key: 'dashboard:read',
                resource: 'dashboard',
                action: 'read',
                description: null,
                createdAt: new Date(),
              },
            },
          ],
        },
      },
    ],
    plantAccess: [{ userId: '11111111-1111-7111-8111-111111111111', plantId: 'plant-1' }],
    ...overrides,
  } as UserWithAccess;
}

describe('toAuthUser', () => {
  it('flattens roles, permissions, and plant scope', () => {
    const user = toAuthUser(buildUser());

    expect(user.roles).toEqual(['OPERATOR']);
    expect(user.permissions).toEqual(['dashboard:read', 'unit:read']);
    expect(user.plantIds).toEqual(['plant-1']);
    expect(user.isSuperAdmin).toBe(false);
  });

  it('deduplicates permissions across roles', () => {
    const base = buildUser();
    const duplicated = buildUser({
      roles: [base.roles[0]!, base.roles[0]!],
    });

    expect(toAuthUser(duplicated).permissions).toEqual(['dashboard:read', 'unit:read']);
  });

  it('marks the SUPER_ADMIN role as a super admin', () => {
    const base = buildUser();
    const admin = buildUser({
      roles: [{ ...base.roles[0]!, role: { ...base.roles[0]!.role, code: 'SUPER_ADMIN' } }],
    });

    expect(toAuthUser(admin).isSuperAdmin).toBe(true);
  });
});
