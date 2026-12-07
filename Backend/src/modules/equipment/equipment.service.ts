import { Prisma } from '../../generated/prisma/client.ts';
import { recordAudit } from '../../lib/audit.ts';
import type { ServiceContext } from '../../lib/context.ts';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnprocessableEntityError,
} from '../../lib/errors.ts';
import { buildPaginationMeta, getPagination, sortField, sortOrder } from '../../lib/pagination.ts';
import { prisma } from '../../lib/prisma.ts';
import { allowedPlantIds, assertPlantAccess } from '../../middleware/plant-scope.ts';
import type { AuthUser } from '../../types/auth.ts';
import * as repository from './equipment.repository.ts';
import type {
  CreateEquipmentCategoryInput,
  CreateEquipmentInput,
  ListEquipmentQuery,
  UpdateEquipmentInput,
} from './equipment.validation.ts';

const SORTABLE = ['name', 'code', 'status', 'criticality', 'createdAt'];

type DetailEquipment = repository.EquipmentDetail;

function serializeEquipment(equipment: DetailEquipment) {
  return {
    id: equipment.id,
    plantId: equipment.plantId,
    plant: equipment.plant,
    unitId: equipment.unitId,
    unit: equipment.unit,
    systemId: equipment.systemId,
    system: equipment.system,
    categoryId: equipment.categoryId,
    category: equipment.category,
    code: equipment.code,
    name: equipment.name,
    manufacturer: equipment.manufacturer,
    model: equipment.model,
    serialNumber: equipment.serialNumber,
    installedAt: equipment.installedAt,
    ratedCapacity: equipment.ratedCapacity === null ? null : Number(equipment.ratedCapacity),
    criticality: equipment.criticality,
    condition: equipment.condition,
    status: equipment.status,
    parentId: equipment.parentId,
    parent: equipment.parent,
    warrantyExpiresAt: equipment.warrantyExpiresAt,
    specifications: equipment.specifications,
    notes: equipment.notes,
    childCount: equipment._count.children,
    statusHistory: equipment.statusHistory,
    createdAt: equipment.createdAt,
    updatedAt: equipment.updatedAt,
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

function jsonValue(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

async function validateRelations(input: {
  plantId: string;
  unitId?: string | null;
  systemId?: string | null;
  categoryId?: string;
  parentId?: string | null;
}): Promise<void> {
  if (input.categoryId) {
    const category = await repository.findCategory(input.categoryId);
    if (!category) {
      throw new UnprocessableEntityError('Equipment category does not exist', {
        categoryId: input.categoryId,
      });
    }
  }

  if (input.unitId) {
    const count = await repository.countUnitsInPlant(input.plantId, [input.unitId]);
    if (count !== 1) {
      throw new UnprocessableEntityError('Unit does not belong to the specified plant', {
        unitId: input.unitId,
      });
    }
  }

  if (input.systemId) {
    const count = await repository.countSystemsInPlant(input.plantId, [input.systemId]);
    if (count !== 1) {
      throw new UnprocessableEntityError('System does not belong to the specified plant', {
        systemId: input.systemId,
      });
    }
  }

  if (input.parentId) {
    const parent = await repository.findEquipmentById(input.parentId);
    if (!parent) {
      throw new UnprocessableEntityError('Parent equipment does not exist', {
        parentId: input.parentId,
      });
    }
    if (parent.plantId !== input.plantId) {
      throw new UnprocessableEntityError('Parent equipment belongs to a different plant', {
        parentId: input.parentId,
      });
    }
  }
}

export async function list(actor: AuthUser, query: ListEquipmentQuery) {
  const { skip, take, page, limit } = getPagination(query);
  const plantIds = allowedPlantIds(actor);

  if (query.plantId) assertPlantAccess(actor, query.plantId);

  const where: Prisma.EquipmentWhereInput = {
    deletedAt: null,
    ...(query.plantId
      ? { plantId: query.plantId }
      : plantIds !== null
        ? { plantId: { in: plantIds } }
        : {}),
    ...(query.unitId ? { unitId: query.unitId } : {}),
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.criticality ? { criticality: query.criticality } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { code: { contains: query.search, mode: 'insensitive' } },
            { serialNumber: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const field = sortField(query.sort, SORTABLE, 'name');
  const direction = sortOrder(query.sort);

  const [items, total] = await Promise.all([
    repository.findEquipment(where, skip, take, { [field]: direction }),
    repository.countEquipment(where),
  ]);

  return {
    items: items.map((item) => ({
      id: item.id,
      plantId: item.plantId,
      plant: item.plant,
      unitId: item.unitId,
      unit: item.unit,
      systemId: item.systemId,
      system: item.system,
      categoryId: item.categoryId,
      category: item.category,
      code: item.code,
      name: item.name,
      criticality: item.criticality,
      condition: item.condition,
      status: item.status,
      ratedCapacity: item.ratedCapacity === null ? null : Number(item.ratedCapacity),
      childCount: item._count.children,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    })),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function getById(actor: AuthUser, id: string) {
  const equipment = await repository.findEquipmentById(id);
  if (!equipment) throw new NotFoundError('Equipment');
  assertPlantAccess(actor, equipment.plantId);
  return serializeEquipment(equipment);
}

export async function create(input: CreateEquipmentInput, context: ServiceContext) {
  assertPlantAccess(context.actor, input.plantId);

  await validateRelations({
    plantId: input.plantId,
    unitId: input.unitId,
    systemId: input.systemId,
    categoryId: input.categoryId,
    parentId: input.parentId,
  });

  try {
    const equipment = await prisma.equipment.create({
      data: {
        plant: { connect: { id: input.plantId } },
        ...(input.unitId ? { unit: { connect: { id: input.unitId } } } : {}),
        ...(input.systemId ? { system: { connect: { id: input.systemId } } } : {}),
        category: { connect: { id: input.categoryId } },
        ...(input.parentId ? { parent: { connect: { id: input.parentId } } } : {}),
        code: input.code,
        name: input.name,
        manufacturer: input.manufacturer ?? null,
        model: input.model ?? null,
        serialNumber: input.serialNumber ?? null,
        installedAt: input.installedAt ?? null,
        ratedCapacity: input.ratedCapacity ?? null,
        criticality: input.criticality,
        condition: input.condition,
        status: input.status,
        warrantyExpiresAt: input.warrantyExpiresAt ?? null,
        specifications:
          input.specifications === undefined ? undefined : jsonValue(input.specifications),
        notes: input.notes ?? null,
        statusHistory: {
          create: {
            status: input.status,
            condition: input.condition,
            reason: 'Initial registration',
            changedById: context.actor.id,
          },
        },
      },
      include: repository.equipmentDetailInclude,
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'equipment.created',
      entityType: 'Equipment',
      entityId: equipment.id,
      after: serializeEquipment(equipment),
    });

    return serializeEquipment(equipment);
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      (error as { code?: string }).code === 'P2002'
    ) {
      throw new ConflictError('Equipment with this code already exists');
    }
    throw error;
  }
}

export async function update(id: string, input: UpdateEquipmentInput, context: ServiceContext) {
  const existing = await repository.findEquipmentById(id);
  if (!existing) throw new NotFoundError('Equipment');
  assertPlantAccess(context.actor, existing.plantId);

  await validateRelations({
    plantId: existing.plantId,
    unitId: input.unitId,
    systemId: input.systemId,
    categoryId: input.categoryId,
    parentId: input.parentId,
  });

  if (input.parentId === id) {
    throw new BadRequestError('Equipment cannot be its own parent');
  }

  if (input.code && input.code !== existing.code) {
    const duplicate = await prisma.equipment.findUnique({ where: { code: input.code } });
    if (duplicate) throw new ConflictError('Equipment with this code already exists');
  }

  const data: Prisma.EquipmentUpdateInput = {
    ...(input.categoryId ? { category: { connect: { id: input.categoryId } } } : {}),
    ...(input.code !== undefined ? { code: input.code } : {}),
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.manufacturer !== undefined ? { manufacturer: input.manufacturer } : {}),
    ...(input.model !== undefined ? { model: input.model } : {}),
    ...(input.serialNumber !== undefined ? { serialNumber: input.serialNumber } : {}),
    ...(input.installedAt !== undefined ? { installedAt: input.installedAt } : {}),
    ...(input.ratedCapacity !== undefined ? { ratedCapacity: input.ratedCapacity } : {}),
    ...(input.criticality !== undefined ? { criticality: input.criticality } : {}),
    ...(input.condition !== undefined ? { condition: input.condition } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.warrantyExpiresAt !== undefined
      ? { warrantyExpiresAt: input.warrantyExpiresAt }
      : {}),
    ...(input.specifications !== undefined
      ? {
          specifications:
            input.specifications === null ? Prisma.DbNull : jsonValue(input.specifications),
        }
      : {}),
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    ...(input.unitId !== undefined
      ? input.unitId
        ? { unit: { connect: { id: input.unitId } } }
        : { unit: { disconnect: true } }
      : {}),
    ...(input.systemId !== undefined
      ? input.systemId
        ? { system: { connect: { id: input.systemId } } }
        : { system: { disconnect: true } }
      : {}),
    ...(input.parentId !== undefined
      ? input.parentId
        ? { parent: { connect: { id: input.parentId } } }
        : { parent: { disconnect: true } }
      : {}),
  };

  const statusChanged =
    (input.status !== undefined && input.status !== existing.status) ||
    (input.condition !== undefined && input.condition !== existing.condition);

  const equipment = await prisma.$transaction(async (tx) => {
    const updated = await tx.equipment.update({
      where: { id },
      data,
      include: repository.equipmentDetailInclude,
    });

    if (statusChanged) {
      await tx.equipmentStatusHistory.create({
        data: {
          equipmentId: id,
          status: updated.status,
          condition: updated.condition,
          reason: 'Updated via API',
          changedById: context.actor.id,
        },
      });
    }

    return updated;
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'equipment.updated',
    entityType: 'Equipment',
    entityId: id,
    before: serializeEquipment(existing),
    after: serializeEquipment(equipment),
  });

  return serializeEquipment(equipment);
}

export async function remove(id: string, context: ServiceContext): Promise<void> {
  const existing = await repository.findEquipmentById(id);
  if (!existing) throw new NotFoundError('Equipment');
  assertPlantAccess(context.actor, existing.plantId);

  if (existing._count.children > 0) {
    throw new ConflictError('Equipment with child equipment cannot be deleted');
  }

  await prisma.$transaction(async (tx) => {
    await tx.equipment.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'RETIRED' },
    });
    await tx.auditLog.create({
      data: {
        ...auditMeta(context),
        action: 'equipment.archived',
        entityType: 'Equipment',
        entityId: id,
        before: serializeEquipment(existing),
      },
    });
  });
}

export async function listCategories() {
  const categories = await repository.listCategories();
  return categories.map((category) => ({
    id: category.id,
    code: category.code,
    name: category.name,
    description: category.description,
    parentId: category.parentId,
    equipmentCount: category._count.equipment,
  }));
}

export async function createCategory(input: CreateEquipmentCategoryInput, context: ServiceContext) {
  if (input.parentId) {
    const parent = await repository.findCategory(input.parentId);
    if (!parent) {
      throw new UnprocessableEntityError('Parent category does not exist', {
        parentId: input.parentId,
      });
    }
  }

  try {
    const category = await repository.createCategory({
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      ...(input.parentId ? { parent: { connect: { id: input.parentId } } } : {}),
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'equipment_category.created',
      entityType: 'EquipmentCategory',
      entityId: category.id,
      after: { code: category.code, name: category.name, parentId: category.parentId },
    });

    return {
      id: category.id,
      code: category.code,
      name: category.name,
      description: category.description,
      parentId: category.parentId,
      equipmentCount: category._count.equipment,
    };
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      (error as { code?: string }).code === 'P2002'
    ) {
      throw new ConflictError('A category with this code already exists');
    }
    throw error;
  }
}
