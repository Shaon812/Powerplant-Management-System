import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';

export const incidentInclude = {
  plant: { select: { id: true, code: true, name: true } },
  unit: { select: { id: true, code: true, name: true } },
  correctiveActions: { orderBy: { createdAt: 'desc' } },
} satisfies Prisma.SafetyIncidentInclude;

export const hazardInclude = {
  plant: { select: { id: true, code: true, name: true } },
  unit: { select: { id: true, code: true, name: true } },
  correctiveActions: { orderBy: { createdAt: 'desc' } },
  riskAssessments: { orderBy: { assessedAt: 'desc' }, take: 20 },
} satisfies Prisma.HazardInclude;

export const riskAssessmentInclude = {
  hazard: { select: { id: true, title: true, riskLevel: true, plantId: true } },
  plant: { select: { id: true, code: true, name: true } },
} satisfies Prisma.RiskAssessmentInclude;

export const safetyInspectionInclude = {
  plant: { select: { id: true, code: true, name: true } },
} satisfies Prisma.SafetyInspectionInclude;

export const correctiveActionInclude = {
  incident: { select: { id: true, code: true, plantId: true } },
  hazard: { select: { id: true, title: true, plantId: true } },
} satisfies Prisma.CorrectiveActionInclude;

export const permitInclude = {
  plant: { select: { id: true, code: true, name: true } },
  unit: { select: { id: true, code: true, name: true } },
  workOrder: { select: { id: true, code: true, status: true } },
} satisfies Prisma.PermitToWorkInclude;

export function listIncidents(
  where: Prisma.SafetyIncidentWhereInput,
  skip: number,
  take: number,
  orderBy: Prisma.SafetyIncidentOrderByWithRelationInput,
) {
  return prisma.safetyIncident.findMany({ where, include: incidentInclude, orderBy, skip, take });
}

export function countIncidents(where: Prisma.SafetyIncidentWhereInput) {
  return prisma.safetyIncident.count({ where });
}

export function findIncident(id: string) {
  return prisma.safetyIncident.findUnique({ where: { id }, include: incidentInclude });
}

export function listHazards(
  where: Prisma.HazardWhereInput,
  skip: number,
  take: number,
  orderBy: Prisma.HazardOrderByWithRelationInput,
) {
  return prisma.hazard.findMany({ where, include: hazardInclude, orderBy, skip, take });
}

export function countHazards(where: Prisma.HazardWhereInput) {
  return prisma.hazard.count({ where });
}

export function findHazard(id: string) {
  return prisma.hazard.findUnique({ where: { id }, include: hazardInclude });
}

export function listRiskAssessments(
  where: Prisma.RiskAssessmentWhereInput,
  skip: number,
  take: number,
) {
  return prisma.riskAssessment.findMany({
    where,
    include: riskAssessmentInclude,
    orderBy: { assessedAt: 'desc' },
    skip,
    take,
  });
}

export function countRiskAssessments(where: Prisma.RiskAssessmentWhereInput) {
  return prisma.riskAssessment.count({ where });
}

export function listSafetyInspections(
  where: Prisma.SafetyInspectionWhereInput,
  skip: number,
  take: number,
) {
  return prisma.safetyInspection.findMany({
    where,
    include: safetyInspectionInclude,
    orderBy: { scheduledAt: 'desc' },
    skip,
    take,
  });
}

export function countSafetyInspections(where: Prisma.SafetyInspectionWhereInput) {
  return prisma.safetyInspection.count({ where });
}

export function findSafetyInspection(id: string) {
  return prisma.safetyInspection.findUnique({ where: { id }, include: safetyInspectionInclude });
}

export function listCorrectiveActions(
  where: Prisma.CorrectiveActionWhereInput,
  skip: number,
  take: number,
) {
  return prisma.correctiveAction.findMany({
    where,
    include: correctiveActionInclude,
    orderBy: { createdAt: 'desc' },
    skip,
    take,
  });
}

export function countCorrectiveActions(where: Prisma.CorrectiveActionWhereInput) {
  return prisma.correctiveAction.count({ where });
}

export function findCorrectiveAction(id: string) {
  return prisma.correctiveAction.findUnique({ where: { id }, include: correctiveActionInclude });
}

export function listPermits(
  where: Prisma.PermitToWorkWhereInput,
  skip: number,
  take: number,
) {
  return prisma.permitToWork.findMany({
    where,
    include: permitInclude,
    orderBy: { createdAt: 'desc' },
    skip,
    take,
  });
}

export function countPermits(where: Prisma.PermitToWorkWhereInput) {
  return prisma.permitToWork.count({ where });
}

export function findPermit(id: string) {
  return prisma.permitToWork.findUnique({ where: { id }, include: permitInclude });
}

export function findUnit(id: string) {
  return prisma.unit.findUnique({ where: { id }, select: { id: true, plantId: true } });
}

export function findWorkOrder(id: string) {
  return prisma.workOrder.findUnique({ where: { id }, select: { id: true, code: true, plantId: true } });
}

export function findUser(id: string) {
  return prisma.user.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, email: true },
  });
}
