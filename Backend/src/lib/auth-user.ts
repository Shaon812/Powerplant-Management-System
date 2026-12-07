import type { Prisma } from '../generated/prisma/client.ts';
import type { AuthUser } from '../types/auth.ts';

export const userAccessInclude = {
  roles: {
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  },
  plantAccess: {
    select: {
      plantId: true,
    },
  },
} satisfies Prisma.UserInclude;

export type UserWithAccess = Prisma.UserGetPayload<{ include: typeof userAccessInclude }>;

export function toAuthUser(user: UserWithAccess): AuthUser {
  const roles = [...new Set(user.roles.map((item) => item.role.code))];
  const permissions = [
    ...new Set(
      user.roles.flatMap((item) =>
        item.role.permissions.map((rolePermission) => rolePermission.permission.key),
      ),
    ),
  ].sort();

  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    status: user.status,
    tokenVersion: user.tokenVersion,
    departmentId: user.departmentId,
    roles,
    permissions,
    plantIds: user.plantAccess.map((access) => access.plantId),
    isSuperAdmin: roles.includes('SUPER_ADMIN') || permissions.includes('*'),
  };
}
