import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';

export const shiftAssignmentInclude = {
  shiftDefinition: { select: { id: true, code: true, name: true, startTime: true, endTime: true } },
  user: { select: { id: true, firstName: true, lastName: true, email: true } },
} satisfies Prisma.ShiftAssignmentInclude;

export const shiftLogInclude = {
  shiftDefinition: { select: { id: true, code: true, name: true, startTime: true, endTime: true } },
  unit: { select: { id: true, code: true, name: true } },
} satisfies Prisma.ShiftLogInclude;

export const generationInclude = {
  unit: { select: { id: true, code: true, name: true } },
} satisfies Prisma.GenerationRecordInclude;

export const outageInclude = {
  unit: { select: { id: true, code: true, name: true } },
} satisfies Prisma.OutageRecordInclude;

export const operationalEventInclude = {
  unit: { select: { id: true, code: true, name: true } },
} satisfies Prisma.OperationalEventInclude;

export function listShiftDefinitions(where: Prisma.ShiftDefinitionWhereInput) {
  return prisma.shiftDefinition.findMany({ where, orderBy: [{ plantId: 'asc' }, { code: 'asc' }] });
}

export function findShiftDefinition(id: string) {
  return prisma.shiftDefinition.findUnique({ where: { id } });
}

export function listShiftAssignments(
  where: Prisma.ShiftAssignmentWhereInput,
  skip: number,
  take: number,
) {
  return prisma.shiftAssignment.findMany({
    where,
    include: shiftAssignmentInclude,
    orderBy: { date: 'desc' },
    skip,
    take,
  });
}

export function countShiftAssignments(where: Prisma.ShiftAssignmentWhereInput) {
  return prisma.shiftAssignment.count({ where });
}

export function findShiftAssignment(id: string) {
  return prisma.shiftAssignment.findUnique({ where: { id }, include: shiftAssignmentInclude });
}

export function listShiftLogs(where: Prisma.ShiftLogWhereInput, skip: number, take: number) {
  return prisma.shiftLog.findMany({
    where,
    include: shiftLogInclude,
    orderBy: { shiftDate: 'desc' },
    skip,
    take,
  });
}

export function countShiftLogs(where: Prisma.ShiftLogWhereInput) {
  return prisma.shiftLog.count({ where });
}

export function findShiftLog(id: string) {
  return prisma.shiftLog.findUnique({ where: { id }, include: shiftLogInclude });
}

export function listGeneration(where: Prisma.GenerationRecordWhereInput, skip: number, take: number) {
  return prisma.generationRecord.findMany({
    where,
    include: generationInclude,
    orderBy: { intervalStart: 'desc' },
    skip,
    take,
  });
}

export function countGeneration(where: Prisma.GenerationRecordWhereInput) {
  return prisma.generationRecord.count({ where });
}

export function findGeneration(id: string) {
  return prisma.generationRecord.findUnique({ where: { id }, include: generationInclude });
}

export function listOutages(where: Prisma.OutageRecordWhereInput, skip: number, take: number) {
  return prisma.outageRecord.findMany({
    where,
    include: outageInclude,
    orderBy: { plannedStart: 'desc' },
    skip,
    take,
  });
}

export function countOutages(where: Prisma.OutageRecordWhereInput) {
  return prisma.outageRecord.count({ where });
}

export function findOutage(id: string) {
  return prisma.outageRecord.findUnique({ where: { id }, include: outageInclude });
}

export function listOperationalEvents(
  where: Prisma.OperationalEventWhereInput,
  skip: number,
  take: number,
) {
  return prisma.operationalEvent.findMany({
    where,
    include: operationalEventInclude,
    orderBy: { occurredAt: 'desc' },
    skip,
    take,
  });
}

export function countOperationalEvents(where: Prisma.OperationalEventWhereInput) {
  return prisma.operationalEvent.count({ where });
}

export function findOperationalEvent(id: string) {
  return prisma.operationalEvent.findUnique({
    where: { id },
    include: operationalEventInclude,
  });
}

export function listUnitStatusEvents(
  where: Prisma.UnitStatusEventWhereInput,
  skip: number,
  take: number,
) {
  return prisma.unitStatusEvent.findMany({
    where,
    include: { unit: { select: { id: true, code: true, name: true, plantId: true } } },
    orderBy: { startedAt: 'desc' },
    skip,
    take,
  });
}

export function countUnitStatusEvents(where: Prisma.UnitStatusEventWhereInput) {
  return prisma.unitStatusEvent.count({ where });
}

export function findUnit(id: string) {
  return prisma.unit.findUnique({ where: { id } });
}

export function findPlantUser(plantId: string, userId: string) {
  return prisma.userPlantAccess.findUnique({
    where: { userId_plantId: { userId, plantId } },
  });
}
