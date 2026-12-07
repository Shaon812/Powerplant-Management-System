import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';

export const supplierInclude = {
  contacts: { orderBy: { createdAt: 'asc' } },
  ratings: { orderBy: { createdAt: 'desc' }, take: 20 },
  _count: { select: { purchaseOrders: true } },
} satisfies Prisma.SupplierInclude;

export const requisitionInclude = {
  plant: { select: { id: true, code: true, name: true } },
  items: true,
  purchaseOrder: { select: { id: true, code: true, status: true } },
} satisfies Prisma.PurchaseRequisitionInclude;

export const purchaseOrderInclude = {
  plant: { select: { id: true, code: true, name: true } },
  supplier: { select: { id: true, code: true, name: true } },
  requisition: { select: { id: true, code: true, status: true } },
  items: true,
  goodsReceipts: { select: { id: true, code: true, receivedAt: true } },
} satisfies Prisma.PurchaseOrderInclude;

export function listSuppliers(
  where: Prisma.SupplierWhereInput,
  skip: number,
  take: number,
  orderBy: Prisma.SupplierOrderByWithRelationInput,
) {
  return prisma.supplier.findMany({ where, include: supplierInclude, orderBy, skip, take });
}

export function countSuppliers(where: Prisma.SupplierWhereInput) {
  return prisma.supplier.count({ where });
}

export function findSupplier(id: string) {
  return prisma.supplier.findUnique({ where: { id }, include: supplierInclude });
}

export function findDepartment(id: string) {
  return prisma.department.findUnique({ where: { id }, select: { id: true, plantId: true } });
}

export function findInventoryItem(id: string) {
  return prisma.inventoryItem.findUnique({ where: { id }, select: { id: true, isActive: true } });
}

export function listRequisitions(
  where: Prisma.PurchaseRequisitionWhereInput,
  skip: number,
  take: number,
) {
  return prisma.purchaseRequisition.findMany({
    where,
    include: requisitionInclude,
    orderBy: { createdAt: 'desc' },
    skip,
    take,
  });
}

export function countRequisitions(where: Prisma.PurchaseRequisitionWhereInput) {
  return prisma.purchaseRequisition.count({ where });
}

export function findRequisition(id: string) {
  return prisma.purchaseRequisition.findUnique({
    where: { id },
    include: requisitionInclude,
  });
}

export function findRequisitionBasic(id: string) {
  return prisma.purchaseRequisition.findUnique({ where: { id } });
}

export function listPurchaseOrders(
  where: Prisma.PurchaseOrderWhereInput,
  skip: number,
  take: number,
) {
  return prisma.purchaseOrder.findMany({
    where,
    include: purchaseOrderInclude,
    orderBy: { createdAt: 'desc' },
    skip,
    take,
  });
}

export function countPurchaseOrders(where: Prisma.PurchaseOrderWhereInput) {
  return prisma.purchaseOrder.count({ where });
}

export function findPurchaseOrder(id: string) {
  return prisma.purchaseOrder.findUnique({ where: { id }, include: purchaseOrderInclude });
}
