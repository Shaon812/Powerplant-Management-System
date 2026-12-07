import type { Prisma } from '../../generated/prisma/client.ts';
import { recordAudit } from '../../lib/audit.ts';
import type { ServiceContext } from '../../lib/context.ts';
import { ConflictError, NotFoundError } from '../../lib/errors.ts';
import { buildPaginationMeta, getPagination, sortField, sortOrder } from '../../lib/pagination.ts';
import { prisma } from '../../lib/prisma.ts';
import { allowedPlantIds, assertPlantAccess } from '../../middleware/plant-scope.ts';
import type { AuthUser } from '../../types/auth.ts';
import * as plantsRepository from '../plants/plants.repository.ts';
import * as repository from './units.repository.ts';
import type { CreateUnitInput, ListUnitsQuery, UpdateUnitInput } from './units.validation.ts';

const SORTABLE = ['name', 'code', 'capacityMw', 'status', 'createdAt'];

function serializeUnit(unit: repository.UnitDetail) {
  return {
    id: unit.id,
    plantId: unit.plantId,
    plant: unit.plant,
    code: unit.code,
    name: unit.name,
    capacityMw: Number(unit.capacityMw),
    status: unit.status,
    commissionedAt: unit.commissionedAt,
    description: unit.description,
    counts: unit._count,
    createdAt: unit.createdAt,
    updatedAt: unit.updatedAt,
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

export async function list(actor: AuthUser, query: ListUnitsQuery) {
  const { skip, take, page, limit } = getPagination(query);
  const plantIds = allowedPlantIds(actor);

  if (query.plantId) assertPlantAccess(actor, query.plantId);

  const where: Prisma.UnitWhereInput = {
    ...(query.plantId
      ? { plantId: query.plantId }
      : plantIds !== null
        ? { plantId: { in: plantIds } }
        : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { code: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const field = sortField(query.sort, SORTABLE, 'name');
  const direction = sortOrder(query.sort);

  const [items, total] = await Promise.all([
    repository.findUnits(where, skip, take, { [field]: direction }),
    repository.countUnits(where),
  ]);

  return { items: items.map(serializeUnit), meta: buildPaginationMeta(total, page, limit) };
}

export async function getById(actor: AuthUser, id: string) {
  const unit = await repository.findUnit(id);
  if (!unit) throw new NotFoundError('Unit');
  assertPlantAccess(actor, unit.plantId);
  return serializeUnit(unit);
}

export async function create(input: CreateUnitInput, context: ServiceContext) {
  assertPlantAccess(context.actor, input.plantId);

  const plant = await plantsRepository.findPlant(input.plantId);
  if (!plant) throw new NotFoundError('Plant');

  const duplicate = await repository.findUnitByCode(input.plantId, input.code);
  if (duplicate) {
    throw new ConflictError('A unit with this code already exists in the plant');
  }

  const unit = await repository.createUnit({
    plant: { connect: { id: input.plantId } },
    code: input.code,
    name: input.name,
    capacityMw: input.capacityMw,
    status: input.status,
    commissionedAt: input.commissionedAt ?? null,
    description: input.description ?? null,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'unit.created',
    entityType: 'Unit',
    entityId: unit.id,
    after: serializeUnit(unit),
  });

  return serializeUnit(unit);
}

export async function update(id: string, input: UpdateUnitInput, context: ServiceContext) {
  const existing = await repository.findUnit(id);
  if (!existing) throw new NotFoundError('Unit');
  assertPlantAccess(context.actor, existing.plantId);

  if (input.code && input.code !== existing.code) {
    const duplicate = await repository.findUnitByCode(existing.plantId, input.code);
    if (duplicate) {
      throw new ConflictError('A unit with this code already exists in the plant');
    }
  }

  const unit = await repository.updateUnit(id, input);

  await recordAudit({
    ...auditMeta(context),
    action: 'unit.updated',
    entityType: 'Unit',
    entityId: id,
    before: serializeUnit(existing),
    after: serializeUnit(unit),
  });

  return serializeUnit(unit);
}

export async function remove(id: string, context: ServiceContext): Promise<void> {
  const existing = await repository.findUnit(id);
  if (!existing) throw new NotFoundError('Unit');
  assertPlantAccess(context.actor, existing.plantId);

  await prisma.$transaction(async (tx) => {
    await tx.unit.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        ...auditMeta(context),
        action: 'unit.deleted',
        entityType: 'Unit',
        entityId: id,
        before: serializeUnit(existing),
      },
    });
  });
}
