import { recordAudit } from '../../lib/audit.ts';
import type { ServiceContext } from '../../lib/context.ts';
import { ConflictError, NotFoundError, UnprocessableEntityError } from '../../lib/errors.ts';
import { buildPaginationMeta, getPagination } from '../../lib/pagination.ts';
import { prisma } from '../../lib/prisma.ts';
import { auditMeta } from '../../lib/serialize.ts';
import { createNotification } from '../notifications/notifications.repository.ts';
import type { AuthUser } from '../../types/auth.ts';
import * as repository from './workflows.repository.ts';
import type {
  CreateWorkflowDefinitionInput,
  ListWorkflowsQuery,
  StartWorkflowInput,
  UpdateWorkflowDefinitionInput,
} from './workflows.validation.ts';

// ---------------------------------------------------------------------------
// Definitions
// ---------------------------------------------------------------------------

export async function listDefinitions(
  _actor: AuthUser,
  query: { entityType?: string; isActive?: 'true' | 'false' },
) {
  return repository.listDefinitions({
    ...(query.entityType ? { entityType: query.entityType } : {}),
    ...(query.isActive ? { isActive: query.isActive === 'true' } : {}),
  });
}

export async function getDefinition(_actor: AuthUser, id: string) {
  const definition = await repository.findDefinition(id);
  if (!definition) throw new NotFoundError('Workflow definition');
  return definition;
}

export async function createDefinition(
  input: CreateWorkflowDefinitionInput,
  context: ServiceContext,
) {
  const orders = new Set(input.steps.map((step) => step.order));
  if (orders.size !== input.steps.length) {
    throw new UnprocessableEntityError('Workflow step orders must be unique');
  }
  if (input.steps.filter((step) => step.isFinal).length > 1) {
    throw new UnprocessableEntityError('Only one workflow step can be marked final');
  }

  try {
    const definition = await prisma.workflowDefinition.create({
      data: {
        code: input.code,
        name: input.name,
        entityType: input.entityType,
        isActive: input.isActive,
        steps: {
          create: input.steps.map((step) => ({
            order: step.order,
            name: step.name,
            approverRoleId: step.approverRoleId ?? null,
            requiredPermission: step.requiredPermission ?? null,
            isFinal: step.isFinal,
          })),
        },
      },
      include: repository.definitionInclude,
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'workflow_definition.created',
      entityType: 'WorkflowDefinition',
      entityId: definition.id,
      after: definition,
    });

    return definition;
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      throw new ConflictError('A workflow definition with this code already exists');
    }
    throw error;
  }
}

export async function updateDefinition(
  id: string,
  input: UpdateWorkflowDefinitionInput,
  context: ServiceContext,
) {
  const existing = await repository.findDefinition(id);
  if (!existing) throw new NotFoundError('Workflow definition');

  const definition = await prisma.workflowDefinition.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.entityType !== undefined ? { entityType: input.entityType } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: repository.definitionInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'workflow_definition.updated',
    entityType: 'WorkflowDefinition',
    entityId: id,
    before: existing,
    after: definition,
  });

  return definition;
}

// ---------------------------------------------------------------------------
// Instances
// ---------------------------------------------------------------------------

export async function listWorkflows(actor: AuthUser, query: ListWorkflowsQuery) {
  const { skip, take, page, limit } = getPagination(query);

  const where = {
    ...(query.entityType ? { entityType: query.entityType } : {}),
    ...(query.entityId ? { entityId: query.entityId } : {}),
    ...(query.definitionId ? { definitionId: query.definitionId } : {}),
    ...(query.status ? { status: query.status } : {}),
  };

  const [items, total] = await Promise.all([
    repository.listInstances(where, skip, take),
    repository.countInstances(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getWorkflow(_actor: AuthUser, id: string) {
  const instance = await repository.findInstance(id);
  if (!instance) throw new NotFoundError('Workflow instance');
  return instance;
}

export async function startWorkflow(input: StartWorkflowInput, context: ServiceContext) {
  const definition = await repository.findDefinition(input.definitionId);
  if (!definition) {
    throw new UnprocessableEntityError('Workflow definition does not exist', {
      definitionId: input.definitionId,
    });
  }
  if (!definition.isActive) throw new ConflictError('Workflow definition is inactive');
  if (definition.entityType !== input.entityType) {
    throw new UnprocessableEntityError('Workflow definition does not handle this entity type');
  }
  if (definition.steps.length === 0) {
    throw new ConflictError('Workflow definition has no steps');
  }

  const active = await repository.findActiveInstance(input.entityType, input.entityId);
  if (active) {
    throw new ConflictError('An approval workflow is already running for this entity', {
      workflowId: active.id,
    });
  }

  const firstStep = definition.steps.reduce((min, step) => (step.order < min.order ? step : min));

  const instance = await prisma.workflowInstance.create({
    data: {
      definitionId: definition.id,
      entityType: input.entityType,
      entityId: input.entityId,
      status: 'PENDING',
      currentStep: firstStep.order,
      requestedById: context.actor.id,
      stepInstances: {
        create: definition.steps.map((step) => ({
          stepOrder: step.order,
          status: 'PENDING',
        })),
      },
    },
    include: repository.instanceInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'workflow.started',
    entityType: 'WorkflowInstance',
    entityId: instance.id,
    after: { definitionId: definition.id, entityType: input.entityType, entityId: input.entityId },
  });

  return instance;
}

export async function actOnWorkflow(
  id: string,
  decision: 'APPROVED' | 'REJECTED',
  comment: string | undefined,
  context: ServiceContext,
) {
  const result = await prisma.$transaction(async (tx) => {
    const instance = await tx.workflowInstance.findUnique({
      where: { id },
      include: { stepInstances: { orderBy: { stepOrder: 'asc' } } },
    });
    if (!instance) throw new NotFoundError('Workflow instance');
    if (!['PENDING', 'IN_PROGRESS'].includes(instance.status)) {
      throw new ConflictError('This workflow is no longer awaiting approval');
    }

    const current = instance.stepInstances.find(
      (step) => step.stepOrder === instance.currentStep,
    );
    if (!current || current.status !== 'PENDING') {
      throw new ConflictError('The current workflow step is not pending');
    }

    await tx.workflowStepInstance.update({
      where: { id: current.id },
      data: {
        status: decision,
        actedById: context.actor.id,
        comment: comment ?? null,
        actedAt: new Date(),
      },
    });

    if (decision === 'REJECTED') {
      const rejected = await tx.workflowInstance.update({
        where: { id },
        data: { status: 'REJECTED', completedAt: new Date() },
        include: repository.instanceInclude,
      });
      return rejected;
    }

    const definition = await tx.workflowDefinition.findUnique({
      where: { id: instance.definitionId },
      include: { steps: { orderBy: { order: 'asc' } } },
    });
    const currentDefinitionStep = definition?.steps.find(
      (step) => step.order === instance.currentStep,
    );
    const nextStep = instance.stepInstances
      .filter((step) => step.stepOrder > instance.currentStep)
      .sort((a, b) => a.stepOrder - b.stepOrder)[0];

    if (currentDefinitionStep?.isFinal || !nextStep) {
      const approved = await tx.workflowInstance.update({
        where: { id },
        data: { status: 'APPROVED', completedAt: new Date() },
        include: repository.instanceInclude,
      });
      return approved;
    }

    const advanced = await tx.workflowInstance.update({
      where: { id },
      data: { status: 'IN_PROGRESS', currentStep: nextStep.stepOrder },
      include: repository.instanceInclude,
    });
    return advanced;
  });

  await recordAudit({
    ...auditMeta(context),
    action: `workflow.${decision.toLowerCase()}`,
    entityType: 'WorkflowInstance',
    entityId: id,
    after: { comment: comment ?? null },
  });

  if (result.requestedById !== context.actor.id) {
    const label =
      result.status === 'APPROVED'
        ? 'approved'
        : result.status === 'REJECTED'
          ? 'rejected'
          : 'advanced';
    await createNotification({
      userId: result.requestedById,
      type: 'workflow',
      title: `Approval workflow ${label}`,
      body: `Workflow for ${result.entityType} ${result.entityId} was ${label}.`,
      entityType: 'WorkflowInstance',
      entityId: result.id,
    });
  }

  return result;
}

export async function cancelWorkflow(id: string, context: ServiceContext) {
  const instance = await repository.findInstance(id);
  if (!instance) throw new NotFoundError('Workflow instance');
  if (!['PENDING', 'IN_PROGRESS'].includes(instance.status)) {
    throw new ConflictError('This workflow can no longer be cancelled');
  }

  const updated = await prisma.workflowInstance.update({
    where: { id },
    data: { status: 'CANCELLED', completedAt: new Date() },
    include: repository.instanceInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'workflow.cancelled',
    entityType: 'WorkflowInstance',
    entityId: id,
  });

  if (updated.requestedById !== context.actor.id) {
    await createNotification({
      userId: updated.requestedById,
      type: 'workflow',
      title: 'Approval workflow cancelled',
      body: `Workflow for ${updated.entityType} ${updated.entityId} was cancelled.`,
      entityType: 'WorkflowInstance',
      entityId: updated.id,
    });
  }

  return updated;
}
