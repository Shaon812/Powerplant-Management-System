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
import * as repository from './inventory.repository.ts';
import type {
  AdjustStockInput,
  CreateGoodsIssueInput,
  CreateGoodsReceiptInput,
  CreateItemInput,
  CreateReservationInput,
  CreateWarehouseInput,
  IssueStockInput,
  ListItemsQuery,
  ListTransactionsQuery,
  ReceiveStockInput,
  TransferStockInput,
  UpdateItemInput,
  UpdateWarehouseInput,
} from './inventory.validation.ts';

function serializeStock<T extends { quantity: unknown; reservedQuantity?: unknown }>(stock: T) {
  return {
    ...stock,
    quantity: toNumber(stock.quantity as { toString(): string }) ?? 0,
    ...(stock.reservedQuantity !== undefined
      ? { reservedQuantity: toNumber(stock.reservedQuantity as { toString(): string }) ?? 0 }
      : {}),
  };
}

function serializeItem<T extends {
  minStock: unknown;
  reorderLevel: unknown;
  unitCost: unknown;
  stocks?: Array<{ quantity: unknown; reservedQuantity: unknown }>;
}>(item: T) {
  const stocks = item.stocks?.map(serializeStock) ?? [];
  const totalQuantity = stocks.reduce((sum, stock) => sum + stock.quantity, 0);
  const reorderLevel = toNumber(item.reorderLevel as { toString(): string }) ?? 0;

  return {
    ...item,
    minStock: toNumber(item.minStock as { toString(): string }) ?? 0,
    reorderLevel,
    unitCost: toNumber(item.unitCost as { toString(): string }) ?? 0,
    stocks,
    totalQuantity,
    isLowStock: totalQuantity <= reorderLevel,
  };
}

function serializeTransaction<T extends { quantity: unknown; balanceAfter: unknown }>(
  transaction: T,
) {
  return {
    ...transaction,
    quantity: toNumber(transaction.quantity as { toString(): string }) ?? 0,
    balanceAfter: toNumber(transaction.balanceAfter as { toString(): string }) ?? 0,
  };
}

function serializeReservation<T extends { quantity: unknown }>(reservation: T) {
  return {
    ...reservation,
    quantity: toNumber(reservation.quantity as { toString(): string }) ?? 0,
  };
}

function serializeGoodsDocument<T extends { items: Array<{ quantity: unknown; unitCost?: unknown }> }>(
  document: T,
) {
  return {
    ...document,
    items: document.items.map((line) => ({
      ...line,
      quantity: toNumber(line.quantity as { toString(): string }) ?? 0,
      ...(line.unitCost !== undefined
        ? { unitCost: toNumber(line.unitCost as { toString(): string }) ?? 0 }
        : {}),
    })),
  };
}

async function getAccessibleWarehouse(actor: AuthUser, warehouseId: string) {
  const warehouse = await repository.findWarehouse(warehouseId);
  if (!warehouse) throw new NotFoundError('Warehouse');
  assertPlantAccess(actor, warehouse.plantId);
  return warehouse;
}

function scopeWarehouses(actor: AuthUser, plantId?: string): Prisma.WarehouseWhereInput {
  if (plantId) {
    assertPlantAccess(actor, plantId);
    return { plantId };
  }
  const ids = allowedPlantIds(actor);
  return ids === null ? {} : { plantId: { in: ids } };
}

// ---------------------------------------------------------------------------
// Warehouses
// ---------------------------------------------------------------------------

export async function listWarehouses(
  actor: AuthUser,
  query: { plantId?: string; isActive?: 'true' | 'false' },
) {
  return repository.listWarehouses({
    ...scopeWarehouses(actor, query.plantId),
    ...(query.isActive ? { isActive: query.isActive === 'true' } : {}),
  });
}

export async function createWarehouse(input: CreateWarehouseInput, context: ServiceContext) {
  assertPlantAccess(context.actor, input.plantId);

  try {
    const warehouse = await prisma.warehouse.create({
      data: {
        plantId: input.plantId,
        code: input.code,
        name: input.name,
        location: input.location ?? null,
        isActive: input.isActive,
      },
      include: repository.warehouseInclude,
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'warehouse.created',
      entityType: 'Warehouse',
      entityId: warehouse.id,
      after: warehouse,
    });

    return warehouse;
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      throw new ConflictError('A warehouse with this code already exists in the plant');
    }
    throw error;
  }
}

export async function updateWarehouse(
  id: string,
  input: UpdateWarehouseInput,
  context: ServiceContext,
) {
  const existing = await getAccessibleWarehouse(context.actor, id);

  const warehouse = await prisma.warehouse.update({
    where: { id },
    data: {
      ...(input.code !== undefined ? { code: input.code } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.location !== undefined ? { location: input.location } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: repository.warehouseInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'warehouse.updated',
    entityType: 'Warehouse',
    entityId: id,
    before: existing,
    after: warehouse,
  });

  return warehouse;
}

// ---------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------

const ITEM_SORTABLE = ['name', 'code', 'category', 'createdAt', 'unitCost'];

export async function listItems(actor: AuthUser, query: ListItemsQuery) {
  const { skip, take, page, limit } = getPagination(query);

  let allowedItemIds: string[] | undefined;
  if (query.warehouseId) {
    const warehouse = await getAccessibleWarehouse(actor, query.warehouseId);
    const stocks = await prisma.inventoryStock.findMany({
      where: { warehouseId: warehouse.id },
      select: { itemId: true },
    });
    allowedItemIds = stocks.map((stock) => stock.itemId);
    if (allowedItemIds.length === 0) {
      return { items: [], meta: buildPaginationMeta(0, page, limit) };
    }
  }

  const where: Prisma.InventoryItemWhereInput = {
    ...(allowedItemIds ? { id: { in: allowedItemIds } } : {}),
    ...(query.category ? { category: query.category } : {}),
    ...(query.isActive ? { isActive: query.isActive === 'true' } : {}),
    ...(query.isCritical ? { isCritical: query.isCritical === 'true' } : {}),
    ...(query.search
      ? {
          OR: [
            { code: { contains: query.search, mode: 'insensitive' } },
            { name: { contains: query.search, mode: 'insensitive' } },
            { description: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  if (query.lowStockOnly === 'true') {
    const candidates = await prisma.inventoryItem.findMany({
      where,
      include: repository.itemInclude,
    });
    const filtered = candidates
      .map(serializeItem)
      .filter((item) => item.isLowStock)
      .sort((a, b) => a.name.localeCompare(b.name));
    return {
      items: filtered.slice(skip, skip + take),
      meta: buildPaginationMeta(filtered.length, page, limit),
    };
  }

  const field = sortField(query.sort, ITEM_SORTABLE, 'name');
  const direction = sortOrder(query.sort);

  const [items, total] = await Promise.all([
    repository.listItems(where, skip, take, { [field]: direction }),
    repository.countItems(where),
  ]);

  return { items: items.map(serializeItem), meta: buildPaginationMeta(total, page, limit) };
}

export async function getItem(actor: AuthUser, id: string) {
  const item = await repository.findItem(id);
  if (!item) throw new NotFoundError('Inventory item');

  const plantIds = allowedPlantIds(actor);
  if (plantIds !== null) {
    const visible = item.stocks.some((stock) => plantIds.includes(stock.warehouse.plantId));
    if (!visible) throw new NotFoundError('Inventory item');
  }

  return serializeItem(item);
}

export async function createItem(input: CreateItemInput, context: ServiceContext) {
  try {
    const item = await prisma.inventoryItem.create({
      data: {
        code: input.code,
        name: input.name,
        category: input.category,
        unit: input.unit,
        description: input.description ?? null,
        minStock: input.minStock,
        reorderLevel: input.reorderLevel,
        unitCost: input.unitCost,
        isCritical: input.isCritical,
        isActive: input.isActive,
      },
      include: repository.itemInclude,
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'inventory_item.created',
      entityType: 'InventoryItem',
      entityId: item.id,
      after: serializeItem(item),
    });

    return serializeItem(item);
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      throw new ConflictError('An inventory item with this code already exists');
    }
    throw error;
  }
}

export async function updateItem(id: string, input: UpdateItemInput, context: ServiceContext) {
  const existing = await repository.findItem(id);
  if (!existing) throw new NotFoundError('Inventory item');

  const item = await prisma.inventoryItem.update({
    where: { id },
    data: {
      ...(input.code !== undefined ? { code: input.code } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.unit !== undefined ? { unit: input.unit } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.minStock !== undefined ? { minStock: input.minStock } : {}),
      ...(input.reorderLevel !== undefined ? { reorderLevel: input.reorderLevel } : {}),
      ...(input.unitCost !== undefined ? { unitCost: input.unitCost } : {}),
      ...(input.isCritical !== undefined ? { isCritical: input.isCritical } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: repository.itemInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'inventory_item.updated',
    entityType: 'InventoryItem',
    entityId: id,
    before: serializeItem(existing),
    after: serializeItem(item),
  });

  return serializeItem(item);
}

// ---------------------------------------------------------------------------
// Stock levels and transactions
// ---------------------------------------------------------------------------

export async function listStock(
  actor: AuthUser,
  query: { warehouseId?: string; itemId?: string; lowStockOnly?: 'true' | 'false' },
) {
  if (query.warehouseId) await getAccessibleWarehouse(actor, query.warehouseId);
  const ids = allowedPlantIds(actor);

  const stocks = await prisma.inventoryStock.findMany({
    where: {
      ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
      ...(query.itemId ? { itemId: query.itemId } : {}),
      ...(ids !== null ? { warehouse: { plantId: { in: ids } } } : {}),
    },
    include: {
      item: { select: { id: true, code: true, name: true, unit: true, reorderLevel: true } },
      warehouse: { select: { id: true, code: true, name: true, plantId: true } },
    },
    orderBy: [{ warehouseId: 'asc' }, { itemId: 'asc' }],
  });

  const serialized = stocks.map((stock) => ({
    ...serializeStock(stock),
    item: {
      ...stock.item,
      reorderLevel: toNumber(stock.item.reorderLevel as { toString(): string }) ?? 0,
    },
  }));

  return query.lowStockOnly === 'true'
    ? serialized.filter((stock) => stock.quantity <= stock.item.reorderLevel)
    : serialized;
}

export async function listTransactions(actor: AuthUser, query: ListTransactionsQuery) {
  const { skip, take, page, limit } = getPagination(query);
  if (query.warehouseId) await getAccessibleWarehouse(actor, query.warehouseId);
  const ids = allowedPlantIds(actor);

  const where: Prisma.StockTransactionWhereInput = {
    ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
    ...(query.itemId ? { itemId: query.itemId } : {}),
    ...(query.type ? { type: query.type } : {}),
    ...(query.from || query.to
      ? {
          createdAt: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {}),
          },
        }
      : {}),
    ...(ids !== null ? { warehouse: { plantId: { in: ids } } } : {}),
  };

  const [items, total] = await Promise.all([
    repository.listTransactions(where, skip, take),
    repository.countTransactions(where),
  ]);

  return { items: items.map(serializeTransaction), meta: buildPaginationMeta(total, page, limit) };
}

type Tx = Prisma.TransactionClient;

async function assertItemExists(client: Tx | typeof prisma, itemId: string) {
  const item = await client.inventoryItem.findUnique({
    where: { id: itemId },
    select: { id: true, isActive: true, name: true },
  });
  if (!item) throw new UnprocessableEntityError('Inventory item does not exist', { itemId });
  if (!item.isActive) throw new ConflictError(`Inventory item ${item.name} is inactive`);
  return item;
}

async function receiveIntoWarehouse(
  tx: Tx,
  params: {
    itemId: string;
    warehouseId: string;
    quantity: number;
    type: 'RECEIPT' | 'TRANSFER_IN' | 'RETURN';
    reason: string;
    referenceType?: string;
    referenceId?: string;
    performedById: string;
  },
) {
  await assertItemExists(tx, params.itemId);

  const stock = await tx.inventoryStock.upsert({
    where: { warehouseId_itemId: { warehouseId: params.warehouseId, itemId: params.itemId } },
    create: {
      warehouseId: params.warehouseId,
      itemId: params.itemId,
      quantity: params.quantity,
    },
    update: { quantity: { increment: params.quantity }, version: { increment: 1 } },
  });

  return tx.stockTransaction.create({
    data: {
      itemId: params.itemId,
      warehouseId: params.warehouseId,
      type: params.type,
      quantity: params.quantity,
      balanceAfter: stock.quantity,
      referenceType: params.referenceType ?? null,
      referenceId: params.referenceId ?? null,
      reason: params.reason,
      performedById: params.performedById,
    },
    include: repository.transactionInclude,
  });
}

async function issueFromWarehouse(
  tx: Tx,
  params: {
    itemId: string;
    warehouseId: string;
    quantity: number;
    type: 'ISSUE' | 'TRANSFER_OUT';
    reason: string;
    referenceType?: string;
    referenceId?: string;
    performedById: string;
    allowNegative?: boolean;
  },
) {
  const item = await assertItemExists(tx, params.itemId);

  const stock = await tx.inventoryStock.findUnique({
    where: { warehouseId_itemId: { warehouseId: params.warehouseId, itemId: params.itemId } },
  });

  const available = stock ? Number(stock.quantity) : 0;
  if (!params.allowNegative && available < params.quantity) {
    throw new ConflictError(
      `Insufficient stock for ${item.name}: requested ${params.quantity}, available ${available}`,
    );
  }

  const updated = stock
    ? await tx.inventoryStock.update({
        where: { warehouseId_itemId: { warehouseId: params.warehouseId, itemId: params.itemId } },
        data: { quantity: { decrement: params.quantity }, version: { increment: 1 } },
      })
    : await tx.inventoryStock.create({
        data: {
          warehouseId: params.warehouseId,
          itemId: params.itemId,
          quantity: -params.quantity,
        },
      });

  return tx.stockTransaction.create({
    data: {
      itemId: params.itemId,
      warehouseId: params.warehouseId,
      type: params.type,
      quantity: -params.quantity,
      balanceAfter: updated.quantity,
      referenceType: params.referenceType ?? null,
      referenceId: params.referenceId ?? null,
      reason: params.reason,
      performedById: params.performedById,
    },
    include: repository.transactionInclude,
  });
}

export async function receiveStock(input: ReceiveStockInput, context: ServiceContext) {
  await getAccessibleWarehouse(context.actor, input.warehouseId);

  const transaction = await prisma.$transaction((tx) =>
    receiveIntoWarehouse(tx, {
      itemId: input.itemId,
      warehouseId: input.warehouseId,
      quantity: input.quantity,
      type: 'RECEIPT',
      reason: input.reason,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      performedById: context.actor.id,
    }),
  );

  await recordAudit({
    ...auditMeta(context),
    action: 'inventory.stock_received',
    entityType: 'StockTransaction',
    entityId: transaction.id,
    after: serializeTransaction(transaction),
  });

  return serializeTransaction(transaction);
}

export async function issueStock(input: IssueStockInput, context: ServiceContext) {
  await getAccessibleWarehouse(context.actor, input.warehouseId);

  const transaction = await prisma.$transaction((tx) =>
    issueFromWarehouse(tx, {
      itemId: input.itemId,
      warehouseId: input.warehouseId,
      quantity: input.quantity,
      type: 'ISSUE',
      reason: input.reason,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      performedById: context.actor.id,
    }),
  );

  await recordAudit({
    ...auditMeta(context),
    action: 'inventory.stock_issued',
    entityType: 'StockTransaction',
    entityId: transaction.id,
    after: serializeTransaction(transaction),
  });

  return serializeTransaction(transaction);
}

export async function adjustStock(input: AdjustStockInput, context: ServiceContext) {
  await getAccessibleWarehouse(context.actor, input.warehouseId);
  await assertItemExists(prisma, input.itemId);

  const transaction = await prisma.$transaction(async (tx) => {
    const stock = await tx.inventoryStock.findUnique({
      where: { warehouseId_itemId: { warehouseId: input.warehouseId, itemId: input.itemId } },
    });
    const current = stock ? Number(stock.quantity) : 0;
    const delta = input.quantity - current;

    const updated = stock
      ? await tx.inventoryStock.update({
          where: { warehouseId_itemId: { warehouseId: input.warehouseId, itemId: input.itemId } },
          data: { quantity: input.quantity, version: { increment: 1 } },
        })
      : await tx.inventoryStock.create({
          data: {
            warehouseId: input.warehouseId,
            itemId: input.itemId,
            quantity: input.quantity,
          },
        });

    return tx.stockTransaction.create({
      data: {
        itemId: input.itemId,
        warehouseId: input.warehouseId,
        type: 'ADJUSTMENT',
        quantity: delta,
        balanceAfter: updated.quantity,
        reason: input.reason,
        performedById: context.actor.id,
      },
      include: repository.transactionInclude,
    });
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'inventory.stock_adjusted',
    entityType: 'StockTransaction',
    entityId: transaction.id,
    after: serializeTransaction(transaction),
  });

  return serializeTransaction(transaction);
}

export async function transferStock(input: TransferStockInput, context: ServiceContext) {
  if (input.fromWarehouseId === input.toWarehouseId) {
    throw new UnprocessableEntityError('Source and destination warehouses must differ');
  }
  const from = await getAccessibleWarehouse(context.actor, input.fromWarehouseId);
  const to = await getAccessibleWarehouse(context.actor, input.toWarehouseId);
  if (from.plantId !== to.plantId) {
    throw new UnprocessableEntityError('Transfers between plants are not supported');
  }

  const transactions = await prisma.$transaction(async (tx) => {
    const outbound = await issueFromWarehouse(tx, {
      itemId: input.itemId,
      warehouseId: input.fromWarehouseId,
      quantity: input.quantity,
      type: 'TRANSFER_OUT',
      reason: input.reason,
      performedById: context.actor.id,
    });
    const inbound = await receiveIntoWarehouse(tx, {
      itemId: input.itemId,
      warehouseId: input.toWarehouseId,
      quantity: input.quantity,
      type: 'TRANSFER_IN',
      reason: input.reason,
      performedById: context.actor.id,
    });
    return [outbound, inbound];
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'inventory.stock_transferred',
    entityType: 'StockTransaction',
    entityId: transactions[0]!.id,
    after: {
      fromWarehouseId: input.fromWarehouseId,
      toWarehouseId: input.toWarehouseId,
      itemId: input.itemId,
      quantity: input.quantity,
    },
  });

  return transactions.map(serializeTransaction);
}

// ---------------------------------------------------------------------------
// Reservations
// ---------------------------------------------------------------------------

export async function listReservations(
  actor: AuthUser,
  query: {
    warehouseId?: string;
    itemId?: string;
    workOrderId?: string;
    status?: 'ACTIVE' | 'RELEASED' | 'CONSUMED' | 'EXPIRED';
  },
) {
  if (query.warehouseId) await getAccessibleWarehouse(actor, query.warehouseId);
  const ids = allowedPlantIds(actor);

  const items = await repository.listReservations({
    ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
    ...(query.itemId ? { itemId: query.itemId } : {}),
    ...(query.workOrderId ? { workOrderId: query.workOrderId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(ids !== null ? { warehouse: { plantId: { in: ids } } } : {}),
  });

  return items.map(serializeReservation);
}

export async function createReservation(
  input: CreateReservationInput,
  context: ServiceContext,
) {
  await getAccessibleWarehouse(context.actor, input.warehouseId);
  await assertItemExists(prisma, input.itemId);

  const reservation = await prisma.$transaction(async (tx) => {
    const stock = await tx.inventoryStock.findUnique({
      where: { warehouseId_itemId: { warehouseId: input.warehouseId, itemId: input.itemId } },
    });
    const available = stock ? Number(stock.quantity) - Number(stock.reservedQuantity) : 0;
    if (available < input.quantity) {
      throw new ConflictError(
        `Insufficient unreserved stock: requested ${input.quantity}, available ${available}`,
      );
    }

    await tx.inventoryStock.update({
      where: { warehouseId_itemId: { warehouseId: input.warehouseId, itemId: input.itemId } },
      data: { reservedQuantity: { increment: input.quantity }, version: { increment: 1 } },
    });

    return tx.stockReservation.create({
      data: {
        itemId: input.itemId,
        warehouseId: input.warehouseId,
        workOrderId: input.workOrderId ?? null,
        quantity: input.quantity,
        expiresAt: input.expiresAt ?? null,
      },
      include: repository.reservationInclude,
    });
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'inventory.reservation_created',
    entityType: 'StockReservation',
    entityId: reservation.id,
    after: serializeReservation(reservation),
  });

  return serializeReservation(reservation);
}

export async function releaseReservation(id: string, context: ServiceContext) {
  const existing = await repository.findReservation(id);
  if (!existing) throw new NotFoundError('Stock reservation');
  await getAccessibleWarehouse(context.actor, existing.warehouseId);

  if (existing.status !== 'ACTIVE') {
    throw new ConflictError('Only active reservations can be released');
  }

  const reservation = await prisma.$transaction(async (tx) => {
    await tx.inventoryStock.update({
      where: {
        warehouseId_itemId: { warehouseId: existing.warehouseId, itemId: existing.itemId },
      },
      data: { reservedQuantity: { decrement: existing.quantity }, version: { increment: 1 } },
    });

    return tx.stockReservation.update({
      where: { id },
      data: { status: 'RELEASED' },
      include: repository.reservationInclude,
    });
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'inventory.reservation_released',
    entityType: 'StockReservation',
    entityId: id,
  });

  return serializeReservation(reservation);
}

// ---------------------------------------------------------------------------
// Goods receipts and issues
// ---------------------------------------------------------------------------

export async function listGoodsReceipts(
  actor: AuthUser,
  query: { page: number; limit: number; warehouseId?: string; from?: Date; to?: Date },
) {
  const { skip, take, page, limit } = getPagination(query);
  if (query.warehouseId) await getAccessibleWarehouse(actor, query.warehouseId);
  const ids = allowedPlantIds(actor);

  const where: Prisma.GoodsReceiptWhereInput = {
    ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
    ...(query.from || query.to
      ? {
          receivedAt: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {}),
          },
        }
      : {}),
    ...(ids !== null ? { warehouse: { plantId: { in: ids } } } : {}),
  };

  const [items, total] = await Promise.all([
    repository.listGoodsReceipts(where, skip, take),
    repository.countGoodsReceipts(where),
  ]);
  return {
    items: items.map(serializeGoodsDocument),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function createGoodsReceipt(
  input: CreateGoodsReceiptInput,
  context: ServiceContext,
) {
  const warehouse = await getAccessibleWarehouse(context.actor, input.warehouseId);

  if (input.purchaseOrderId) {
    const purchaseOrder = await repository.findPurchaseOrder(input.purchaseOrderId);
    if (!purchaseOrder || purchaseOrder.plantId !== warehouse.plantId) {
      throw new UnprocessableEntityError(
        'Purchase order does not belong to this warehouse plant',
      );
    }
  }

  const code = await nextSequence('GR');

  const receipt = await prisma.$transaction(async (tx) => {
    const created = await tx.goodsReceipt.create({
      data: {
        code,
        warehouseId: input.warehouseId,
        purchaseOrderId: input.purchaseOrderId ?? null,
        receivedById: context.actor.id,
        notes: input.notes ?? null,
        items: {
          create: input.items.map((line) => ({
            itemId: line.itemId,
            quantity: line.quantity,
            unitCost: line.unitCost,
          })),
        },
      },
      include: repository.goodsReceiptInclude,
    });

    for (const line of input.items) {
      await receiveIntoWarehouse(tx, {
        itemId: line.itemId,
        warehouseId: input.warehouseId,
        quantity: line.quantity,
        type: 'RECEIPT',
        reason: `Goods receipt ${code}`,
        referenceType: 'GoodsReceipt',
        referenceId: created.id,
        performedById: context.actor.id,
      });
    }

    return created;
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'goods_receipt.created',
    entityType: 'GoodsReceipt',
    entityId: receipt.id,
    after: serializeGoodsDocument(receipt),
  });

  return serializeGoodsDocument(receipt);
}

export async function listGoodsIssues(
  actor: AuthUser,
  query: {
    page: number;
    limit: number;
    warehouseId?: string;
    workOrderId?: string;
    from?: Date;
    to?: Date;
  },
) {
  const { skip, take, page, limit } = getPagination(query);
  if (query.warehouseId) await getAccessibleWarehouse(actor, query.warehouseId);
  const ids = allowedPlantIds(actor);

  const where: Prisma.GoodsIssueWhereInput = {
    ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
    ...(query.workOrderId ? { workOrderId: query.workOrderId } : {}),
    ...(query.from || query.to
      ? {
          issuedAt: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {}),
          },
        }
      : {}),
    ...(ids !== null ? { warehouse: { plantId: { in: ids } } } : {}),
  };

  const [items, total] = await Promise.all([
    repository.listGoodsIssues(where, skip, take),
    repository.countGoodsIssues(where),
  ]);
  return {
    items: items.map(serializeGoodsDocument),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function createGoodsIssue(input: CreateGoodsIssueInput, context: ServiceContext) {
  const warehouse = await getAccessibleWarehouse(context.actor, input.warehouseId);

  if (input.workOrderId) {
    const workOrder = await repository.findWorkOrder(input.workOrderId);
    if (!workOrder || workOrder.plantId !== warehouse.plantId) {
      throw new UnprocessableEntityError('Work order does not belong to this warehouse plant');
    }
  }

  const code = await nextSequence('GI');

  const issue = await prisma.$transaction(async (tx) => {
    const created = await tx.goodsIssue.create({
      data: {
        code,
        warehouseId: input.warehouseId,
        issuedToId: input.issuedToId ?? null,
        workOrderId: input.workOrderId ?? null,
        issuedById: context.actor.id,
        notes: input.notes ?? null,
        items: {
          create: input.items.map((line) => ({
            itemId: line.itemId,
            quantity: line.quantity,
          })),
        },
      },
      include: repository.goodsIssueInclude,
    });

    for (const line of input.items) {
      await issueFromWarehouse(tx, {
        itemId: line.itemId,
        warehouseId: input.warehouseId,
        quantity: line.quantity,
        type: 'ISSUE',
        reason: `Goods issue ${code}`,
        referenceType: 'GoodsIssue',
        referenceId: created.id,
        performedById: context.actor.id,
      });
    }

    return created;
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'goods_issue.created',
    entityType: 'GoodsIssue',
    entityId: issue.id,
    after: serializeGoodsDocument(issue),
  });

  return serializeGoodsDocument(issue);
}
