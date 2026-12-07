import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';

export const unitInclude = {
  plant: { select: { id: true, code: true, name: true } },
  _count: { select: { systems: true, equipment: true } },
} satisfies Prisma.UnitInclude;

export type UnitDetail = Prisma.UnitGetPayload<{ include: typeof unitInclude }>;

export function findUnits(
  where: Prisma.UnitWhereInput,
  skip: number,
  take: number,
  orderBy: Prisma.UnitOrderByWithRelationInput,
) {
  return prisma.unit.findMany({ where, include: unitInclude, orderBy, skip, take });
}

export function countUnits(where: Prisma.UnitWhereInput) {
  return prisma.unit.count({ where });
}

export function findUnit(id: string) {
  return prisma.unit.findUnique({ where: { id }, include: unitInclude });
}

export function findUnitByCode(plantId: string, code: string) {
  return prisma.unit.findUnique({ where: { plantId_code: { plantId, code } } });
}

export function createUnit(data: Prisma.UnitCreateInput) {
  return prisma.unit.create({ data, include: unitInclude });
}

export function updateUnit(id: string, data: Prisma.UnitUpdateInput) {
  return prisma.unit.update({ where: { id }, data, include: unitInclude });
}

export function deleteUnit(id: string) {
  return prisma.unit.delete({ where: { id } });
}
