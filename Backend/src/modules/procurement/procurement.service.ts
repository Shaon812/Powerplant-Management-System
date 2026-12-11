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
import { auditMeta, toNumber } from '../../lib/serialize.ts';
import { allowedPlantIds, assertPlantAccess } from '../../middleware/plant-scope.ts';
import type { AuthUser } from '../../types/auth.ts';
import * as repository from './procurement.repository.ts';
import type {
  CreatePurchaseOrderInput,
  CreateRequisitionInput,
  CreateSupplierContactInput,
  CreateSupplierInput,
  CreateSupplierRatingInput,
  ListPurchaseOrdersQuery,
  ListRequisitionsQuery,
  ListSuppliersQuery,
  UpdatePurchaseOrderInput,
  UpdateRequisitionInput,
  UpdateSupplierInput,
} from './procurement.validation.ts';

function decimal(value: { toString(): string } | null | undefined): number | null {
  return toNumber(value);
}

function serializeRequisition<T extends {
  totalEstimate: unknown;
  items: Array<{ quantity: unknown; estimatedUnitCost: unknown }>;
}>(requisition: T) {
  return {
    ...requisition,
    totalEstimate: decimal(requisition.totalEstimate as { toString(): string } | null),
    items: requisition.items.map((line) => ({
      ...line,
      quantity: decimal(line.quantity as { toString(): string }) ?? 0,
      estimatedUnitCost: decimal(line.estimatedUnitCost as { toString(): string } | null),
    })),
  };
}

function serializePurchaseOrder<T extends {
  totalAmount: unknown;
  items: Array<{ quantity: unknown; unitPrice: unknown; receivedQuantity: unknown }>;
}>(purchaseOrder: T) {
  return {
    ...purchaseOrder,
    totalAmount: decimal(purchaseOrder.totalAmount as { toString(): string } | null),
    items: purchaseOrder.items.map((line) => ({
      ...line,
      quantity: decimal(line.quantity as { toString(): string }) ?? 0,
      unitPrice: decimal(line.unitPrice as { toString(): string }) ?? 0,
      receivedQuantity: decimal(line.receivedQuantity as { toString(): string }) ?? 0,
    })),
  };
}

async function assertRequisitionPlant(actor: AuthUser, id: string) {
  const requisition = await repository.findRequisitionBasic(id);
  if (!requisition) throw new NotFoundError('Purchase requisition');
  assertPlantAccess(actor, requisition.plantId);
  return requisition;
}

async function assertPurchaseOrderPlant(actor: AuthUser, id: string) {
  const purchaseOrder = await repository.findPurchaseOrder(id);
  if (!purchaseOrder) throw new NotFoundError('Purchase order');
  assertPlantAccess(actor, purchaseOrder.plantId);
  return purchaseOrder;
}

// ---------------------------------------------------------------------------
// Suppliers
// ---------------------------------------------------------------------------

const SUPPLIER_SORTABLE = ['name', 'code', 'createdAt'];

export async function listSuppliers(_actor: AuthUser, query: ListSuppliersQuery) {
  const { skip, take, page, limit } = getPagination(query);
  const where: Prisma.SupplierWhereInput = {
    ...(query.isActive ? { isActive: query.isActive === 'true' } : {}),
    ...(query.search
      ? {
          OR: [
            { code: { contains: query.search, mode: 'insensitive' } },
            { name: { contains: query.search, mode: 'insensitive' } },
            { email: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const field = sortField(query.sort, SUPPLIER_SORTABLE, 'name');
  const direction = sortOrder(query.sort);

  const [items, total] = await Promise.all([
    repository.listSuppliers(where, skip, take, { [field]: direction }),
    repository.countSuppliers(where),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getSupplier(_actor: AuthUser, id: string) {
  const supplier = await repository.findSupplier(id);
  if (!supplier) throw new NotFoundError('Supplier');
  return supplier;
}

export async function createSupplier(input: CreateSupplierInput, context: ServiceContext) {
  try {
    const supplier = await prisma.supplier.create({
      data: {
        code: input.code,
        name: input.name,
        contactName: input.contactName ?? null,
        email: input.email ?? null,
        phone: input.phone ?? null,
        address: input.address ?? null,
        taxId: input.taxId ?? null,
        isActive: input.isActive,
      },
      include: repository.supplierInclude,
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'supplier.created',
      entityType: 'Supplier',
      entityId: supplier.id,
      after: supplier,
    });

    return supplier;
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      throw new ConflictError('A supplier with this code already exists');
    }
    throw error;
  }
}

export async function updateSupplier(
  id: string,
  input: UpdateSupplierInput,
  context: ServiceContext,
) {
  const existing = await repository.findSupplier(id);
  if (!existing) throw new NotFoundError('Supplier');

  const supplier = await prisma.supplier.update({
    where: { id },
    data: {
      ...(input.code !== undefined ? { code: input.code } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.contactName !== undefined ? { contactName: input.contactName } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.address !== undefined ? { address: input.address } : {}),
      ...(input.taxId !== undefined ? { taxId: input.taxId } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: repository.supplierInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'supplier.updated',
    entityType: 'Supplier',
    entityId: id,
    before: existing,
    after: supplier,
  });

  return supplier;
}

export async function createSupplierContact(
  supplierId: string,
  input: CreateSupplierContactInput,
  context: ServiceContext,
) {
  const supplier = await repository.findSupplier(supplierId);
  if (!supplier) throw new NotFoundError('Supplier');

  const contact = await prisma.supplierContact.create({
    data: {
      supplierId,
      name: input.name,
      email: input.email ?? null,
      phone: input.phone ?? null,
      role: input.role ?? null,
    },
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'supplier.contact_created',
    entityType: 'SupplierContact',
    entityId: contact.id,
    after: contact,
  });

  return contact;
}

export async function createSupplierRating(
  supplierId: string,
  input: CreateSupplierRatingInput,
  context: ServiceContext,
) {
  const supplier = await repository.findSupplier(supplierId);
  if (!supplier) throw new NotFoundError('Supplier');

  const rating = await prisma.supplierRating.create({
    data: {
      supplierId,
      score: input.score,
      comment: input.comment ?? null,
      ratedById: context.actor.id,
    },
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'supplier.rated',
    entityType: 'SupplierRating',
    entityId: rating.id,
    after: rating,
  });

  return rating;
}

// ---------------------------------------------------------------------------
// Purchase requisitions
// ---------------------------------------------------------------------------

export async function listRequisitions(actor: AuthUser, query: ListRequisitionsQuery) {
  const { skip, take, page, limit } = getPagination(query);
  if (query.plantId) assertPlantAccess(actor, query.plantId);
  const ids = allowedPlantIds(actor);

  const where: Prisma.PurchaseRequisitionWhereInput = {
    ...(query.plantId ? { plantId: query.plantId } : ids !== null ? { plantId: { in: ids } } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.departmentId ? { departmentId: query.departmentId } : {}),
    ...(query.search ? { code: { contains: query.search, mode: 'insensitive' } } : {}),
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
    repository.listRequisitions(where, skip, take),
    repository.countRequisitions(where),
  ]);
  return {
    items: items.map(serializeRequisition),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function getRequisition(actor: AuthUser, id: string) {
  const requisition = await repository.findRequisition(id);
  if (!requisition) throw new NotFoundError('Purchase requisition');
  assertPlantAccess(actor, requisition.plantId);
  return serializeRequisition(requisition);
}

async function assertDepartment(departmentId: string, plantId: string) {
  const department = await repository.findDepartment(departmentId);
  if (!department) {
    throw new UnprocessableEntityError('Department does not exist', { departmentId });
  }
  if (department.plantId && department.plantId !== plantId) {
    throw new UnprocessableEntityError('Department belongs to a different plant', {
      departmentId,
    });
  }
}

export async function createRequisition(
  input: CreateRequisitionInput,
  context: ServiceContext,
) {
  assertPlantAccess(context.actor, input.plantId);
  if (input.departmentId) await assertDepartment(input.departmentId, input.plantId);

  const code = await nextSequence('PR');
  const totalEstimate = input.items.reduce(
    (sum, line) => sum + line.quantity * (line.estimatedUnitCost ?? 0),
    0,
  );

  const requisition = await prisma.purchaseRequisition.create({
    data: {
      code,
      plantId: input.plantId,
      departmentId: input.departmentId ?? null,
      requestedById: context.actor.id,
      status: input.submit ? 'SUBMITTED' : 'DRAFT',
      neededBy: input.neededBy ?? null,
      justification: input.justification ?? null,
      totalEstimate,
      items: {
        create: input.items.map((line) => ({
          itemId: line.itemId ?? null,
          description: line.description,
          quantity: line.quantity,
          unit: line.unit ?? null,
          estimatedUnitCost: line.estimatedUnitCost ?? null,
        })),
      },
    },
    include: repository.requisitionInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'purchase_requisition.created',
    entityType: 'PurchaseRequisition',
    entityId: requisition.id,
    after: serializeRequisition(requisition),
  });

  return serializeRequisition(requisition);
}

export async function updateRequisition(
  id: string,
  input: UpdateRequisitionInput,
  context: ServiceContext,
) {
  const existing = await repository.findRequisition(id);
  if (!existing) throw new NotFoundError('Purchase requisition');
  assertPlantAccess(context.actor, existing.plantId);
  if (existing.status !== 'DRAFT') {
    throw new ConflictError('Only draft requisitions can be edited');
  }
  if (input.departmentId) await assertDepartment(input.departmentId, existing.plantId);

  const totalEstimate = input.items?.reduce(
    (sum, line) => sum + line.quantity * (line.estimatedUnitCost ?? 0),
    0,
  );

  const requisition = await prisma.$transaction(async (tx) => {
    if (input.items) {
      await tx.purchaseRequisitionItem.deleteMany({ where: { requisitionId: id } });
    }

    return tx.purchaseRequisition.update({
      where: { id },
      data: {
        ...(input.departmentId !== undefined ? { departmentId: input.departmentId } : {}),
        ...(input.neededBy !== undefined ? { neededBy: input.neededBy } : {}),
        ...(input.justification !== undefined ? { justification: input.justification } : {}),
        ...(input.items
          ? {
              totalEstimate,
              items: {
                create: input.items.map((line) => ({
                  itemId: line.itemId ?? null,
                  description: line.description,
                  quantity: line.quantity,
                  unit: line.unit ?? null,
                  estimatedUnitCost: line.estimatedUnitCost ?? null,
                })),
              },
            }
          : {}),
      },
      include: repository.requisitionInclude,
    });
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'purchase_requisition.updated',
    entityType: 'PurchaseRequisition',
    entityId: id,
    before: serializeRequisition(existing),
    after: serializeRequisition(requisition),
  });

  return serializeRequisition(requisition);
}

export async function submitRequisition(id: string, context: ServiceContext) {
  const existing = await assertRequisitionPlant(context.actor, id);
  if (existing.status !== 'DRAFT') {
    throw new ConflictError('Only draft requisitions can be submitted');
  }

  const requisition = await prisma.purchaseRequisition.update({
    where: { id },
    data: { status: 'SUBMITTED' },
    include: repository.requisitionInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'purchase_requisition.submitted',
    entityType: 'PurchaseRequisition',
    entityId: id,
  });

  return serializeRequisition(requisition);
}

export async function decideRequisition(
  id: string,
  decision: 'APPROVED' | 'REJECTED',
  comment: string | undefined,
  context: ServiceContext,
) {
  const existing = await assertRequisitionPlant(context.actor, id);
  if (existing.status !== 'SUBMITTED') {
    throw new ConflictError('Only submitted requisitions can be decided');
  }

  const requisition = await prisma.purchaseRequisition.update({
    where: { id },
    data: { status: decision },
    include: repository.requisitionInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: `purchase_requisition.${decision.toLowerCase()}`,
    entityType: 'PurchaseRequisition',
    entityId: id,
    after: { comment: comment ?? null },
  });

  return serializeRequisition(requisition);
}

export async function cancelRequisition(
  id: string,
  comment: string | undefined,
  context: ServiceContext,
) {
  const existing = await assertRequisitionPlant(context.actor, id);
  if (!['DRAFT', 'SUBMITTED'].includes(existing.status)) {
    throw new ConflictError('Only draft or submitted requisitions can be cancelled');
  }

  const requisition = await prisma.purchaseRequisition.update({
    where: { id },
    data: { status: 'CANCELLED' },
    include: repository.requisitionInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'purchase_requisition.cancelled',
    entityType: 'PurchaseRequisition',
    entityId: id,
    after: { comment: comment ?? null },
  });

  return serializeRequisition(requisition);
}

// ---------------------------------------------------------------------------
// Purchase orders
// ---------------------------------------------------------------------------

export async function listPurchaseOrders(actor: AuthUser, query: ListPurchaseOrdersQuery) {
  const { skip, take, page, limit } = getPagination(query);
  if (query.plantId) assertPlantAccess(actor, query.plantId);
  const ids = allowedPlantIds(actor);

  const where: Prisma.PurchaseOrderWhereInput = {
    ...(query.plantId ? { plantId: query.plantId } : ids !== null ? { plantId: { in: ids } } : {}),
    ...(query.supplierId ? { supplierId: query.supplierId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.search ? { code: { contains: query.search, mode: 'insensitive' } } : {}),
    ...(query.from || query.to
      ? {
          orderDate: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {}),
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    repository.listPurchaseOrders(where, skip, take),
    repository.countPurchaseOrders(where),
  ]);
  return {
    items: items.map(serializePurchaseOrder),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function getPurchaseOrder(actor: AuthUser, id: string) {
  return serializePurchaseOrder(await assertPurchaseOrderPlant(actor, id));
}

export async function createPurchaseOrder(
  input: CreatePurchaseOrderInput,
  context: ServiceContext,
) {
  assertPlantAccess(context.actor, input.plantId);

  const supplier = await repository.findSupplier(input.supplierId);
  if (!supplier) {
    throw new UnprocessableEntityError('Supplier does not exist', { supplierId: input.supplierId });
  }
  if (!supplier.isActive) throw new ConflictError('Supplier is inactive');

  if (input.requisitionId) {
    const requisition = await repository.findRequisitionBasic(input.requisitionId);
    if (!requisition || requisition.plantId !== input.plantId) {
      throw new UnprocessableEntityError('Requisition does not belong to this plant');
    }
    if (!['APPROVED', 'CONVERTED'].includes(requisition.status)) {
      throw new ConflictError('Requisition must be approved before creating a purchase order');
    }
  }

  const code = await nextSequence('PO');
  const totalAmount = input.items.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);

  const purchaseOrder = await prisma.$transaction(async (tx) => {
    const created = await tx.purchaseOrder.create({
      data: {
        code,
        supplierId: input.supplierId,
        requisitionId: input.requisitionId ?? null,
        plantId: input.plantId,
        status: input.submit ? 'PENDING_APPROVAL' : 'DRAFT',
        orderDate: input.orderDate,
        expectedDate: input.expectedDate ?? null,
        totalAmount,
        currency: input.currency,
        createdById: context.actor.id,
        items: {
          create: input.items.map((line) => ({
            itemId: line.itemId ?? null,
            description: line.description,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
          })),
        },
      },
      include: repository.purchaseOrderInclude,
    });

    if (input.requisitionId) {
      await tx.purchaseRequisition.update({
        where: { id: input.requisitionId },
        data: { status: 'CONVERTED' },
      });
    }

    return created;
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'purchase_order.created',
    entityType: 'PurchaseOrder',
    entityId: purchaseOrder.id,
    after: serializePurchaseOrder(purchaseOrder),
  });

  return serializePurchaseOrder(purchaseOrder);
}

export async function updatePurchaseOrder(
  id: string,
  input: UpdatePurchaseOrderInput,
  context: ServiceContext,
) {
  const existing = await assertPurchaseOrderPlant(context.actor, id);
  if (existing.status !== 'DRAFT') {
    throw new ConflictError('Only draft purchase orders can be edited');
  }

  const purchaseOrder = await prisma.$transaction(async (tx) => {
    if (input.items) {
      await tx.purchaseOrderItem.deleteMany({ where: { purchaseOrderId: id } });
    }

    return tx.purchaseOrder.update({
      where: { id },
      data: {
        ...(input.expectedDate !== undefined ? { expectedDate: input.expectedDate } : {}),
        ...(input.currency !== undefined ? { currency: input.currency } : {}),
        ...(input.items
          ? {
              totalAmount: input.items.reduce(
                (sum, line) => sum + line.quantity * line.unitPrice,
                0,
              ),
              items: {
                create: input.items.map((line) => ({
                  itemId: line.itemId ?? null,
                  description: line.description,
                  quantity: line.quantity,
                  unitPrice: line.unitPrice,
                })),
              },
            }
          : {}),
      },
      include: repository.purchaseOrderInclude,
    });
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'purchase_order.updated',
    entityType: 'PurchaseOrder',
    entityId: id,
    before: serializePurchaseOrder(existing),
    after: serializePurchaseOrder(purchaseOrder),
  });

  return serializePurchaseOrder(purchaseOrder);
}

export async function submitPurchaseOrder(id: string, context: ServiceContext) {
  const existing = await assertPurchaseOrderPlant(context.actor, id);
  if (existing.status !== 'DRAFT') {
    throw new ConflictError('Only draft purchase orders can be submitted');
  }

  const purchaseOrder = await prisma.purchaseOrder.update({
    where: { id },
    data: { status: 'PENDING_APPROVAL' },
    include: repository.purchaseOrderInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'purchase_order.submitted',
    entityType: 'PurchaseOrder',
    entityId: id,
  });

  return serializePurchaseOrder(purchaseOrder);
}

export async function decidePurchaseOrder(
  id: string,
  decision: 'APPROVED' | 'REJECTED',
  comment: string | undefined,
  context: ServiceContext,
) {
  const existing = await assertPurchaseOrderPlant(context.actor, id);
  if (existing.status !== 'PENDING_APPROVAL') {
    throw new ConflictError('Only purchase orders pending approval can be decided');
  }

  const purchaseOrder = await prisma.purchaseOrder.update({
    where: { id },
    data: {
      status: decision === 'APPROVED' ? 'APPROVED' : 'CANCELLED',
      approvedById: decision === 'APPROVED' ? context.actor.id : null,
    },
    include: repository.purchaseOrderInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: `purchase_order.${decision.toLowerCase()}`,
    entityType: 'PurchaseOrder',
    entityId: id,
    after: { comment: comment ?? null },
  });

  return serializePurchaseOrder(purchaseOrder);
}

export async function sendPurchaseOrder(
  id: string,
  comment: string | undefined,
  context: ServiceContext,
) {
  const existing = await assertPurchaseOrderPlant(context.actor, id);
  if (existing.status !== 'APPROVED') {
    throw new ConflictError('Only approved purchase orders can be sent');
  }

  const purchaseOrder = await prisma.purchaseOrder.update({
    where: { id },
    data: { status: 'SENT' },
    include: repository.purchaseOrderInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'purchase_order.sent',
    entityType: 'PurchaseOrder',
    entityId: id,
    after: { comment: comment ?? null },
  });

  return serializePurchaseOrder(purchaseOrder);
}

export async function cancelPurchaseOrder(
  id: string,
  comment: string | undefined,
  context: ServiceContext,
) {
  const existing = await assertPurchaseOrderPlant(context.actor, id);
  if (['RECEIVED', 'CLOSED', 'CANCELLED'].includes(existing.status)) {
    throw new ConflictError('This purchase order can no longer be cancelled');
  }

  const purchaseOrder = await prisma.purchaseOrder.update({
    where: { id },
    data: { status: 'CANCELLED' },
    include: repository.purchaseOrderInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'purchase_order.cancelled',
    entityType: 'PurchaseOrder',
    entityId: id,
    after: { comment: comment ?? null },
  });

  return serializePurchaseOrder(purchaseOrder);
}
