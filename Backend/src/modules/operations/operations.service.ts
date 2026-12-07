import type { Prisma } from '../../generated/prisma/client.ts';
import { recordAudit } from '../../lib/audit.ts';
import { auditMeta, toNumber } from '../../lib/serialize.ts';
import type { ServiceContext } from '../../lib/context.ts';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnprocessableEntityError,
} from '../../lib/errors.ts';
import { buildPaginationMeta, getPagination } from '../../lib/pagination.ts';
import { prisma } from '../../lib/prisma.ts';
import { allowedPlantIds, assertPlantAccess } from '../../middleware/plant-scope.ts';
import type { AuthUser } from '../../types/auth.ts';
import * as repository from './operations.repository.ts';
import type {
  CreateGenerationInput,
  CreateOperationalEventInput,
  CreateOutageInput,
  CreateShiftAssignmentInput,
  CreateShiftDefinitionInput,
  CreateShiftLogInput,
  CreateUnitStatusEventInput,
  UpdateOperationalEventInput,
  UpdateOutageInput,
  UpdateShiftAssignmentInput,
  UpdateShiftDefinitionInput,
  UpdateShiftLogInput,
} from './operations.validation.ts';
import type { z } from 'zod';
import type {
  listGenerationQuerySchema,
  listOperationalEventsQuerySchema,
  listOutagesQuerySchema,
  listShiftAssignmentsQuerySchema,
  listShiftLogsQuerySchema,
  listUnitStatusEventsQuerySchema,
} from './operations.validation.ts';

type PlantScopedQuery = {
  plantId?: string;
  from?: Date;
  to?: Date;
};

function scopeWhere(actor: AuthUser, query: PlantScopedQuery): { plantId?: { in: string[] } | string } {
  if (query.plantId) {
    assertPlantAccess(actor, query.plantId);
    return { plantId: query.plantId };
  }
  const ids = allowedPlantIds(actor);
  return ids === null ? {} : { plantId: { in: ids } };
}

function dateFilter(from?: Date, to?: Date) {
  if (!from && !to) return {};
  return {
    ...(from ? { gte: from } : {}),
    ...(to ? { lte: to } : {}),
  };
}

async function unitPlant(unitId: string): Promise<string> {
  const unit = await repository.findUnit(unitId);
  if (!unit) throw new UnprocessableEntityError('Unit does not exist', { unitId });
  return unit.plantId;
}

async function assertUnitInPlant(unitId: string, plantId: string): Promise<void> {
  const actualPlant = await unitPlant(unitId);
  if (actualPlant !== plantId) {
    throw new UnprocessableEntityError('Unit does not belong to the specified plant', { unitId });
  }
}

// ---------------------------------------------------------------------------
// Shift definitions
// ---------------------------------------------------------------------------

export async function listShiftDefinitions(actor: AuthUser, plantId?: string) {
  if (plantId) assertPlantAccess(actor, plantId);
  const ids = allowedPlantIds(actor);

  return repository.listShiftDefinitions({
    ...(plantId ? { plantId } : ids !== null ? { plantId: { in: ids } } : {}),
  });
}

export async function createShiftDefinition(
  input: CreateShiftDefinitionInput,
  context: ServiceContext,
) {
  assertPlantAccess(context.actor, input.plantId);

  try {
    const record = await prisma.shiftDefinition.create({ data: input });
    await recordAudit({
      ...auditMeta(context),
      action: 'shift_definition.created',
      entityType: 'ShiftDefinition',
      entityId: record.id,
      after: record,
    });
    return record;
  } catch (error) {
    if (isUniqueError(error)) throw new ConflictError('Shift code already exists for this plant');
    throw error;
  }
}

export async function updateShiftDefinition(
  id: string,
  input: UpdateShiftDefinitionInput,
  context: ServiceContext,
) {
  const existing = await repository.findShiftDefinition(id);
  if (!existing) throw new NotFoundError('Shift definition');
  assertPlantAccess(context.actor, existing.plantId);

  const record = await prisma.shiftDefinition.update({ where: { id }, data: input });
  await recordAudit({
    ...auditMeta(context),
    action: 'shift_definition.updated',
    entityType: 'ShiftDefinition',
    entityId: id,
    before: existing,
    after: record,
  });
  return record;
}

// ---------------------------------------------------------------------------
// Shift assignments
// ---------------------------------------------------------------------------

export async function listShiftAssignments(
  actor: AuthUser,
  query: z.infer<typeof listShiftAssignmentsQuerySchema>,
) {
  const { skip, take, page, limit } = getPagination(query);
  const where: Prisma.ShiftAssignmentWhereInput = {
    ...scopeWhere(actor, query),
    ...(query.userId ? { userId: query.userId } : {}),
    ...(query.shiftDefinitionId ? { shiftDefinitionId: query.shiftDefinitionId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.from || query.to ? { date: dateFilter(query.from, query.to) } : {}),
  };

  const [items, total] = await Promise.all([
    repository.listShiftAssignments(where, skip, take),
    repository.countShiftAssignments(where),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function createShiftAssignment(
  input: CreateShiftAssignmentInput,
  context: ServiceContext,
) {
  assertPlantAccess(context.actor, input.plantId);

  const definition = await repository.findShiftDefinition(input.shiftDefinitionId);
  if (!definition || definition.plantId !== input.plantId) {
    throw new UnprocessableEntityError('Shift definition does not belong to the specified plant');
  }

  const access = await repository.findPlantUser(input.plantId, input.userId);
  if (!access) {
    throw new UnprocessableEntityError('User does not have access to the specified plant');
  }

  try {
    const record = await prisma.shiftAssignment.create({
      data: input,
      include: repository.shiftAssignmentInclude,
    });
    await recordAudit({
      ...auditMeta(context),
      action: 'shift_assignment.created',
      entityType: 'ShiftAssignment',
      entityId: record.id,
      after: record,
    });
    return record;
  } catch (error) {
    if (isUniqueError(error)) {
      throw new ConflictError('This user is already assigned to that shift on that date');
    }
    throw error;
  }
}

export async function updateShiftAssignment(
  id: string,
  input: UpdateShiftAssignmentInput,
  context: ServiceContext,
) {
  const existing = await repository.findShiftAssignment(id);
  if (!existing) throw new NotFoundError('Shift assignment');
  assertPlantAccess(context.actor, existing.plantId);

  const record = await prisma.shiftAssignment.update({
    where: { id },
    data: input,
    include: repository.shiftAssignmentInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'shift_assignment.updated',
    entityType: 'ShiftAssignment',
    entityId: id,
    before: existing,
    after: record,
  });
  return record;
}

export async function deleteShiftAssignment(id: string, context: ServiceContext): Promise<void> {
  const existing = await repository.findShiftAssignment(id);
  if (!existing) throw new NotFoundError('Shift assignment');
  assertPlantAccess(context.actor, existing.plantId);

  await prisma.$transaction(async (tx) => {
    await tx.shiftAssignment.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        ...auditMeta(context),
        action: 'shift_assignment.deleted',
        entityType: 'ShiftAssignment',
        entityId: id,
        before: existing,
      },
    });
  });
}

// ---------------------------------------------------------------------------
// Shift logs
// ---------------------------------------------------------------------------

export async function listShiftLogs(
  actor: AuthUser,
  query: z.infer<typeof listShiftLogsQuerySchema>,
) {
  const { skip, take, page, limit } = getPagination(query);
  const where: Prisma.ShiftLogWhereInput = {
    ...scopeWhere(actor, query),
    ...(query.unitId ? { unitId: query.unitId } : {}),
    ...(query.shiftDefinitionId ? { shiftDefinitionId: query.shiftDefinitionId } : {}),
    ...(query.from || query.to ? { shiftDate: dateFilter(query.from, query.to) } : {}),
  };

  const [items, total] = await Promise.all([
    repository.listShiftLogs(where, skip, take),
    repository.countShiftLogs(where),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function createShiftLog(input: CreateShiftLogInput, context: ServiceContext) {
  assertPlantAccess(context.actor, input.plantId);

  const definition = await repository.findShiftDefinition(input.shiftDefinitionId);
  if (!definition || definition.plantId !== input.plantId) {
    throw new UnprocessableEntityError('Shift definition does not belong to the specified plant');
  }
  if (input.unitId) await assertUnitInPlant(input.unitId, input.plantId);

  const record = await prisma.shiftLog.create({
    data: {
      plantId: input.plantId,
      shiftDefinitionId: input.shiftDefinitionId,
      unitId: input.unitId ?? null,
      shiftDate: input.shiftDate,
      supervisorId: context.actor.id,
      operatorId: input.operatorId ?? null,
      summary: input.summary,
      handoverNotes: input.handoverNotes ?? null,
      unresolvedIssues: input.unresolvedIssues ?? null,
    },
    include: repository.shiftLogInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'shift_log.created',
    entityType: 'ShiftLog',
    entityId: record.id,
    after: record,
  });
  return record;
}

export async function getShiftLog(actor: AuthUser, id: string) {
  const record = await repository.findShiftLog(id);
  if (!record) throw new NotFoundError('Shift log');
  assertPlantAccess(actor, record.plantId);
  return record;
}

export async function updateShiftLog(
  id: string,
  input: UpdateShiftLogInput,
  context: ServiceContext,
) {
  const existing = await repository.findShiftLog(id);
  if (!existing) throw new NotFoundError('Shift log');
  assertPlantAccess(context.actor, existing.plantId);

  const record = await prisma.shiftLog.update({
    where: { id },
    data: input,
    include: repository.shiftLogInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'shift_log.updated',
    entityType: 'ShiftLog',
    entityId: id,
    before: existing,
    after: record,
  });
  return record;
}

// ---------------------------------------------------------------------------
// Generation records
// ---------------------------------------------------------------------------

export async function listGeneration(
  actor: AuthUser,
  query: z.infer<typeof listGenerationQuerySchema>,
) {
  const { skip, take, page, limit } = getPagination(query);
  const where: Prisma.GenerationRecordWhereInput = {
    ...scopeWhere(actor, query),
    ...(query.unitId ? { unitId: query.unitId } : {}),
    ...(query.verified === 'true'
      ? { verifiedAt: { not: null } }
      : query.verified === 'false'
        ? { verifiedAt: null }
        : {}),
    ...(query.from || query.to
      ? { intervalStart: dateFilter(query.from, query.to) }
      : {}),
  };

  const [items, total] = await Promise.all([
    repository.listGeneration(where, skip, take),
    repository.countGeneration(where),
  ]);

  return {
    items: items.map((item) => ({
      ...item,
      grossMwh: toNumber(item.grossMwh),
      netMwh: toNumber(item.netMwh),
    })),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function getGeneration(actor: AuthUser, id: string) {
  const record = await repository.findGeneration(id);
  if (!record) throw new NotFoundError('Generation record');
  assertPlantAccess(actor, record.plantId);
  return { ...record, grossMwh: toNumber(record.grossMwh), netMwh: toNumber(record.netMwh) };
}

export async function createGeneration(input: CreateGenerationInput, context: ServiceContext) {
  assertPlantAccess(context.actor, input.plantId);
  await assertUnitInPlant(input.unitId, input.plantId);

  if (input.shiftLogId) {
    const shiftLog = await repository.findShiftLog(input.shiftLogId);
    if (!shiftLog || shiftLog.plantId !== input.plantId) {
      throw new UnprocessableEntityError('Shift log does not belong to the specified plant');
    }
  }

  try {
    const record = await prisma.generationRecord.create({
      data: {
        plantId: input.plantId,
        unitId: input.unitId,
        shiftLogId: input.shiftLogId ?? null,
        intervalStart: input.intervalStart,
        intervalEnd: input.intervalEnd,
        grossMwh: input.grossMwh,
        netMwh: input.netMwh,
        source: input.source,
        notes: input.notes ?? null,
        enteredById: context.actor.id,
      },
      include: repository.generationInclude,
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'generation.created',
      entityType: 'GenerationRecord',
      entityId: record.id,
      after: { ...record, grossMwh: toNumber(record.grossMwh), netMwh: toNumber(record.netMwh) },
    });

    return { ...record, grossMwh: toNumber(record.grossMwh), netMwh: toNumber(record.netMwh) };
  } catch (error) {
    if (isUniqueError(error)) {
      throw new ConflictError('A generation record already exists for this unit and interval');
    }
    throw error;
  }
}

export async function verifyGeneration(
  id: string,
  notes: string | undefined,
  context: ServiceContext,
) {
  const existing = await repository.findGeneration(id);
  if (!existing) throw new NotFoundError('Generation record');
  assertPlantAccess(context.actor, existing.plantId);

  if (existing.verifiedAt) throw new ConflictError('Generation record is already verified');

  const record = await prisma.generationRecord.update({
    where: { id },
    data: {
      verifiedById: context.actor.id,
      verifiedAt: new Date(),
      ...(notes !== undefined ? { notes } : {}),
    },
    include: repository.generationInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'generation.verified',
    entityType: 'GenerationRecord',
    entityId: id,
    before: { verifiedAt: existing.verifiedAt },
    after: { verifiedAt: record.verifiedAt },
  });

  return { ...record, grossMwh: toNumber(record.grossMwh), netMwh: toNumber(record.netMwh) };
}

// ---------------------------------------------------------------------------
// Outages
// ---------------------------------------------------------------------------

export async function listOutages(
  actor: AuthUser,
  query: z.infer<typeof listOutagesQuerySchema>,
) {
  const { skip, take, page, limit } = getPagination(query);
  const where: Prisma.OutageRecordWhereInput = {
    ...scopeWhere(actor, query),
    ...(query.unitId ? { unitId: query.unitId } : {}),
    ...(query.type ? { type: query.type } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.from || query.to
      ? { plannedStart: dateFilter(query.from, query.to) }
      : {}),
  };

  const [items, total] = await Promise.all([
    repository.listOutages(where, skip, take),
    repository.countOutages(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getOutage(actor: AuthUser, id: string) {
  const record = await repository.findOutage(id);
  if (!record) throw new NotFoundError('Outage');
  assertPlantAccess(actor, record.plantId);
  return record;
}

export async function createOutage(input: CreateOutageInput, context: ServiceContext) {
  assertPlantAccess(context.actor, input.plantId);
  await assertUnitInPlant(input.unitId, input.plantId);

  const record = await prisma.outageRecord.create({
    data: {
      plantId: input.plantId,
      unitId: input.unitId,
      type: input.type,
      reason: input.reason,
      plannedStart: input.plannedStart,
      plannedEnd: input.plannedEnd ?? null,
      actualStart: input.actualStart ?? null,
      createdById: context.actor.id,
    },
    include: repository.outageInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'outage.created',
    entityType: 'OutageRecord',
    entityId: record.id,
    after: record,
  });
  return record;
}

export async function updateOutage(
  id: string,
  input: UpdateOutageInput,
  context: ServiceContext,
) {
  const existing = await repository.findOutage(id);
  if (!existing) throw new NotFoundError('Outage');
  assertPlantAccess(context.actor, existing.plantId);

  const data: Prisma.OutageRecordUpdateInput = { ...input };
  if (input.status === 'RESOLVED' && input.actualEnd === undefined && !existing.actualEnd) {
    data.actualEnd = new Date();
  }
  if (input.status === 'ONGOING' && input.actualStart === undefined && !existing.actualStart) {
    data.actualStart = new Date();
  }

  const record = await prisma.outageRecord.update({
    where: { id },
    data,
    include: repository.outageInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'outage.updated',
    entityType: 'OutageRecord',
    entityId: id,
    before: existing,
    after: record,
  });
  return record;
}

// ---------------------------------------------------------------------------
// Operational events
// ---------------------------------------------------------------------------

export async function listOperationalEvents(
  actor: AuthUser,
  query: z.infer<typeof listOperationalEventsQuerySchema>,
) {
  const { skip, take, page, limit } = getPagination(query);
  const where: Prisma.OperationalEventWhereInput = {
    ...scopeWhere(actor, query),
    ...(query.unitId ? { unitId: query.unitId } : {}),
    ...(query.severity ? { severity: query.severity } : {}),
    ...(query.resolved === 'true'
      ? { resolvedAt: { not: null } }
      : query.resolved === 'false'
        ? { resolvedAt: null }
        : {}),
    ...(query.from || query.to
      ? { occurredAt: dateFilter(query.from, query.to) }
      : {}),
  };

  const [items, total] = await Promise.all([
    repository.listOperationalEvents(where, skip, take),
    repository.countOperationalEvents(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getOperationalEvent(actor: AuthUser, id: string) {
  const record = await repository.findOperationalEvent(id);
  if (!record) throw new NotFoundError('Operational event');
  assertPlantAccess(actor, record.plantId);
  return record;
}

export async function createOperationalEvent(
  input: CreateOperationalEventInput,
  context: ServiceContext,
) {
  assertPlantAccess(context.actor, input.plantId);
  if (input.unitId) await assertUnitInPlant(input.unitId, input.plantId);

  const record = await prisma.operationalEvent.create({
    data: {
      plantId: input.plantId,
      unitId: input.unitId ?? null,
      type: input.type,
      severity: input.severity,
      title: input.title,
      description: input.description,
      occurredAt: input.occurredAt,
      reportedById: context.actor.id,
    },
    include: repository.operationalEventInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'operational_event.created',
    entityType: 'OperationalEvent',
    entityId: record.id,
    after: record,
  });
  return record;
}

export async function updateOperationalEvent(
  id: string,
  input: UpdateOperationalEventInput,
  context: ServiceContext,
) {
  const existing = await repository.findOperationalEvent(id);
  if (!existing) throw new NotFoundError('Operational event');
  assertPlantAccess(context.actor, existing.plantId);

  const record = await prisma.operationalEvent.update({
    where: { id },
    data: input,
    include: repository.operationalEventInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'operational_event.updated',
    entityType: 'OperationalEvent',
    entityId: id,
    before: existing,
    after: record,
  });
  return record;
}

// ---------------------------------------------------------------------------
// Unit status events
// ---------------------------------------------------------------------------

export async function listUnitStatusEvents(
  actor: AuthUser,
  query: z.infer<typeof listUnitStatusEventsQuerySchema>,
) {
  const { skip, take, page, limit } = getPagination(query);
  const where: Prisma.UnitStatusEventWhereInput = {
    ...(query.unitId ? { unitId: query.unitId } : {}),
    ...(query.plantId ? { unit: { plantId: query.plantId } } : {}),
    ...(allowedPlantIds(actor) !== null
      ? { unit: { plantId: { in: allowedPlantIds(actor)! } } }
      : {}),
    ...(query.from || query.to
      ? { startedAt: dateFilter(query.from, query.to) }
      : {}),
  };

  if (query.plantId) assertPlantAccess(actor, query.plantId);

  const [items, total] = await Promise.all([
    repository.listUnitStatusEvents(where, skip, take),
    repository.countUnitStatusEvents(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function createUnitStatusEvent(
  input: CreateUnitStatusEventInput,
  context: ServiceContext,
) {
  const unit = await repository.findUnit(input.unitId);
  if (!unit) throw new NotFoundError('Unit');
  assertPlantAccess(context.actor, unit.plantId);

  if (unit.status === input.status) {
    throw new BadRequestError('Unit is already in the requested status');
  }

  const startedAt = input.startedAt ?? new Date();

  const record = await prisma.$transaction(async (tx) => {
    await tx.unitStatusEvent.updateMany({
      where: { unitId: unit.id, endedAt: null },
      data: { endedAt: startedAt },
    });

    const event = await tx.unitStatusEvent.create({
      data: {
        unitId: unit.id,
        status: input.status,
        previousStatus: unit.status,
        reason: input.reason ?? null,
        startedAt,
        reportedById: context.actor.id,
      },
    });

    await tx.unit.update({ where: { id: unit.id }, data: { status: input.status } });
    await tx.auditLog.create({
      data: {
        ...auditMeta(context),
        action: 'unit.status_changed',
        entityType: 'Unit',
        entityId: unit.id,
        before: { status: unit.status },
        after: { status: input.status, eventId: event.id },
      },
    });

    return event;
  });

  return { ...record, unit };
}

function isUniqueError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: string }).code === 'P2002'
  );
}
