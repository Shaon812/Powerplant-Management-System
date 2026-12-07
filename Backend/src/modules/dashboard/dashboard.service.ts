import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';
import { allowedPlantIds, assertPlantAccess } from '../../middleware/plant-scope.ts';
import type { AuthUser } from '../../types/auth.ts';

function plantFilter(actor: AuthUser, plantId?: string): Prisma.PlantWhereInput {
  const ids = allowedPlantIds(actor);
  return {
    deletedAt: null,
    ...(plantId ? { id: plantId } : ids !== null ? { id: { in: ids } } : {}),
  };
}

function scopedPlantIds(actor: AuthUser, plantId?: string): string[] | null {
  if (plantId) return [plantId];
  return allowedPlantIds(actor);
}

function plantIdFilter(ids: string[] | null): { plantId?: { in: string[] } } {
  return ids === null ? {} : { plantId: { in: ids } };
}

export async function overview(actor: AuthUser, plantId?: string) {
  if (plantId) assertPlantAccess(actor, plantId);

  const ids = scopedPlantIds(actor, plantId);
  const unitScope = ids === null ? {} : { plantId: { in: ids } };
  const plantScope = plantIdFilter(ids);
  const now = new Date();
  const since24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const since7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const next7d = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [
    plantsTotal,
    plantsActive,
    unitsTotal,
    unitStatusGroups,
    equipmentTotal,
    equipmentStatusGroups,
    criticalEquipment,
    openWorkOrders,
    overdueWorkOrders,
    generation24h,
    generation7d,
    activeOutages,
    openIncidents,
    openHazards,
    expiringPermits,
    lowStockRows,
  ] = await Promise.all([
    prisma.plant.count({ where: plantFilter(actor, plantId) }),
    prisma.plant.count({
      where: { ...plantFilter(actor, plantId), status: 'ACTIVE' },
    }),
    prisma.unit.count({ where: unitScope }),
    prisma.unit.groupBy({ by: ['status'], where: unitScope, _count: { _all: true } }),
    prisma.equipment.count({ where: { ...plantScope, deletedAt: null } }),
    prisma.equipment.groupBy({
      by: ['status'],
      where: { ...plantScope, deletedAt: null },
      _count: { _all: true },
    }),
    prisma.equipment.count({
      where: { ...plantScope, deletedAt: null, criticality: 'CRITICAL' },
    }),
    prisma.workOrder.count({
      where: {
        ...plantScope,
        status: { notIn: ['CLOSED', 'CANCELLED'] },
      },
    }),
    prisma.workOrder.count({
      where: {
        ...plantScope,
        status: { notIn: ['CLOSED', 'CANCELLED'] },
        plannedEnd: { lt: now },
      },
    }),
    prisma.generationRecord.aggregate({
      where: { ...plantScope, intervalStart: { gte: since24h } },
      _sum: { netMwh: true },
    }),
    prisma.generationRecord.aggregate({
      where: { ...plantScope, intervalStart: { gte: since7d } },
      _sum: { netMwh: true },
    }),
    prisma.outageRecord.count({
      where: { ...plantScope, status: { in: ['OPEN', 'ONGOING'] } },
    }),
    prisma.safetyIncident.count({
      where: { ...plantScope, status: { not: 'CLOSED' } },
    }),
    prisma.hazard.count({
      where: { ...plantScope, status: { not: 'CLOSED' } },
    }),
    prisma.permitToWork.count({
      where: {
        ...plantScope,
        status: { in: ['APPROVED', 'ACTIVE'] },
        validTo: { lte: next7d },
      },
    }),
    prisma.inventoryStock.findMany({
      where: ids === null ? {} : { warehouse: { plantId: { in: ids } } },
      select: {
        quantity: true,
        item: { select: { reorderLevel: true } },
      },
    }),
  ]);

  const lowStockItems = lowStockRows.filter(
    (row) => Number(row.quantity) < Number(row.item.reorderLevel),
  ).length;

  return {
    generatedAt: now.toISOString(),
    scope: { plantId: plantId ?? null, plantIds: ids },
    plants: { total: plantsTotal, active: plantsActive },
    units: {
      total: unitsTotal,
      byStatus: Object.fromEntries(
        unitStatusGroups.map((group) => [group.status, group._count._all]),
      ),
    },
    equipment: {
      total: equipmentTotal,
      critical: criticalEquipment,
      byStatus: Object.fromEntries(
        equipmentStatusGroups.map((group) => [group.status, group._count._all]),
      ),
    },
    workOrders: { open: openWorkOrders, overdue: overdueWorkOrders },
    generation: {
      last24hMwh: Number(generation24h._sum.netMwh ?? 0),
      last7dMwh: Number(generation7d._sum.netMwh ?? 0),
    },
    outages: { active: activeOutages },
    safety: {
      openIncidents,
      openHazards,
      expiringPermits,
    },
    inventory: { lowStockItems },
  };
}
