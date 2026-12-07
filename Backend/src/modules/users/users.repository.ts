import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';

export const userDetailInclude = {
  department: { select: { id: true, code: true, name: true } },
  roles: {
    include: {
      role: { select: { id: true, code: true, name: true } },
    },
  },
  plantAccess: {
    include: {
      plant: { select: { id: true, code: true, name: true } },
    },
  },
} satisfies Prisma.UserInclude;

export type UserDetail = Prisma.UserGetPayload<{ include: typeof userDetailInclude }>;

export function findUsers(where: Prisma.UserWhereInput, skip: number, take: number) {
  return prisma.user.findMany({
    where,
    include: userDetailInclude,
    orderBy: { createdAt: 'desc' },
    skip,
    take,
  });
}

export function countUsers(where: Prisma.UserWhereInput) {
  return prisma.user.count({ where });
}

export function findUserDetail(id: string) {
  return prisma.user.findFirst({
    where: { id, deletedAt: null },
    include: userDetailInclude,
  });
}

export function findRolesByCodes(codes: string[]) {
  return prisma.role.findMany({
    where: { code: { in: codes } },
    select: { id: true, code: true, name: true },
  });
}

export function countExistingPlants(ids: string[]) {
  return prisma.plant.count({ where: { id: { in: ids }, deletedAt: null } });
}

export function findPlantsByIds(ids: string[]) {
  return prisma.plant.findMany({
    where: { id: { in: ids }, deletedAt: null },
    select: { id: true },
  });
}
