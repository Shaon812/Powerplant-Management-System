import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';

export const equipmentInclude = {
  plant: { select: { id: true, code: true, name: true } },
  unit: { select: { id: true, code: true, name: true } },
  system: { select: { id: true, code: true, name: true } },
  category: { select: { id: true, code: true, name: true } },
  _count: { select: { children: true } },
} satisfies Prisma.EquipmentInclude;

export const equipmentDetailInclude = {
  ...equipmentInclude,
  parent: { select: { id: true, code: true, name: true } },
  statusHistory: {
    orderBy: { changedAt: 'desc' as const },
    take: 10,
  },
} satisfies Prisma.EquipmentInclude;

export type EquipmentDetail = Prisma.EquipmentGetPayload<{
  include: typeof equipmentDetailInclude;
}>;

export function findEquipment(
  where: Prisma.EquipmentWhereInput,
  skip: number,
  take: number,
  orderBy: Prisma.EquipmentOrderByWithRelationInput,
) {
  return prisma.equipment.findMany({ where, include: equipmentInclude, orderBy, skip, take });
}

export function countEquipment(where: Prisma.EquipmentWhereInput) {
  return prisma.equipment.count({ where });
}

export function findEquipmentById(id: string) {
  return prisma.equipment.findFirst({
    where: { id, deletedAt: null },
    include: equipmentDetailInclude,
  });
}

export function findCategory(id: string) {
  return prisma.equipmentCategory.findUnique({ where: { id } });
}

export function listCategories() {
  return prisma.equipmentCategory.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { equipment: true } } },
  });
}

export function createCategory(data: Prisma.EquipmentCategoryCreateInput) {
  return prisma.equipmentCategory.create({
    data,
    include: { _count: { select: { equipment: true } } },
  });
}

export function countUnitsInPlant(plantId: string, unitIds: string[]) {
  return prisma.unit.count({ where: { id: { in: unitIds }, plantId } });
}

export function countSystemsInPlant(plantId: string, systemIds: string[]) {
  return prisma.plantSystem.count({
    where: { id: { in: systemIds }, unit: { plantId } },
  });
}
