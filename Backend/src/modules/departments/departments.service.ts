import type { AuthUser } from '../../types/auth.ts';
import { recordAudit } from '../../lib/audit.ts';
import type { ServiceContext } from '../../lib/context.ts';
import { ConflictError, ForbiddenError, NotFoundError } from '../../lib/errors.ts';
import { prisma } from '../../lib/prisma.ts';
import { allowedPlantIds, assertPlantAccess } from '../../middleware/plant-scope.ts';
import * as repository from './departments.repository.ts';
import type {
  CreateDepartmentInput,
  ListDepartmentsQuery,
  UpdateDepartmentInput,
} from './departments.validation.ts';

function serializeDepartment(department: repository.DepartmentDetail) {
  return {
    id: department.id,
    code: department.code,
    name: department.name,
    description: department.description,
    plantId: department.plantId,
    plant: department.plant,
    userCount: department._count.users,
    employeeCount: department._count.employees,
    createdAt: department.createdAt,
    updatedAt: department.updatedAt,
  };
}

function auditMeta(context: ServiceContext) {
  return {
    actorId: context.actor.id,
    actorEmail: context.actor.email,
    ip: context.ip,
    userAgent: context.userAgent,
    requestId: context.requestId,
  };
}

function assertPlantVisible(actor: AuthUser, plantId: string | null | undefined): void {
  if (!plantId) return;
  assertPlantAccess(actor, plantId);
}

export async function list(actor: AuthUser, query: ListDepartmentsQuery) {
  const plantIds = allowedPlantIds(actor);

  if (query.plantId) {
    assertPlantVisible(actor, query.plantId);
  }

  const departments = await repository.listDepartments({
    ...(query.plantId ? { plantId: query.plantId } : {}),
    ...(plantIds !== null ? { OR: [{ plantId: { in: plantIds } }, { plantId: null }] } : {}),
    ...(query.search
      ? {
          AND: [
            {
              OR: [
                { name: { contains: query.search, mode: 'insensitive' as const } },
                { code: { contains: query.search, mode: 'insensitive' as const } },
              ],
            },
          ],
        }
      : {}),
  });

  return departments.map(serializeDepartment);
}

export async function getById(actor: AuthUser, id: string) {
  const department = await repository.findDepartment(id);
  if (!department) throw new NotFoundError('Department');
  assertPlantVisible(actor, department.plantId);
  return serializeDepartment(department);
}

export async function create(input: CreateDepartmentInput, context: ServiceContext) {
  assertPlantVisible(context.actor, input.plantId);

  try {
    const department = await repository.createDepartment({
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      ...(input.plantId ? { plant: { connect: { id: input.plantId } } } : {}),
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'department.created',
      entityType: 'Department',
      entityId: department.id,
      after: serializeDepartment(department),
    });

    return serializeDepartment(department);
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      (error as { code?: string }).code === 'P2002'
    ) {
      throw new ConflictError('A department with this code already exists');
    }
    throw error;
  }
}

export async function update(id: string, input: UpdateDepartmentInput, context: ServiceContext) {
  const existing = await repository.findDepartment(id);
  if (!existing) throw new NotFoundError('Department');

  assertPlantVisible(context.actor, existing.plantId);
  if (input.plantId !== undefined) {
    assertPlantVisible(context.actor, input.plantId);
  }

  if (!context.actor.isSuperAdmin && existing.plantId === null && input.plantId === undefined) {
    throw new ForbiddenError('Only a Super Administrator can modify organization-wide departments');
  }

  const department = await repository.updateDepartment(id, {
    ...(input.code !== undefined ? { code: input.code } : {}),
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.plantId !== undefined
      ? input.plantId
        ? { plant: { connect: { id: input.plantId } } }
        : { plant: { disconnect: true } }
      : {}),
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'department.updated',
    entityType: 'Department',
    entityId: id,
    before: serializeDepartment(existing),
    after: serializeDepartment(department),
  });

  return serializeDepartment(department);
}

export async function remove(id: string, context: ServiceContext): Promise<void> {
  const existing = await repository.findDepartment(id);
  if (!existing) throw new NotFoundError('Department');

  assertPlantVisible(context.actor, existing.plantId);

  await prisma.$transaction(async (tx) => {
    await tx.department.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        ...auditMeta(context),
        action: 'department.deleted',
        entityType: 'Department',
        entityId: id,
        before: serializeDepartment(existing),
      },
    });
  });
}
