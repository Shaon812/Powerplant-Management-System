import type { Prisma } from '../../generated/prisma/client.ts';
import { recordAudit } from '../../lib/audit.ts';
import type { ServiceContext } from '../../lib/context.ts';
import {
  ConflictError,
  NotFoundError,
  UnprocessableEntityError,
} from '../../lib/errors.ts';
import { buildPaginationMeta, getPagination, sortField, sortOrder } from '../../lib/pagination.ts';
import { prisma } from '../../lib/prisma.ts';
import { nextSequence } from '../../lib/sequence.ts';
import { auditMeta } from '../../lib/serialize.ts';
import { allowedPlantIds, assertPlantAccess } from '../../middleware/plant-scope.ts';
import type { AuthUser } from '../../types/auth.ts';
import * as repository from './safety.repository.ts';
import type {
  CreateCorrectiveActionInput,
  CreateHazardInput,
  CreateIncidentInput,
  CreatePermitInput,
  CreateRiskAssessmentInput,
  CreateSafetyInspectionInput,
  ListCorrectiveActionsQuery,
  ListHazardsQuery,
  ListIncidentsQuery,
  ListInspectionQuery,
  ListPermitsQuery,
  ListRiskAssessmentsQuery,
  UpdateCorrectiveActionInput,
  UpdateHazardInput,
  UpdateIncidentInput,
} from './safety.validation.ts';

// ---------------------------------------------------------------------------
// Scoping and validation helpers
// ---------------------------------------------------------------------------

function plantScope(
  plantId: string | undefined,
  actor: AuthUser,
): { plantId?: string | { in: string[] } } {
  if (plantId) {
    assertPlantAccess(actor, plantId);
    return { plantId };
  }
  const ids = allowedPlantIds(actor);
  return ids === null ? {} : { plantId: { in: ids } };
}

async function validateUnit(unitId: string | undefined | null, plantId: string) {
  if (!unitId) return;
  const unit = await repository.findUnit(unitId);
  if (!unit) throw new UnprocessableEntityError('Unit does not exist', { unitId });
  if (unit.plantId !== plantId) {
    throw new UnprocessableEntityError('Unit belongs to a different plant', { unitId });
  }
}

async function validateWorkOrder(workOrderId: string | undefined, plantId: string) {
  if (!workOrderId) return;
  const workOrder = await repository.findWorkOrder(workOrderId);
  if (!workOrder) {
    throw new UnprocessableEntityError('Work order does not exist', { workOrderId });
  }
  if (workOrder.plantId !== plantId) {
    throw new UnprocessableEntityError('Work order belongs to a different plant', { workOrderId });
  }
}

function correctiveActionScope(
  actor: AuthUser,
  plantId?: string,
): Prisma.CorrectiveActionWhereInput {
  if (plantId) {
    assertPlantAccess(actor, plantId);
    return {
      OR: [{ incident: { plantId } }, { hazard: { plantId } }],
    };
  }
  const ids = allowedPlantIds(actor);
  if (ids === null) return {};
  return {
    OR: [{ incident: { plantId: { in: ids } } }, { hazard: { plantId: { in: ids } } }],
  };
}

async function assertCorrectiveActionVisible(actor: AuthUser, id: string) {
  const action = await repository.findCorrectiveAction(id);
  if (!action) throw new NotFoundError('Corrective action');
  const plantId = action.incident?.plantId ?? action.hazard?.plantId;
  if (plantId) assertPlantAccess(actor, plantId);
  return action;
}

// ---------------------------------------------------------------------------
// Incidents
// ---------------------------------------------------------------------------

const INCIDENT_SORTABLE = ['occurredAt', 'severity', 'createdAt', 'title'];

export async function listIncidents(actor: AuthUser, query: ListIncidentsQuery) {
  const { skip, take, page, limit } = getPagination(query);
  const where: Prisma.SafetyIncidentWhereInput = {
    ...plantScope(query.plantId, actor),
    ...(query.unitId ? { unitId: query.unitId } : {}),
    ...(query.type ? { type: query.type } : {}),
    ...(query.severity ? { severity: query.severity } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? {
          OR: [
            { code: { contains: query.search, mode: 'insensitive' } },
            { title: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(query.from || query.to
      ? {
          occurredAt: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {}),
          },
        }
      : {}),
  };

  const field = sortField(query.sort, INCIDENT_SORTABLE, 'occurredAt');
  const direction = sortOrder(query.sort);

  const [items, total] = await Promise.all([
    repository.listIncidents(where, skip, take, { [field]: direction }),
    repository.countIncidents(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getIncident(actor: AuthUser, id: string) {
  const incident = await repository.findIncident(id);
  if (!incident) throw new NotFoundError('Safety incident');
  assertPlantAccess(actor, incident.plantId);
  return incident;
}

export async function createIncident(input: CreateIncidentInput, context: ServiceContext) {
  assertPlantAccess(context.actor, input.plantId);
  await validateUnit(input.unitId, input.plantId);

  const code = await nextSequence('INC');
  const incident = await prisma.safetyIncident.create({
    data: {
      code,
      plantId: input.plantId,
      unitId: input.unitId ?? null,
      type: input.type,
      severity: input.severity,
      title: input.title,
      description: input.description,
      occurredAt: input.occurredAt,
      reportedById: context.actor.id,
      location: input.location ?? null,
    },
    include: repository.incidentInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'safety_incident.created',
    entityType: 'SafetyIncident',
    entityId: incident.id,
    after: incident,
  });

  return incident;
}

export async function updateIncident(
  id: string,
  input: UpdateIncidentInput,
  context: ServiceContext,
) {
  const existing = await repository.findIncident(id);
  if (!existing) throw new NotFoundError('Safety incident');
  assertPlantAccess(context.actor, existing.plantId);
  if (input.unitId) await validateUnit(input.unitId, existing.plantId);

  const incident = await prisma.safetyIncident.update({
    where: { id },
    data: {
      ...(input.unitId !== undefined ? { unitId: input.unitId } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.severity !== undefined ? { severity: input.severity } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.location !== undefined ? { location: input.location } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.rootCause !== undefined ? { rootCause: input.rootCause } : {}),
      ...(input.investigationNotes !== undefined
        ? { investigationNotes: input.investigationNotes }
        : {}),
    },
    include: repository.incidentInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'safety_incident.updated',
    entityType: 'SafetyIncident',
    entityId: id,
    before: existing,
    after: incident,
  });

  return incident;
}

export async function closeIncident(
  id: string,
  input: { rootCause: string; investigationNotes?: string },
  context: ServiceContext,
) {
  const existing = await repository.findIncident(id);
  if (!existing) throw new NotFoundError('Safety incident');
  assertPlantAccess(context.actor, existing.plantId);
  if (existing.status === 'CLOSED') throw new ConflictError('Incident is already closed');

  const incident = await prisma.safetyIncident.update({
    where: { id },
    data: {
      status: 'CLOSED',
      rootCause: input.rootCause,
      investigationNotes: input.investigationNotes ?? null,
      closedAt: new Date(),
    },
    include: repository.incidentInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'safety_incident.closed',
    entityType: 'SafetyIncident',
    entityId: id,
  });

  return incident;
}

// ---------------------------------------------------------------------------
// Hazards
// ---------------------------------------------------------------------------

export async function listHazards(actor: AuthUser, query: ListHazardsQuery) {
  const { skip, take, page, limit } = getPagination(query);
  const where: Prisma.HazardWhereInput = {
    ...plantScope(query.plantId, actor),
    ...(query.riskLevel ? { riskLevel: query.riskLevel } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? {
          OR: [
            { title: { contains: query.search, mode: 'insensitive' } },
            { description: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    repository.listHazards(where, skip, take, { createdAt: 'desc' }),
    repository.countHazards(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getHazard(actor: AuthUser, id: string) {
  const hazard = await repository.findHazard(id);
  if (!hazard) throw new NotFoundError('Hazard');
  assertPlantAccess(actor, hazard.plantId);
  return hazard;
}

export async function createHazard(input: CreateHazardInput, context: ServiceContext) {
  assertPlantAccess(context.actor, input.plantId);
  await validateUnit(input.unitId, input.plantId);

  const hazard = await prisma.hazard.create({
    data: {
      plantId: input.plantId,
      unitId: input.unitId ?? null,
      title: input.title,
      description: input.description,
      riskLevel: input.riskLevel,
      identifiedById: context.actor.id,
    },
    include: repository.hazardInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'hazard.created',
    entityType: 'Hazard',
    entityId: hazard.id,
    after: hazard,
  });

  return hazard;
}

export async function updateHazard(id: string, input: UpdateHazardInput, context: ServiceContext) {
  const existing = await repository.findHazard(id);
  if (!existing) throw new NotFoundError('Hazard');
  assertPlantAccess(context.actor, existing.plantId);
  if (input.unitId) await validateUnit(input.unitId, existing.plantId);

  const hazard = await prisma.hazard.update({
    where: { id },
    data: {
      ...(input.unitId !== undefined ? { unitId: input.unitId } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.riskLevel !== undefined ? { riskLevel: input.riskLevel } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.mitigation !== undefined ? { mitigation: input.mitigation } : {}),
    },
    include: repository.hazardInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'hazard.updated',
    entityType: 'Hazard',
    entityId: id,
    before: existing,
    after: hazard,
  });

  return hazard;
}

export async function closeHazard(
  id: string,
  mitigation: string,
  context: ServiceContext,
) {
  const existing = await repository.findHazard(id);
  if (!existing) throw new NotFoundError('Hazard');
  assertPlantAccess(context.actor, existing.plantId);
  if (existing.status === 'CLOSED') throw new ConflictError('Hazard is already closed');

  const hazard = await prisma.hazard.update({
    where: { id },
    data: { status: 'CLOSED', mitigation, closedAt: new Date() },
    include: repository.hazardInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'hazard.closed',
    entityType: 'Hazard',
    entityId: id,
  });

  return hazard;
}

// ---------------------------------------------------------------------------
// Risk assessments
// ---------------------------------------------------------------------------

export async function listRiskAssessments(actor: AuthUser, query: ListRiskAssessmentsQuery) {
  const { skip, take, page, limit } = getPagination(query);
  const where: Prisma.RiskAssessmentWhereInput = {
    ...plantScope(query.plantId, actor),
    ...(query.hazardId ? { hazardId: query.hazardId } : {}),
    ...(query.from || query.to
      ? {
          assessedAt: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {}),
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    repository.listRiskAssessments(where, skip, take),
    repository.countRiskAssessments(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function createRiskAssessment(
  input: CreateRiskAssessmentInput,
  context: ServiceContext,
) {
  assertPlantAccess(context.actor, input.plantId);
  if (input.hazardId) {
    const hazard = await repository.findHazard(input.hazardId);
    if (!hazard) {
      throw new UnprocessableEntityError('Hazard does not exist', { hazardId: input.hazardId });
    }
    if (hazard.plantId !== input.plantId) {
      throw new UnprocessableEntityError('Hazard belongs to a different plant');
    }
  }

  const assessment = await prisma.riskAssessment.create({
    data: {
      plantId: input.plantId,
      hazardId: input.hazardId ?? null,
      activity: input.activity,
      likelihood: input.likelihood,
      severity: input.severity,
      riskScore: input.likelihood * input.severity,
      controls: input.controls,
      assessedById: context.actor.id,
      reviewAt: input.reviewAt ?? null,
    },
    include: repository.riskAssessmentInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'risk_assessment.created',
    entityType: 'RiskAssessment',
    entityId: assessment.id,
    after: assessment,
  });

  return assessment;
}

// ---------------------------------------------------------------------------
// Safety inspections
// ---------------------------------------------------------------------------

export async function listSafetyInspections(actor: AuthUser, query: ListInspectionQuery) {
  const { skip, take, page, limit } = getPagination(query);
  const where: Prisma.SafetyInspectionWhereInput = {
    ...plantScope(query.plantId, actor),
    ...(query.status ? { status: query.status } : {}),
    ...(query.from || query.to
      ? {
          scheduledAt: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {}),
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    repository.listSafetyInspections(where, skip, take),
    repository.countSafetyInspections(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function createSafetyInspection(
  input: CreateSafetyInspectionInput,
  context: ServiceContext,
) {
  assertPlantAccess(context.actor, input.plantId);

  const inspection = await prisma.safetyInspection.create({
    data: {
      plantId: input.plantId,
      area: input.area,
      scheduledAt: input.scheduledAt,
      inspectorId: context.actor.id,
      checklist: (input.checklist as Prisma.InputJsonValue | undefined) ?? undefined,
    },
    include: repository.safetyInspectionInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'safety_inspection.created',
    entityType: 'SafetyInspection',
    entityId: inspection.id,
    after: inspection,
  });

  return inspection;
}

export async function completeSafetyInspection(
  id: string,
  input: { findings: string; checklist?: unknown },
  context: ServiceContext,
) {
  const existing = await repository.findSafetyInspection(id);
  if (!existing) throw new NotFoundError('Safety inspection');
  assertPlantAccess(context.actor, existing.plantId);
  if (existing.completedAt) throw new ConflictError('Inspection is already completed');

  const inspection = await prisma.safetyInspection.update({
    where: { id },
    data: {
      status: 'COMPLETED',
      completedAt: new Date(),
      findings: input.findings,
      ...(input.checklist !== undefined
        ? { checklist: input.checklist as Prisma.InputJsonValue }
        : {}),
    },
    include: repository.safetyInspectionInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'safety_inspection.completed',
    entityType: 'SafetyInspection',
    entityId: id,
  });

  return inspection;
}

// ---------------------------------------------------------------------------
// Corrective actions
// ---------------------------------------------------------------------------

export async function listCorrectiveActions(
  actor: AuthUser,
  query: ListCorrectiveActionsQuery,
) {
  const { skip, take, page, limit } = getPagination(query);
  const where: Prisma.CorrectiveActionWhereInput = {
    ...correctiveActionScope(actor, query.plantId),
    ...(query.incidentId ? { incidentId: query.incidentId } : {}),
    ...(query.hazardId ? { hazardId: query.hazardId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.dueBefore ? { dueAt: { lte: query.dueBefore } } : {}),
  };

  const [items, total] = await Promise.all([
    repository.listCorrectiveActions(where, skip, take),
    repository.countCorrectiveActions(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function createCorrectiveAction(
  input: CreateCorrectiveActionInput,
  context: ServiceContext,
) {
  let plantId: string;
  if (input.incidentId) {
    const incident = await repository.findIncident(input.incidentId);
    if (!incident) {
      throw new UnprocessableEntityError('Safety incident does not exist', {
        incidentId: input.incidentId,
      });
    }
    assertPlantAccess(context.actor, incident.plantId);
    plantId = incident.plantId;
  } else {
    const hazard = await repository.findHazard(input.hazardId!);
    if (!hazard) {
      throw new UnprocessableEntityError('Hazard does not exist', { hazardId: input.hazardId });
    }
    assertPlantAccess(context.actor, hazard.plantId);
    plantId = hazard.plantId;
  }

  if (input.assignedToId) {
    const user = await repository.findUser(input.assignedToId);
    if (!user) {
      throw new UnprocessableEntityError('Assigned user does not exist', {
        assignedToId: input.assignedToId,
      });
    }
  }

  const action = await prisma.correctiveAction.create({
    data: {
      incidentId: input.incidentId ?? null,
      hazardId: input.hazardId ?? null,
      description: input.description,
      assignedToId: input.assignedToId ?? null,
      dueAt: input.dueAt ?? null,
    },
    include: repository.correctiveActionInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'corrective_action.created',
    entityType: 'CorrectiveAction',
    entityId: action.id,
    after: { ...action, plantId },
  });

  return action;
}

export async function updateCorrectiveAction(
  id: string,
  input: UpdateCorrectiveActionInput,
  context: ServiceContext,
) {
  const existing = await assertCorrectiveActionVisible(context.actor, id);

  const action = await prisma.correctiveAction.update({
    where: { id },
    data: {
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.assignedToId !== undefined ? { assignedToId: input.assignedToId } : {}),
      ...(input.dueAt !== undefined ? { dueAt: input.dueAt } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.status === 'COMPLETED' ? { completedAt: new Date() } : {}),
    },
    include: repository.correctiveActionInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'corrective_action.updated',
    entityType: 'CorrectiveAction',
    entityId: id,
    before: existing,
    after: action,
  });

  return action;
}

export async function verifyCorrectiveAction(
  id: string,
  status: 'VERIFIED' | 'CANCELLED',
  context: ServiceContext,
) {
  const existing = await assertCorrectiveActionVisible(context.actor, id);
  if (existing.status !== 'COMPLETED') {
    throw new ConflictError('Only completed corrective actions can be verified');
  }

  const action = await prisma.correctiveAction.update({
    where: { id },
    data: { status, verifiedById: context.actor.id },
    include: repository.correctiveActionInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: `corrective_action.${status.toLowerCase()}`,
    entityType: 'CorrectiveAction',
    entityId: id,
  });

  return action;
}

// ---------------------------------------------------------------------------
// Permits to work
// ---------------------------------------------------------------------------

export async function listPermits(actor: AuthUser, query: ListPermitsQuery) {
  const { skip, take, page, limit } = getPagination(query);
  const where: Prisma.PermitToWorkWhereInput = {
    ...plantScope(query.plantId, actor),
    ...(query.unitId ? { unitId: query.unitId } : {}),
    ...(query.workOrderId ? { workOrderId: query.workOrderId } : {}),
    ...(query.type ? { type: query.type } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.from || query.to
      ? {
          validFrom: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {}),
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    repository.listPermits(where, skip, take),
    repository.countPermits(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getPermit(actor: AuthUser, id: string) {
  const permit = await repository.findPermit(id);
  if (!permit) throw new NotFoundError('Permit to work');
  assertPlantAccess(actor, permit.plantId);
  return permit;
}

export async function createPermit(input: CreatePermitInput, context: ServiceContext) {
  assertPlantAccess(context.actor, input.plantId);
  await validateUnit(input.unitId, input.plantId);
  await validateWorkOrder(input.workOrderId, input.plantId);
  if (input.validTo <= input.validFrom) {
    throw new UnprocessableEntityError('validTo must be after validFrom');
  }

  const code = await nextSequence('PTW');
  const permit = await prisma.permitToWork.create({
    data: {
      code,
      plantId: input.plantId,
      unitId: input.unitId ?? null,
      workOrderId: input.workOrderId ?? null,
      type: input.type,
      description: input.description,
      requestedById: context.actor.id,
      validFrom: input.validFrom,
      validTo: input.validTo,
      status: input.submit ? 'PENDING_APPROVAL' : 'DRAFT',
      safetyPrecautions: input.safetyPrecautions ?? null,
    },
    include: repository.permitInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'permit_to_work.created',
    entityType: 'PermitToWork',
    entityId: permit.id,
    after: permit,
  });

  return permit;
}

export async function submitPermit(id: string, context: ServiceContext) {
  const existing = await repository.findPermit(id);
  if (!existing) throw new NotFoundError('Permit to work');
  assertPlantAccess(context.actor, existing.plantId);
  if (existing.status !== 'DRAFT') {
    throw new ConflictError('Only draft permits can be submitted');
  }

  const permit = await prisma.permitToWork.update({
    where: { id },
    data: { status: 'PENDING_APPROVAL', version: { increment: 1 } },
    include: repository.permitInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'permit_to_work.submitted',
    entityType: 'PermitToWork',
    entityId: id,
  });

  return permit;
}

export async function decidePermit(
  id: string,
  decision: 'APPROVED' | 'REJECTED',
  context: ServiceContext,
) {
  const existing = await repository.findPermit(id);
  if (!existing) throw new NotFoundError('Permit to work');
  assertPlantAccess(context.actor, existing.plantId);
  if (existing.status !== 'PENDING_APPROVAL') {
    throw new ConflictError('Only permits pending approval can be decided');
  }

  const permit = await prisma.permitToWork.update({
    where: { id },
    data: {
      status: decision,
      approvedById: decision === 'APPROVED' ? context.actor.id : null,
      version: { increment: 1 },
    },
    include: repository.permitInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: `permit_to_work.${decision.toLowerCase()}`,
    entityType: 'PermitToWork',
    entityId: id,
  });

  return permit;
}

export async function activatePermit(id: string, context: ServiceContext) {
  const existing = await repository.findPermit(id);
  if (!existing) throw new NotFoundError('Permit to work');
  assertPlantAccess(context.actor, existing.plantId);
  if (existing.status !== 'APPROVED') {
    throw new ConflictError('Only approved permits can be activated');
  }
  const now = new Date();
  if (now < existing.validFrom || now > existing.validTo) {
    throw new ConflictError('Permit is outside its valid window');
  }

  const permit = await prisma.permitToWork.update({
    where: { id },
    data: { status: 'ACTIVE', version: { increment: 1 } },
    include: repository.permitInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'permit_to_work.activated',
    entityType: 'PermitToWork',
    entityId: id,
  });

  return permit;
}

export async function closePermit(id: string, context: ServiceContext) {
  const existing = await repository.findPermit(id);
  if (!existing) throw new NotFoundError('Permit to work');
  assertPlantAccess(context.actor, existing.plantId);
  if (!['ACTIVE', 'APPROVED'].includes(existing.status)) {
    throw new ConflictError('Only active or approved permits can be closed');
  }

  const permit = await prisma.permitToWork.update({
    where: { id },
    data: { status: 'CLOSED', closedAt: new Date(), version: { increment: 1 } },
    include: repository.permitInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'permit_to_work.closed',
    entityType: 'PermitToWork',
    entityId: id,
  });

  return permit;
}

export async function cancelPermit(id: string, context: ServiceContext) {
  const existing = await repository.findPermit(id);
  if (!existing) throw new NotFoundError('Permit to work');
  assertPlantAccess(context.actor, existing.plantId);
  if (['CLOSED', 'CANCELLED', 'EXPIRED'].includes(existing.status)) {
    throw new ConflictError('This permit can no longer be cancelled');
  }

  const permit = await prisma.permitToWork.update({
    where: { id },
    data: { status: 'CANCELLED', version: { increment: 1 } },
    include: repository.permitInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'permit_to_work.cancelled',
    entityType: 'PermitToWork',
    entityId: id,
  });

  return permit;
}
