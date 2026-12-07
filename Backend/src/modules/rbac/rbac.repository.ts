import { prisma } from '../../lib/prisma.ts';

export const roleInclude = {
  permissions: {
    include: {
      permission: true,
    },
  },
  _count: {
    select: { users: true },
  },
} as const;

export function listRoles() {
  return prisma.role.findMany({
    include: roleInclude,
    orderBy: { code: 'asc' },
  });
}

export function findRole(id: string) {
  return prisma.role.findUnique({
    where: { id },
    include: roleInclude,
  });
}

export function listPermissions() {
  return prisma.permission.findMany({
    orderBy: [{ resource: 'asc' }, { action: 'asc' }],
  });
}

export function findPermissionsByKeys(keys: string[]) {
  return prisma.permission.findMany({
    where: { key: { in: keys } },
    select: { id: true, key: true },
  });
}

export function replaceRolePermissions(roleId: string, permissionIds: string[]) {
  return prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId } }),
    prisma.rolePermission.createMany({
      data: permissionIds.map((permissionId) => ({ roleId, permissionId })),
    }),
  ]);
}
