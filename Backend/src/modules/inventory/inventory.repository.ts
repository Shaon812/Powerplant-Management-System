import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';

export const itemInclude = {
  stocks: {
    include: {
      warehouse: { select: { id: true, code: true, name: true, plantId: true } },
    },
  },
} satisfies Prisma.InventoryItemInclude;

export const warehouseInclude = {
  _count: { select: { stocks: true, transactions: true } },
} satisfies Prisma.WarehouseInclude;

export const transactionInclude = {
  item: { select: { id: true, code: true, name: true, unit: true } },
  warehouse: { select: { id: true, code: true, name: true, plantId: true } },
} satisfies Prisma.StockTransactionInclude;

export const reservationInclude = {
  item: { select: { id: true, code: true, name: true } },
  warehouse: { select: { id: true, code: true, name: true, plantId: true } },
} satisfies Prisma.StockReservationInclude;

export const goodsReceiptInclude = {
  warehouse: { select: { id: true, code: true, name: true, plantId: true } },
  items: { include: { item: { select: { id: true, code: true, name: true, unit: true } } } },
} satisfies Prisma.GoodsReceiptInclude;

export const goodsIssueInclude = {
  warehouse: { select: { id: true, code: true, name: true, plantId: true } },
  items: { include: { item: { select: { id: true, code: true, name: true, unit: true } } } },
} satisfies Prisma.GoodsIssueInclude;

export function listWarehouses(where: Prisma.WarehouseWhereInput) {
  return prisma.warehouse.findMany({ where, include: warehouseInclude, orderBy: { code: 'asc' } });
}

export function findWarehouse(id: string) {
  return prisma.warehouse.findUnique({ where: { id }, include: warehouseInclude });
}

export function findWarehouseInPlant(plantId: string, id: string) {
  return prisma.warehouse.findFirst({ where: { id, plantId } });
}

export function listItems(
  where: Prisma.InventoryItemWhereInput,
  skip: number,
  take: number,
  orderBy: Prisma.InventoryItemOrderByWithRelationInput,
) {
  return prisma.inventoryItem.findMany({ where, include: itemInclude, orderBy, skip, take });
}

export function countItems(where: Prisma.InventoryItemWhereInput) {
  return prisma.inventoryItem.count({ where });
}

export function findItem(id: string) {
  return prisma.inventoryItem.findUnique({ where: { id }, include: itemInclude });
}

export function listTransactions(
  where: Prisma.StockTransactionWhereInput,
  skip: number,
  take: number,
) {
  return prisma.stockTransaction.findMany({
    where,
    include: transactionInclude,
    orderBy: { createdAt: 'desc' },
    skip,
    take,
  });
}

export function countTransactions(where: Prisma.StockTransactionWhereInput) {
  return prisma.stockTransaction.count({ where });
}

export function listReservations(where: Prisma.StockReservationWhereInput) {
  return prisma.stockReservation.findMany({
    where,
    include: reservationInclude,
    orderBy: { createdAt: 'desc' },
  });
}

export function findReservation(id: string) {
  return prisma.stockReservation.findUnique({ where: { id }, include: reservationInclude });
}

export function listGoodsReceipts(
  where: Prisma.GoodsReceiptWhereInput,
  skip: number,
  take: number,
) {
  return prisma.goodsReceipt.findMany({
    where,
    include: goodsReceiptInclude,
    orderBy: { receivedAt: 'desc' },
    skip,
    take,
  });
}

export function countGoodsReceipts(where: Prisma.GoodsReceiptWhereInput) {
  return prisma.goodsReceipt.count({ where });
}

export function listGoodsIssues(where: Prisma.GoodsIssueWhereInput, skip: number, take: number) {
  return prisma.goodsIssue.findMany({
    where,
    include: goodsIssueInclude,
    orderBy: { issuedAt: 'desc' },
    skip,
    take,
  });
}

export function countGoodsIssues(where: Prisma.GoodsIssueWhereInput) {
  return prisma.goodsIssue.count({ where });
}

export function findPurchaseOrder(id: string) {
  return prisma.purchaseOrder.findUnique({ where: { id }, select: { id: true, plantId: true } });
}

export function findWorkOrder(id: string) {
  return prisma.workOrder.findUnique({
    where: { id },
    select: { id: true, plantId: true },
  });
}
