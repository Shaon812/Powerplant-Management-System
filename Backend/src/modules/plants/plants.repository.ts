import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';

export const plantInclude = {
  _count: { select: { units: true, equipment: true, employees: true } },
} satisfies Prisma.PlantInclude;

export type PlantDetail = Prisma.PlantGetPayload<{ include: typeof plantInclude }>;

export function findPlants(
  where: Prisma.PlantWhereInput,
  skip: number,
  take: number,
  orderBy: Prisma.PlantOrderByWithRelationInput,
) {
  return prisma.plant.findMany({
    where,
    include: plantInclude,
    orderBy,
    skip,
    take,
  });
}

export function countPlants(where: Prisma.PlantWhereInput) {
  return prisma.plant.count({ where });
}

export function findPlant(id: string) {
  return prisma.plant.findFirst({
    where: { id, deletedAt: null },
    include: plantInclude,
  });
}

export function findPlantByCode(code: string) {
  return prisma.plant.findUnique({ where: { code } });
}

export function createPlant(data: Prisma.PlantCreateInput) {
  return prisma.plant.create({ data, include: plantInclude });
}

export function updatePlant(id: string, data: Prisma.PlantUpdateInput) {
  return prisma.plant.update({ where: { id }, data, include: plantInclude });
}
