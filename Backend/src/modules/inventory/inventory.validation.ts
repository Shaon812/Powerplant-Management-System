import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination.ts';

export const inventoryIdParamSchema = z.object({ id: z.string().uuid() });

const dateRange = {
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
};

export const listWarehousesQuerySchema = z.object({
  plantId: z.string().uuid().optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

export const createWarehouseSchema = z.object({
  plantId: z.string().uuid(),
  code: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(160),
  location: z.string().trim().max(300).optional(),
  isActive: z.boolean().default(true),
});

export const updateWarehouseSchema = z
  .object({
    code: z.string().trim().min(1).max(40).optional(),
    name: z.string().trim().min(1).max(160).optional(),
    location: z.string().trim().max(300).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const listItemsQuerySchema = paginationSchema.extend({
  category: z.string().trim().max(80).optional(),
  search: z.string().trim().max(200).optional(),
  isActive: z.enum(['true', 'false']).optional(),
  isCritical: z.enum(['true', 'false']).optional(),
  lowStockOnly: z.enum(['true', 'false']).optional(),
  warehouseId: z.string().uuid().optional(),
  sort: z.string().trim().max(60).optional(),
});

export const createItemSchema = z.object({
  code: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(80),
  unit: z.string().trim().min(1).max(20),
  description: z.string().trim().max(2000).optional(),
  minStock: z.number().nonnegative().default(0),
  reorderLevel: z.number().nonnegative().default(0),
  unitCost: z.number().nonnegative().default(0),
  isCritical: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const updateItemSchema = z
  .object({
    code: z.string().trim().min(1).max(60).optional(),
    name: z.string().trim().min(1).max(200).optional(),
    category: z.string().trim().min(1).max(80).optional(),
    unit: z.string().trim().min(1).max(20).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    minStock: z.number().nonnegative().optional(),
    reorderLevel: z.number().nonnegative().optional(),
    unitCost: z.number().nonnegative().optional(),
    isCritical: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const listStockQuerySchema = z.object({
  warehouseId: z.string().uuid().optional(),
  itemId: z.string().uuid().optional(),
  lowStockOnly: z.enum(['true', 'false']).optional(),
});

export const listTransactionsQuerySchema = paginationSchema.extend({
  warehouseId: z.string().uuid().optional(),
  itemId: z.string().uuid().optional(),
  type: z
    .enum(['RECEIPT', 'ISSUE', 'TRANSFER_IN', 'TRANSFER_OUT', 'ADJUSTMENT', 'RETURN'])
    .optional(),
  ...dateRange,
});

const stockBase = z.object({
  itemId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  quantity: z.number().positive(),
  reason: z.string().trim().min(1).max(500),
  referenceType: z.string().trim().max(60).optional(),
  referenceId: z.string().uuid().optional(),
});

export const receiveStockSchema = stockBase.extend({
  unitCost: z.number().nonnegative().optional(),
});

export const issueStockSchema = stockBase;

export const adjustStockSchema = stockBase.extend({
  quantity: z.number().nonnegative(),
  reason: z.string().trim().min(1).max(500),
});

export const transferStockSchema = z.object({
  itemId: z.string().uuid(),
  fromWarehouseId: z.string().uuid(),
  toWarehouseId: z.string().uuid(),
  quantity: z.number().positive(),
  reason: z.string().trim().min(1).max(500),
});

export const listReservationsQuerySchema = z.object({
  warehouseId: z.string().uuid().optional(),
  itemId: z.string().uuid().optional(),
  workOrderId: z.string().uuid().optional(),
  status: z.enum(['ACTIVE', 'RELEASED', 'CONSUMED', 'EXPIRED']).optional(),
});

export const createReservationSchema = z.object({
  itemId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  workOrderId: z.string().uuid().optional(),
  quantity: z.number().positive(),
  expiresAt: z.coerce.date().optional(),
});

export const listGoodsReceiptsQuerySchema = paginationSchema.extend({
  warehouseId: z.string().uuid().optional(),
  ...dateRange,
});

export const createGoodsReceiptSchema = z.object({
  warehouseId: z.string().uuid(),
  purchaseOrderId: z.string().uuid().optional(),
  notes: z.string().trim().max(2000).optional(),
  items: z
    .array(
      z.object({
        itemId: z.string().uuid(),
        quantity: z.number().positive(),
        unitCost: z.number().nonnegative(),
      }),
    )
    .min(1)
    .max(200),
});

export const listGoodsIssuesQuerySchema = paginationSchema.extend({
  warehouseId: z.string().uuid().optional(),
  workOrderId: z.string().uuid().optional(),
  ...dateRange,
});

export const createGoodsIssueSchema = z.object({
  warehouseId: z.string().uuid(),
  issuedToId: z.string().uuid().optional(),
  workOrderId: z.string().uuid().optional(),
  notes: z.string().trim().max(2000).optional(),
  items: z
    .array(
      z.object({
        itemId: z.string().uuid(),
        quantity: z.number().positive(),
      }),
    )
    .min(1)
    .max(200),
});

export type CreateWarehouseInput = z.infer<typeof createWarehouseSchema>;
export type UpdateWarehouseInput = z.infer<typeof updateWarehouseSchema>;
export type CreateItemInput = z.infer<typeof createItemSchema>;
export type UpdateItemInput = z.infer<typeof updateItemSchema>;
export type ListItemsQuery = z.infer<typeof listItemsQuerySchema>;
export type ListTransactionsQuery = z.infer<typeof listTransactionsQuerySchema>;
export type ReceiveStockInput = z.infer<typeof receiveStockSchema>;
export type IssueStockInput = z.infer<typeof issueStockSchema>;
export type AdjustStockInput = z.infer<typeof adjustStockSchema>;
export type TransferStockInput = z.infer<typeof transferStockSchema>;
export type CreateReservationInput = z.infer<typeof createReservationSchema>;
export type CreateGoodsReceiptInput = z.infer<typeof createGoodsReceiptSchema>;
export type CreateGoodsIssueInput = z.infer<typeof createGoodsIssueSchema>;
