import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';

export const definitionInclude = {
  steps: { orderBy: { order: 'asc' } },
} satisfies Prisma.WorkflowDefinitionInclude;

export const instanceInclude = {
  definition: { select: { id: true, code: true, name: true, entityType: true } },
  stepInstances: { orderBy: { stepOrder: 'asc' } },
} satisfies Prisma.WorkflowInstanceInclude;

export function listDefinitions(where: Prisma.WorkflowDefinitionWhereInput) {
  return prisma.workflowDefinition.findMany({ where, include: definitionInclude, orderBy: { name: 'asc' } });
}

export function findDefinition(id: string) {
  return prisma.workflowDefinition.findUnique({ where: { id }, include: definitionInclude });
}

export function listInstances(
  where: Prisma.WorkflowInstanceWhereInput,
  skip: number,
  take: number,
) {
  return prisma.workflowInstance.findMany({
    where,
    include: instanceInclude,
    orderBy: { createdAt: 'desc' },
    skip,
    take,
  });
}

export function countInstances(where: Prisma.WorkflowInstanceWhereInput) {
  return prisma.workflowInstance.count({ where });
}

export function findInstance(id: string) {
  return prisma.workflowInstance.findUnique({ where: { id }, include: instanceInclude });
}

export function findActiveInstance(entityType: string, entityId: string) {
  return prisma.workflowInstance.findFirst({
    where: {
      entityType,
      entityId,
      status: { in: ['PENDING', 'IN_PROGRESS'] },
    },
    select: { id: true },
  });
}
