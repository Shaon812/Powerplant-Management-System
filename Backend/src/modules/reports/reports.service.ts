import { toNumberOrZero } from '../../lib/serialize.ts';
import { prisma } from '../../lib/prisma.ts';
import { allowedPlantIds, assertPlantAccess } from '../../middleware/plant-scope.ts';
import type { AuthUser } from '../../types/auth.ts';
import type {
  GenerationReportQuery,
  InventoryReportQuery,
  ReportRangeQuery,
} from './reports.validation.ts';

function plantScope(actor: AuthUser, plantId?: string): { plantId?: string | { in: string[] } } {
  if (plantId) {
    assertPlantAccess(actor, plantId);
    return { plantId };
  }
  const ids = allowedPlantIds(actor);
  return ids === null ? {} : { plantId: { in: ids } };
}

function defaultRange(from?: Date, to?: Date) {
  const end = to ?? new Date();
  const start = from ?? new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
  return { start, end };
}

function countBy<T extends string>(rows: Array<{ key: T }>): Record<string, number> {
  return rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.key] = (acc[row.key] ?? 0) + 1;
    return acc;
  }, {});
}

export async function generationReport(actor: AuthUser, query: GenerationReportQuery) {
  const { start, end } = defaultRange(query.from, query.to);

  const records = await prisma.generationRecord.findMany({
    where: {
      ...plantScope(actor, query.plantId),
      ...(query.unitId ? { unitId: query.unitId } : {}),
      intervalStart: { gte: start, lte: end },
    },
    select: {
      plantId: true,
      unitId: true,
      grossMwh: true,
      netMwh: true,
      verifiedAt: true,
      unit: { select: { code: true, name: true } },
    },
  });

  const totals = records.reduce(
    (acc, row) => {
      acc.grossMwh += toNumberOrZero(row.grossMwh);
      acc.netMwh += toNumberOrZero(row.netMwh);
      acc.records += 1;
      if (row.verifiedAt) acc.verified += 1;
      return acc;
    },
    { grossMwh: 0, netMwh: 0, records: 0, verified: 0 },
  );

  const byUnitMap = new Map<string, { unitId: string; unit: string; grossMwh: number; netMwh: number }>();
  for (const row of records) {
    const entry = byUnitMap.get(row.unitId) ?? {
      unitId: row.unitId,
      unit: `${row.unit.code} · ${row.unit.name}`,
      grossMwh: 0,
      netMwh: 0,
    };
    entry.grossMwh += toNumberOrZero(row.grossMwh);
    entry.netMwh += toNumberOrZero(row.netMwh);
    byUnitMap.set(row.unitId, entry);
  }

  return {
    from: start,
    to: end,
    totals: {
      grossMwh: Number(totals.grossMwh.toFixed(4)),
      netMwh: Number(totals.netMwh.toFixed(4)),
      records: totals.records,
      verified: totals.verified,
    },
    byUnit: [...byUnitMap.values()].sort((a, b) => b.netMwh - a.netMwh),
  };
}

export async function outageReport(actor: AuthUser, query: ReportRangeQuery) {
  const { start, end } = defaultRange(query.from, query.to);

  const outages = await prisma.outageRecord.findMany({
    where: {
      ...plantScope(actor, query.plantId),
      plannedStart: { gte: start, lte: end },
    },
    select: { type: true, status: true, actualStart: true, actualEnd: true },
  });

  const downtimeMinutes = outages.reduce((sum, outage) => {
    if (!outage.actualStart || !outage.actualEnd) return sum;
    return sum + Math.max(0, (outage.actualEnd.getTime() - outage.actualStart.getTime()) / 60000);
  }, 0);

  return {
    from: start,
    to: end,
    totals: {
      outages: outages.length,
      downtimeMinutes: Math.round(downtimeMinutes),
      downtimeHours: Number((downtimeMinutes / 60).toFixed(2)),
    },
    byType: countBy(outages.map((row) => ({ key: row.type }))),
    byStatus: countBy(outages.map((row) => ({ key: row.status }))),
  };
}

export async function maintenanceReport(actor: AuthUser, query: ReportRangeQuery) {
  const { start, end } = defaultRange(query.from, query.to);

  const workOrders = await prisma.workOrder.findMany({
    where: {
      ...plantScope(actor, query.plantId),
      deletedAt: null,
      createdAt: { gte: start, lte: end },
    },
    select: { status: true, priority: true, type: true, downtimeMinutes: true, actualCost: true },
  });

  const downtimeMinutes = workOrders.reduce((sum, row) => sum + (row.downtimeMinutes ?? 0), 0);
  const actualCost = workOrders.reduce((sum, row) => sum + toNumberOrZero(row.actualCost), 0);

  return {
    from: start,
    to: end,
    totals: {
      workOrders: workOrders.length,
      downtimeMinutes,
      actualCost: Number(actualCost.toFixed(2)),
    },
    byStatus: countBy(workOrders.map((row) => ({ key: row.status }))),
    byPriority: countBy(workOrders.map((row) => ({ key: row.priority }))),
    byType: countBy(workOrders.map((row) => ({ key: row.type }))),
  };
}

export async function inventoryReport(actor: AuthUser, query: InventoryReportQuery) {
  const ids = allowedPlantIds(actor);
  if (query.plantId) assertPlantAccess(actor, query.plantId);

  const items = await prisma.inventoryItem.findMany({
    where: { isActive: true },
    select: {
      id: true,
      code: true,
      name: true,
      unit: true,
      isCritical: true,
      reorderLevel: true,
      stocks: {
        where:
          query.plantId || ids !== null
            ? { warehouse: { plantId: query.plantId ?? { in: ids ?? [] } } }
            : {},
        select: { quantity: true },
      },
    },
  });

  const computed = items.map((item) => {
    const totalQuantity = item.stocks.reduce((sum, stock) => sum + toNumberOrZero(stock.quantity), 0);
    return {
      id: item.id,
      code: item.code,
      name: item.name,
      unit: item.unit,
      isCritical: item.isCritical,
      reorderLevel: toNumberOrZero(item.reorderLevel),
      totalQuantity,
      isLowStock: totalQuantity <= toNumberOrZero(item.reorderLevel),
    };
  });

  const lowStock = computed
    .filter((item) => item.isLowStock)
    .sort((a, b) => a.totalQuantity - b.totalQuantity)
    .slice(0, query.lowStockLimit);

  return {
    totals: {
      activeItems: computed.length,
      criticalItems: computed.filter((item) => item.isCritical).length,
      lowStockItems: computed.filter((item) => item.isLowStock).length,
    },
    lowStock,
  };
}

export async function safetyReport(actor: AuthUser, query: ReportRangeQuery) {
  const { start, end } = defaultRange(query.from, query.to);
  const scope = plantScope(actor, query.plantId);
  const plantIdFilter = scope.plantId;

  const [incidents, openActions, activePermits] = await Promise.all([
    prisma.safetyIncident.findMany({
      where: { ...scope, occurredAt: { gte: start, lte: end } },
      select: { severity: true, status: true, type: true },
    }),
    prisma.correctiveAction.count({
      where: {
        status: { in: ['OPEN', 'IN_PROGRESS'] },
        OR: [
          { incident: plantIdFilter ? { plantId: plantIdFilter } : {} },
          { hazard: plantIdFilter ? { plantId: plantIdFilter } : {} },
        ],
      },
    }),
    prisma.permitToWork.count({
      where: {
        ...(plantIdFilter ? { plantId: plantIdFilter } : {}),
        status: { in: ['APPROVED', 'ACTIVE'] },
      },
    }),
  ]);

  return {
    from: start,
    to: end,
    totals: {
      incidents: incidents.length,
      openCorrectiveActions: openActions,
      activePermits,
    },
    bySeverity: countBy(incidents.map((row) => ({ key: row.severity }))),
    byStatus: countBy(incidents.map((row) => ({ key: row.status }))),
    byType: countBy(incidents.map((row) => ({ key: row.type }))),
  };
}

export async function attendanceReport(actor: AuthUser, query: ReportRangeQuery) {
  const { start, end } = defaultRange(query.from, query.to);
  const ids = allowedPlantIds(actor);
  if (query.plantId) assertPlantAccess(actor, query.plantId);

  const records = await prisma.attendanceRecord.findMany({
    where: {
      date: { gte: start, lte: end },
      employee:
        query.plantId || ids !== null
          ? { plantId: query.plantId ?? { in: ids ?? [] } }
          : {},
    },
    select: { status: true },
  });

  return {
    from: start,
    to: end,
    totals: { records: records.length },
    byStatus: countBy(records.map((row) => ({ key: row.status }))),
  };
}
