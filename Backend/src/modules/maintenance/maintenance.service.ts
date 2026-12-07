import type { Prisma, WorkOrderStatus } from '../../generated/prisma/client.ts';
import { recordAudit } from '../../lib/audit.ts';
import type { ServiceContext } from '../../lib/context.ts';
import {
  ConflictError,
  NotFoundError,
  UnprocessableEntityError,
} from '../../lib/errors.ts';
import { buildPaginationMeta, getPagination } from '../../lib/pagination.ts';
import { prisma } from '../../lib/prisma.ts';
import { nextSequence } from '../../lib/sequence.ts';
import { auditMeta, toNumber } from '../../lib/serialize.ts';
import { allowedPlantIds, assertPlantAccess } from '../../middleware/plant-scope.ts';
import type { AuthUser } from '../../types/auth.ts';
import * as repository from './maintenance.repository.ts';
import type {
  CreateFailureInput,
  CreateInspectionInput,
  CreateMaintenancePlanInput,
  CreateWorkOrderInput,
  ListFailuresQuery,
  ListInspectionsQuery,
  ListMaintenancePlansQuery,
  ListWorkOrdersQuery,
  UpdateFailureInput,
  UpdateInspectionInput,
  UpdateMaintenancePlanInput,
  UpdateWorkOrderInput,
} from './maintenance.validation.ts';

function decimal(value: { toString(): string } | null | undefined): number | null {
  const parsed = toNumber(value);
  return parsed === null ? null : parsed;
}

function serializeWorkOrder<T extends { estimatedCost?: unknown; actualCost?: unknown }>(workOrder: T) {
  return {
    ...workOrder,
    estimatedCost: decimal(workOrder.estimatedCost as { toString(): string } | null),
    actualCost: decimal(workOrder.actualCost as { toString(): string } | null),
  };
}

async function resolvePlantForEquipment(
  equipmentId: string,
  expectedPlantId?: string,
): Promise<{ plantId: string; unitId: string | null }> {
  const equipment = await repository.findEquipment(equipmentId);
  if (!equipment) {
    throw new UnprocessableEntityError('Equipment does not exist', { equipmentId });
  }
  if (expectedPlantId && equipment.plantId !== expectedPlantId) {
    throw new UnprocessableEntityError('Equipment does not belong to the specified plant', {
      equipmentId,
    });
  }
  return { plantId: equipment.plantId, unitId: equipment.unitId };
}

async function assertUnitInPlant(unitId: string, plantId: string): Promise<void> {
  const unit = await repository.findUnit(unitId);
  if (!unit || unit.plantId !== plantId) {
    throw new UnprocessableEntityError('Unit does not belong to the specified plant', { unitId });
  }
}

async function assertWorkOrderPlant(actor: AuthUser, id: string) {
  const workOrder = await repository.findWorkOrderBasic(id);
  if (!workOrder) throw new NotFoundError('Work order');
  assertPlantAccess(actor, workOrder.plantId);
  return workOrder;
}

// ---------------------------------------------------------------------------
// Work orders
// ---------------------------------------------------------------------------

export async function listWorkOrders(actor: AuthUser, query: ListWorkOrdersQuery) {
  const { skip, take, page, limit } = getPagination(query);
  if (query.plantId) assertPlantAccess(actor, query.plantId);

  const ids = allowedPlantIds(actor);
  const where: Prisma.WorkOrderWhereInput = {
    deletedAt: null,
    ...(query.plantId
      ? { plantId: query.plantId }
      : ids !== null
        ? { plantId: { in: ids } }
        : {}),
    ...(query.unitId ? { unitId: query.unitId } : {}),
    ...(query.equipmentId ? { equipmentId: query.equipmentId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.type ? { type: query.type } : {}),
    ...(query.priority ? { priority: query.priority } : {}),
    ...(query.assignedToId ? { assignedToId: query.assignedToId } : {}),
    ...(query.search
      ? {
          OR: [
            { code: { contains: query.search, mode: 'insensitive' } },
            { title: { contains: query.search, mode: 'insensitive' } },
            { description: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(query.from || query.to
      ? {
          createdAt: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {}),
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    repository.listWorkOrders(where, skip, take, { createdAt: 'desc' }),
    repository.countWorkOrders(where),
  ]);

  return { items: items.map(serializeWorkOrder), meta: buildPaginationMeta(total, page, limit) };
}

export async function getWorkOrder(actor: AuthUser, id: string) {
  const workOrder = await repository.findWorkOrder(id);
  if (!workOrder) throw new NotFoundError('Work order');
  assertPlantAccess(actor, workOrder.plantId);
  return serializeWorkOrder(workOrder);
}

export async function createWorkOrder(input: CreateWorkOrderInput, context: ServiceContext) {
  assertPlantAccess(context.actor, input.plantId);

  if (input.equipmentId) {
    await resolvePlantForEquipment(input.equipmentId, input.plantId);
  }
  if (input.unitId) await assertUnitInPlant(input.unitId, input.plantId);
  if (input.maintenancePlanId) {
    const plan = await repository.findMaintenancePlanBasic(input.maintenancePlanId);
    if (!plan) {
      throw new UnprocessableEntityError('Maintenance plan does not exist', {
        maintenancePlanId: input.maintenancePlanId,
      });
    }
  }

  const code = await nextSequence('WO');
  const status = input.submitForApproval ? 'PENDING_APPROVAL' : 'DRAFT';

  const workOrder = await prisma.$transaction(async (tx) => {
    const created = await tx.workOrder.create({
      data: {
        code,
        plantId: input.plantId,
        unitId: input.unitId ?? null,
        equipmentId: input.equipmentId ?? null,
        maintenancePlanId: input.maintenancePlanId ?? null,
        title: input.title,
        description: input.description,
        type: input.type,
        priority: input.priority,
        status,
        reportedById: context.actor.id,
        createdById: context.actor.id,
        plannedStart: input.plannedStart ?? null,
        plannedEnd: input.plannedEnd ?? null,
        estimatedCost: input.estimatedCost ?? null,
        safetyNotes: input.safetyNotes ?? null,
        ...(input.tasks?.length
          ? {
              tasks: {
                create: input.tasks.map((task, index) => ({
                  order: index + 1,
                  description: task.description,
                })),
              },
            }
          : {}),
        ...(input.checklist?.length
          ? {
              checklist: {
                create: input.checklist.map((label) => ({ label })),
              },
            }
          : {}),
        statusHistory: {
          create: {
            fromStatus: null,
            toStatus: status,
            changedById: context.actor.id,
            comment: 'Work order created',
          },
        },
      },
      include: repository.workOrderDetailInclude,
    });

    await tx.auditLog.create({
      data: {
        ...auditMeta(context),
        action: 'work_order.created',
        entityType: 'WorkOrder',
        entityId: created.id,
        after: serializeWorkOrder(created),
      },
    });

    return created;
  });

  return serializeWorkOrder(workOrder);
}

export async function updateWorkOrder(
  id: string,
  input: UpdateWorkOrderInput,
  context: ServiceContext,
) {
  const existing = await assertWorkOrderPlant(context.actor, id);

  if (existing.status === 'CLOSED' || existing.status === 'CANCELLED') {
    throw new ConflictError('Closed or cancelled work orders cannot be edited');
  }

  if (input.equipmentId) await resolvePlantForEquipment(input.equipmentId, existing.plantId);
  if (input.unitId) await assertUnitInPlant(input.unitId, existing.plantId);

  const updated = await prisma.workOrder.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.unitId !== undefined ? { unitId: input.unitId } : {}),
      ...(input.equipmentId !== undefined ? { equipmentId: input.equipmentId } : {}),
      ...(input.plannedStart !== undefined ? { plannedStart: input.plannedStart } : {}),
      ...(input.plannedEnd !== undefined ? { plannedEnd: input.plannedEnd } : {}),
      ...(input.estimatedCost !== undefined ? { estimatedCost: input.estimatedCost } : {}),
      ...(input.actualCost !== undefined ? { actualCost: input.actualCost } : {}),
      ...(input.downtimeMinutes !== undefined ? { downtimeMinutes: input.downtimeMinutes } : {}),
      ...(input.safetyNotes !== undefined ? { safetyNotes: input.safetyNotes } : {}),
      ...(input.completionNotes !== undefined
        ? { completionNotes: input.completionNotes }
        : {}),
      version: { increment: 1 },
    },
    include: repository.workOrderDetailInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'work_order.updated',
    entityType: 'WorkOrder',
    entityId: id,
    before: serializeWorkOrder(existing),
    after: serializeWorkOrder(updated),
  });

  return serializeWorkOrder(updated);
}

async function transition(
  id: string,
  toStatus: WorkOrderStatus,
  fromStatuses: string[],
  data: Prisma.WorkOrderUpdateInput,
  comment: string | undefined,
  context: ServiceContext,
) {
  const existing = await assertWorkOrderPlant(context.actor, id);

  if (!fromStatuses.includes(existing.status)) {
    throw new ConflictError(
      `Cannot transition work order from ${existing.status} using this action`,
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const record = await tx.workOrder.update({
      where: { id },
      data: {
        ...data,
        status: toStatus,
        version: { increment: 1 },
        statusHistory: {
          create: {
            fromStatus: existing.status,
            toStatus,
            changedById: context.actor.id,
            comment: comment ?? null,
          },
        },
      },
      include: repository.workOrderDetailInclude,
    });

    await tx.auditLog.create({
      data: {
        ...auditMeta(context),
        action: `work_order.${toStatus.toLowerCase()}`,
        entityType: 'WorkOrder',
        entityId: id,
        before: { status: existing.status },
        after: { status: toStatus, comment: comment ?? null },
      },
    });

    return record;
  });

  return serializeWorkOrder(updated);
}

export function submitWorkOrder(id: string, context: ServiceContext) {
  return transition(id, 'PENDING_APPROVAL', ['DRAFT', 'REOPENED'], {}, 'Submitted for approval', context);
}

export async function decideWorkOrder(
  id: string,
  decision: 'APPROVED' | 'REJECTED',
  comment: string | undefined,
  context: ServiceContext,
) {
  const existing = await assertWorkOrderPlant(context.actor, id);
  if (existing.status !== 'PENDING_APPROVAL') {
    throw new ConflictError('Only work orders pending approval can be decided');
  }

  if (decision === 'APPROVED') {
    return transition(
      id,
      'APPROVED',
      ['PENDING_APPROVAL'],
      { approvedById: context.actor.id },
      comment ?? 'Approved',
      context,
    );
  }

  return transition(
    id,
    'REJECTED',
    ['PENDING_APPROVAL'],
    { approvedById: context.actor.id, rejectionReason: comment ?? 'Rejected' },
    comment ?? 'Rejected',
    context,
  );
}

export async function assignWorkOrder(
  id: string,
  input: { assignedToId: string; role: string; comment?: string },
  context: ServiceContext,
) {
  const existing = await assertWorkOrderPlant(context.actor, id);
  if (['CLOSED', 'CANCELLED'].includes(existing.status)) {
    throw new ConflictError('Closed or cancelled work orders cannot be assigned');
  }

  const user = await prisma.user.findFirst({
    where: { id: input.assignedToId, status: 'ACTIVE', deletedAt: null },
    select: { id: true },
  });
  if (!user) {
    throw new UnprocessableEntityError('Assignee does not exist or is inactive', {
      assignedToId: input.assignedToId,
    });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const record = await tx.workOrder.update({
      where: { id },
      data: {
        assignedToId: input.assignedToId,
        assignments: {
          create: { userId: input.assignedToId, role: input.role },
        },
        version: { increment: 1 },
      },
      include: repository.workOrderDetailInclude,
    });

    await tx.auditLog.create({
      data: {
        ...auditMeta(context),
        action: 'work_order.assigned',
        entityType: 'WorkOrder',
        entityId: id,
        after: { assignedToId: input.assignedToId, role: input.role },
      },
    });

    return record;
  });

  return serializeWorkOrder(updated);
}

export function startWorkOrder(id: string, context: ServiceContext) {
  return transition(
    id,
    'IN_PROGRESS',
    ['APPROVED', 'ON_HOLD', 'REOPENED'],
    { actualStart: new Date() },
    'Work started',
    context,
  );
}

export function holdWorkOrder(id: string, comment: string | undefined, context: ServiceContext) {
  return transition(id, 'ON_HOLD', ['IN_PROGRESS'], {}, comment ?? 'Put on hold', context);
}

export function completeWorkOrder(
  id: string,
  input: { comment?: string; completionNotes?: string; actualCost?: number; downtimeMinutes?: number },
  context: ServiceContext,
) {
  return transition(
    id,
    'PENDING_VERIFICATION',
    ['IN_PROGRESS', 'ON_HOLD'],
    {
      actualEnd: new Date(),
      completedAt: new Date(),
      ...(input.completionNotes !== undefined ? { completionNotes: input.completionNotes } : {}),
      ...(input.actualCost !== undefined ? { actualCost: input.actualCost } : {}),
      ...(input.downtimeMinutes !== undefined ? { downtimeMinutes: input.downtimeMinutes } : {}),
    },
    input.comment ?? 'Work completed; awaiting verification',
    context,
  );
}

export function closeWorkOrder(
  id: string,
  comment: string | undefined,
  context: ServiceContext,
) {
  return transition(
    id,
    'CLOSED',
    ['PENDING_VERIFICATION'],
    { closedAt: new Date() },
    comment ?? 'Work verified and closed',
    context,
  );
}

export async function cancelWorkOrder(
  id: string,
  comment: string | undefined,
  context: ServiceContext,
) {
  return transition(
    id,
    'CANCELLED',
    ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'ON_HOLD'],
    {},
    comment ?? 'Work order cancelled',
    context,
  );
}

export async function addWorkOrderComment(id: string, body: string, context: ServiceContext) {
  await assertWorkOrderPlant(context.actor, id);

  const comment = await prisma.workOrderComment.create({
    data: { workOrderId: id, userId: context.actor.id, body },
  });

  return comment;
}

export async function setTaskCompletion(
  workOrderId: string,
  taskId: string,
  isCompleted: boolean,
  context: ServiceContext,
) {
  await assertWorkOrderPlant(context.actor, workOrderId);

  const task = await prisma.workOrderTask.findFirst({
    where: { id: taskId, workOrderId },
  });
  if (!task) throw new NotFoundError('Work order task');

  return prisma.workOrderTask.update({
    where: { id: taskId },
    data: { isCompleted, completedAt: isCompleted ? new Date() : null },
  });
}

export async function archiveWorkOrder(id: string, context: ServiceContext): Promise<void> {
  const existing = await assertWorkOrderPlant(context.actor, id);
  if (existing.status !== 'CLOSED' && existing.status !== 'CANCELLED') {
    throw new ConflictError('Only closed or cancelled work orders can be archived');
  }

  await prisma.$transaction(async (tx) => {
    await tx.workOrder.update({ where: { id }, data: { deletedAt: new Date() } });
    await tx.auditLog.create({
      data: {
        ...auditMeta(context),
        action: 'work_order.archived',
        entityType: 'WorkOrder',
        entityId: id,
      },
    });
  });
}

// ---------------------------------------------------------------------------
// Maintenance plans
// ---------------------------------------------------------------------------

function serializePlan<T extends { tasks?: Array<{ estimatedHours?: unknown }> }>(plan: T) {
  return {
    ...plan,
    ...(plan.tasks
      ? {
          tasks: plan.tasks.map((task) => ({
            ...task,
            estimatedHours: decimal(task.estimatedHours as { toString(): string } | null),
          })),
        }
      : {}),
  };
}

export async function listMaintenancePlans(actor: AuthUser, query: ListMaintenancePlansQuery) {
  const { skip, take, page, limit } = getPagination(query);
  const ids = allowedPlantIds(actor);
  if (query.plantId) assertPlantAccess(actor, query.plantId);

  const where: Prisma.MaintenancePlanWhereInput = {
    ...(query.equipmentId ? { equipmentId: query.equipmentId } : {}),
    ...(query.type ? { type: query.type } : {}),
    ...(query.isActive ? { isActive: query.isActive === 'true' } : {}),
    ...(query.search
      ? {
          OR: [
            { code: { contains: query.search, mode: 'insensitive' } },
            { name: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(query.plantId
      ? { equipment: { plantId: query.plantId } }
      : ids !== null
        ? { equipment: { plantId: { in: ids } } }
        : {}),
  };

  const [items, total] = await Promise.all([
    repository.listMaintenancePlans(where, skip, take),
    repository.countMaintenancePlans(where),
  ]);

  return { items: items.map(serializePlan), meta: buildPaginationMeta(total, page, limit) };
}

export async function getMaintenancePlan(actor: AuthUser, id: string) {
  const plan = await repository.findMaintenancePlan(id);
  if (!plan) throw new NotFoundError('Maintenance plan');
  assertPlantAccess(actor, plan.equipment.plantId);
  return serializePlan(plan);
}

export async function createMaintenancePlan(
  input: CreateMaintenancePlanInput,
  context: ServiceContext,
) {
  const equipment = await resolvePlantForEquipment(input.equipmentId);
  assertPlantAccess(context.actor, equipment.plantId);

  try {
    const plan = await prisma.maintenancePlan.create({
      data: {
        equipmentId: input.equipmentId,
        code: input.code,
        name: input.name,
        type: input.type,
        frequencyDays: input.frequencyDays ?? null,
        lastPerformedAt: input.lastPerformedAt ?? null,
        nextDueAt: input.nextDueAt ?? null,
        isActive: input.isActive,
        ...(input.tasks?.length
          ? {
              tasks: {
                create: input.tasks.map((task, index) => ({
                  order: index + 1,
                  description: task.description,
                  estimatedHours: task.estimatedHours ?? null,
                })),
              },
            }
          : {}),
      },
      include: repository.maintenancePlanInclude,
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'maintenance_plan.created',
      entityType: 'MaintenancePlan',
      entityId: plan.id,
      after: serializePlan(plan),
    });

    return serializePlan(plan);
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      throw new ConflictError('A maintenance plan with this code already exists');
    }
    throw error;
  }
}

export async function updateMaintenancePlan(
  id: string,
  input: UpdateMaintenancePlanInput,
  context: ServiceContext,
) {
  const existing = await repository.findMaintenancePlan(id);
  if (!existing) throw new NotFoundError('Maintenance plan');
  assertPlantAccess(context.actor, existing.equipment.plantId);

  const plan = await prisma.maintenancePlan.update({
    where: { id },
    data: {
      ...(input.code !== undefined ? { code: input.code } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.frequencyDays !== undefined ? { frequencyDays: input.frequencyDays } : {}),
      ...(input.lastPerformedAt !== undefined ? { lastPerformedAt: input.lastPerformedAt } : {}),
      ...(input.nextDueAt !== undefined ? { nextDueAt: input.nextDueAt } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: repository.maintenancePlanInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'maintenance_plan.updated',
    entityType: 'MaintenancePlan',
    entityId: id,
    before: serializePlan(existing),
    after: serializePlan(plan),
  });

  return serializePlan(plan);
}

// ---------------------------------------------------------------------------
// Equipment failures
// ---------------------------------------------------------------------------

export async function listFailures(actor: AuthUser, query: ListFailuresQuery) {
  const { skip, take, page, limit } = getPagination(query);
  if (query.plantId) assertPlantAccess(actor, query.plantId);
  const ids = allowedPlantIds(actor);

  const where: Prisma.EquipmentFailureWhereInput = {
    ...(query.equipmentId ? { equipmentId: query.equipmentId } : {}),
    ...(query.severity ? { severity: query.severity } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.from || query.to
      ? {
          occurredAt: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {}),
          },
        }
      : {}),
    ...(query.plantId
      ? { equipment: { plantId: query.plantId } }
      : ids !== null
        ? { equipment: { plantId: { in: ids } } }
        : {}),
  };

  const [items, total] = await Promise.all([
    repository.listFailures(where, skip, take),
    repository.countFailures(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function createFailure(input: CreateFailureInput, context: ServiceContext) {
  const equipment = await resolvePlantForEquipment(input.equipmentId);
  assertPlantAccess(context.actor, equipment.plantId);

  const failure = await prisma.equipmentFailure.create({
    data: {
      equipmentId: input.equipmentId,
      workOrderId: input.workOrderId ?? null,
      reportedById: context.actor.id,
      occurredAt: input.occurredAt,
      description: input.description,
      severity: input.severity,
      rootCause: input.rootCause ?? null,
      correctiveAction: input.correctiveAction ?? null,
    },
    include: repository.failureInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'equipment_failure.created',
    entityType: 'EquipmentFailure',
    entityId: failure.id,
    after: failure,
  });

  return failure;
}

export async function updateFailure(
  id: string,
  input: UpdateFailureInput,
  context: ServiceContext,
) {
  const existing = await repository.findFailure(id);
  if (!existing) throw new NotFoundError('Equipment failure');
  assertPlantAccess(context.actor, existing.equipment.plantId);

  const failure = await prisma.equipmentFailure.update({
    where: { id },
    data: input,
    include: repository.failureInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'equipment_failure.updated',
    entityType: 'EquipmentFailure',
    entityId: id,
    before: existing,
    after: failure,
  });

  return failure;
}

// ---------------------------------------------------------------------------
// Inspections
// ---------------------------------------------------------------------------

export async function listInspections(actor: AuthUser, query: ListInspectionsQuery) {
  const { skip, take, page, limit } = getPagination(query);
  if (query.plantId) assertPlantAccess(actor, query.plantId);
  const ids = allowedPlantIds(actor);

  const where: Prisma.InspectionWhereInput = {
    ...(query.equipmentId ? { equipmentId: query.equipmentId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.from || query.to
      ? {
          scheduledAt: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {}),
          },
        }
      : {}),
    ...(query.plantId
      ? { equipment: { plantId: query.plantId } }
      : ids !== null
        ? { equipment: { plantId: { in: ids } } }
        : {}),
  };

  const [items, total] = await Promise.all([
    repository.listInspections(where, skip, take),
    repository.countInspections(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function createInspection(input: CreateInspectionInput, context: ServiceContext) {
  const equipment = await resolvePlantForEquipment(input.equipmentId);
  assertPlantAccess(context.actor, equipment.plantId);

  const inspection = await prisma.inspection.create({
    data: {
      equipmentId: input.equipmentId,
      workOrderId: input.workOrderId ?? null,
      type: input.type,
      scheduledAt: input.scheduledAt,
      status: input.status,
      notes: input.notes ?? null,
      ...(input.findings?.length
        ? {
            findings: {
              create: input.findings.map((finding) => ({
                description: finding.description,
                severity: finding.severity,
                actionRequired: finding.actionRequired ?? null,
              })),
            },
          }
        : {}),
    },
    include: repository.inspectionInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'inspection.created',
    entityType: 'Inspection',
    entityId: inspection.id,
    after: inspection,
  });

  return inspection;
}

export async function updateInspection(
  id: string,
  input: UpdateInspectionInput,
  context: ServiceContext,
) {
  const existing = await repository.findInspection(id);
  if (!existing) throw new NotFoundError('Inspection');
  assertPlantAccess(context.actor, existing.equipment.plantId);

  const inspection = await prisma.inspection.update({
    where: { id },
    data: {
      ...(input.completedAt !== undefined ? { completedAt: input.completedAt } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    },
    include: repository.inspectionInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'inspection.updated',
    entityType: 'Inspection',
    entityId: id,
    before: existing,
    after: inspection,
  });

  return inspection;
}
