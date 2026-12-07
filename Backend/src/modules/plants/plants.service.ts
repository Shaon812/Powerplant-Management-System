import type { Prisma } from '../../generated/prisma/client.ts';
import { recordAudit } from '../../lib/audit.ts';
import type { ServiceContext } from '../../lib/context.ts';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../lib/errors.ts';
import { buildPaginationMeta, getPagination, sortField, sortOrder } from '../../lib/pagination.ts';
import { prisma } from '../../lib/prisma.ts';
import { allowedPlantIds, assertPlantAccess } from '../../middleware/plant-scope.ts';
import type { AuthUser } from '../../types/auth.ts';
import * as repository from './plants.repository.ts';
import type { CreatePlantInput, ListPlantsQuery, UpdatePlantInput } from './plants.validation.ts';

const SORTABLE = ['name', 'code', 'createdAt', 'installedCapacityMw', 'status'];

function serializePlant(plant: repository.PlantDetail) {
  return {
    id: plant.id,
    code: plant.code,
    name: plant.name,
    type: plant.type,
    status: plant.status,
    location: plant.location,
    country: plant.country,
    timezone: plant.timezone,
    installedCapacityMw: Number(plant.installedCapacityMw),
    commissionedAt: plant.commissionedAt,
    description: plant.description,
    counts: plant._count,
    createdAt: plant.createdAt,
    updatedAt: plant.updatedAt,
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

export async function list(actor: AuthUser, query: ListPlantsQuery) {
  const { skip, take, page, limit } = getPagination(query);
  const plantIds = allowedPlantIds(actor);

  const where: Prisma.PlantWhereInput = {
    deletedAt: null,
    ...(plantIds !== null ? { id: { in: plantIds } } : {}),
    ...(query.type ? { type: query.type } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { code: { contains: query.search, mode: 'insensitive' } },
            { location: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const field = sortField(query.sort, SORTABLE, 'name');
  const direction = sortOrder(query.sort);

  const [items, total] = await Promise.all([
    repository.findPlants(where, skip, take, { [field]: direction }),
    repository.countPlants(where),
  ]);

  return { items: items.map(serializePlant), meta: buildPaginationMeta(total, page, limit) };
}

export async function getById(actor: AuthUser, id: string) {
  const plant = await repository.findPlant(id);
  if (!plant) throw new NotFoundError('Plant');
  assertPlantAccess(actor, id);
  return serializePlant(plant);
}

export async function create(input: CreatePlantInput, context: ServiceContext) {
  if (!context.actor.isSuperAdmin) {
    throw new ForbiddenError('Only a Super Administrator can create plants');
  }

  const existing = await repository.findPlantByCode(input.code);
  if (existing) {
    throw new ConflictError('A plant with this code already exists');
  }

  const plant = await repository.createPlant({
    code: input.code,
    name: input.name,
    type: input.type,
    status: input.status,
    location: input.location ?? null,
    country: input.country ?? null,
    timezone: input.timezone,
    installedCapacityMw: input.installedCapacityMw,
    commissionedAt: input.commissionedAt ?? null,
    description: input.description ?? null,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'plant.created',
    entityType: 'Plant',
    entityId: plant.id,
    after: serializePlant(plant),
  });

  return serializePlant(plant);
}

export async function update(id: string, input: UpdatePlantInput, context: ServiceContext) {
  const existing = await repository.findPlant(id);
  if (!existing) throw new NotFoundError('Plant');

  assertPlantAccess(context.actor, id);

  if (input.code && input.code !== existing.code) {
    const duplicate = await repository.findPlantByCode(input.code);
    if (duplicate) throw new ConflictError('A plant with this code already exists');
  }

  const plant = await repository.updatePlant(id, input);

  await recordAudit({
    ...auditMeta(context),
    action: 'plant.updated',
    entityType: 'Plant',
    entityId: id,
    before: serializePlant(existing),
    after: serializePlant(plant),
  });

  return serializePlant(plant);
}

export async function archive(id: string, context: ServiceContext): Promise<void> {
  if (!context.actor.isSuperAdmin) {
    throw new ForbiddenError('Only a Super Administrator can archive plants');
  }

  const existing = await repository.findPlant(id);
  if (!existing) throw new NotFoundError('Plant');

  if (existing._count.units > 0) {
    throw new BadRequestError(
      'Plant still has units. Decommission or remove all units before archiving.',
      { unitCount: existing._count.units },
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.plant.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'DECOMMISSIONED' },
    });
    await tx.auditLog.create({
      data: {
        ...auditMeta(context),
        action: 'plant.archived',
        entityType: 'Plant',
        entityId: id,
        before: serializePlant(existing),
      },
    });
  });
}
