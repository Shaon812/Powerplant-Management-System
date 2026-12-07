import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';

export const workOrderListInclude = {
  plant: { select: { id: true, code: true, name: true } },
  unit: { select: { id: true, code: true, name: true } },
  equipment: { select: { id: true, code: true, name: true } },
} satisfies Prisma.WorkOrderInclude;

export const workOrderDetailInclude = {
  plant: { select: { id: true, code: true, name: true } },
  unit: { select: { id: true, code: true, name: true } },
  equipment: { select: { id: true, code: true, name: true } },
  maintenancePlan: { select: { id: true, code: true, name: true } },
  tasks: { orderBy: { order: 'asc' } },
  checklist: { orderBy: { id: 'asc' } },
  assignments: { where: { removedAt: null } },
  parts: true,
  labor: true,
  statusHistory: { orderBy: { createdAt: 'asc' } },
  comments: { orderBy: { createdAt: 'asc' } },
} satisfies Prisma.WorkOrderInclude;

export const maintenancePlanInclude = {
  equipment: {
    select: { id: true, code: true, name: true, plantId: true, criticality: true, status: true },
  },
  tasks: { orderBy: { order: 'asc' } },
  _count: { select: { workOrders: true, schedules: true } },
} satisfies Prisma.MaintenancePlanInclude;

export const failureInclude = {
  equipment: { select: { id: true, code: true, name: true, plantId: true } },
  workOrder: { select: { id: true, code: true, status: true } },
} satisfies Prisma.EquipmentFailureInclude;

export const inspectionInclude = {
  equipment: { select: { id: true, code: true, name: true, plantId: true } },
  workOrder: { select: { id: true, code: true, status: true } },
  findings: true,
} satisfies Prisma.InspectionInclude;

export function findWorkOrder(id: string) {
  return prisma.workOrder.findFirst({
    where: { id, deletedAt: null },
    include: workOrderDetailInclude,
  });
}

export function findWorkOrderBasic(id: string) {
  return prisma.workOrder.findFirst({ where: { id, deletedAt: null } });
}

export function listWorkOrders(
  where: Prisma.WorkOrderWhereInput,
  skip: number,
  take: number,
  orderBy: Prisma.WorkOrderOrderByWithRelationInput,
) {
  return prisma.workOrder.findMany({
    where,
    include: workOrderListInclude,
    orderBy,
    skip,
    take,
  });
}

export function countWorkOrders(where: Prisma.WorkOrderWhereInput) {
  return prisma.workOrder.count({ where });
}

export function findEquipment(id: string) {
  return prisma.equipment.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, code: true, name: true, plantId: true, unitId: true },
  });
}

export function findUnit(id: string) {
  return prisma.unit.findUnique({ where: { id }, select: { id: true, plantId: true } });
}

export function findMaintenancePlan(id: string) {
  return prisma.maintenancePlan.findUnique({ where: { id }, include: maintenancePlanInclude });
}

export function findMaintenancePlanBasic(id: string) {
  return prisma.maintenancePlan.findUnique({ where: { id } });
}

export function listMaintenancePlans(
  where: Prisma.MaintenancePlanWhereInput,
  skip: number,
  take: number,
) {
  return prisma.maintenancePlan.findMany({
    where,
    include: maintenancePlanInclude,
    orderBy: [{ isActive: 'desc' }, { nextDueAt: 'asc' }, { code: 'asc' }],
    skip,
    take,
  });
}

export function countMaintenancePlans(where: Prisma.MaintenancePlanWhereInput) {
  return prisma.maintenancePlan.count({ where });
}

export function listFailures(where: Prisma.EquipmentFailureWhereInput, skip: number, take: number) {
  return prisma.equipmentFailure.findMany({
    where,
    include: failureInclude,
    orderBy: { occurredAt: 'desc' },
    skip,
    take,
  });
}

export function countFailures(where: Prisma.EquipmentFailureWhereInput) {
  return prisma.equipmentFailure.count({ where });
}

export function findFailure(id: string) {
  return prisma.equipmentFailure.findUnique({ where: { id }, include: failureInclude });
}

export function listInspections(where: Prisma.InspectionWhereInput, skip: number, take: number) {
  return prisma.inspection.findMany({
    where,
    include: inspectionInclude,
    orderBy: { scheduledAt: 'desc' },
    skip,
    take,
  });
}

export function countInspections(where: Prisma.InspectionWhereInput) {
  return prisma.inspection.count({ where });
}

export function findInspection(id: string) {
  return prisma.inspection.findUnique({ where: { id }, include: inspectionInclude });
}
