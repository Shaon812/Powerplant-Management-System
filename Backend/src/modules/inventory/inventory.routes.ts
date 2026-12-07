import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './inventory.controller.ts';
import {
  adjustStockSchema,
  createGoodsIssueSchema,
  createGoodsReceiptSchema,
  createItemSchema,
  createReservationSchema,
  createWarehouseSchema,
  inventoryIdParamSchema,
  issueStockSchema,
  listGoodsIssuesQuerySchema,
  listGoodsReceiptsQuerySchema,
  listItemsQuerySchema,
  listReservationsQuerySchema,
  listStockQuerySchema,
  listTransactionsQuerySchema,
  listWarehousesQuerySchema,
  receiveStockSchema,
  transferStockSchema,
  updateItemSchema,
  updateWarehouseSchema,
} from './inventory.validation.ts';

export const inventoryRoutes = Router();

inventoryRoutes.use(authenticate);

// Warehouses ----------------------------------------------------------------
inventoryRoutes.get(
  '/warehouses',
  authorize('inventory:read'),
  validate(listWarehousesQuerySchema, 'query'),
  controller.listWarehouses,
);
inventoryRoutes.post(
  '/warehouses',
  authorize('inventory:create'),
  csrfProtection,
  validate(createWarehouseSchema),
  controller.createWarehouse,
);
inventoryRoutes.patch(
  '/warehouses/:id',
  authorize('inventory:update'),
  csrfProtection,
  validate(inventoryIdParamSchema, 'params'),
  validate(updateWarehouseSchema),
  controller.updateWarehouse,
);

// Items ---------------------------------------------------------------------
inventoryRoutes.get(
  '/inventory-items',
  authorize('inventory:read'),
  validate(listItemsQuerySchema, 'query'),
  controller.listItems,
);
inventoryRoutes.post(
  '/inventory-items',
  authorize('inventory:create'),
  csrfProtection,
  validate(createItemSchema),
  controller.createItem,
);
inventoryRoutes.get(
  '/inventory-items/:id',
  authorize('inventory:read'),
  validate(inventoryIdParamSchema, 'params'),
  controller.getItem,
);
inventoryRoutes.patch(
  '/inventory-items/:id',
  authorize('inventory:update'),
  csrfProtection,
  validate(inventoryIdParamSchema, 'params'),
  validate(updateItemSchema),
  controller.updateItem,
);

// Stock ---------------------------------------------------------------------
inventoryRoutes.get(
  '/stock',
  authorize('inventory:read'),
  validate(listStockQuerySchema, 'query'),
  controller.listStock,
);
inventoryRoutes.get(
  '/stock-transactions',
  authorize('inventory:read'),
  validate(listTransactionsQuerySchema, 'query'),
  controller.listTransactions,
);
inventoryRoutes.post(
  '/stock/receive',
  authorize('inventory:receive'),
  csrfProtection,
  validate(receiveStockSchema),
  controller.receiveStock,
);
inventoryRoutes.post(
  '/stock/issue',
  authorize('inventory:issue'),
  csrfProtection,
  validate(issueStockSchema),
  controller.issueStock,
);
inventoryRoutes.post(
  '/stock/adjust',
  authorize('inventory:adjust'),
  csrfProtection,
  validate(adjustStockSchema),
  controller.adjustStock,
);
inventoryRoutes.post(
  '/stock/transfer',
  authorize('inventory:issue', 'inventory:receive'),
  csrfProtection,
  validate(transferStockSchema),
  controller.transferStock,
);

// Reservations --------------------------------------------------------------
inventoryRoutes.get(
  '/stock-reservations',
  authorize('inventory:read'),
  validate(listReservationsQuerySchema, 'query'),
  controller.listReservations,
);
inventoryRoutes.post(
  '/stock-reservations',
  authorize('inventory:issue'),
  csrfProtection,
  validate(createReservationSchema),
  controller.createReservation,
);
inventoryRoutes.post(
  '/stock-reservations/:id/release',
  authorize('inventory:issue'),
  csrfProtection,
  validate(inventoryIdParamSchema, 'params'),
  controller.releaseReservation,
);

// Goods receipts / issues ---------------------------------------------------
inventoryRoutes.get(
  '/goods-receipts',
  authorize('inventory:read'),
  validate(listGoodsReceiptsQuerySchema, 'query'),
  controller.listGoodsReceipts,
);
inventoryRoutes.post(
  '/goods-receipts',
  authorize('inventory:receive'),
  csrfProtection,
  validate(createGoodsReceiptSchema),
  controller.createGoodsReceipt,
);
inventoryRoutes.get(
  '/goods-issues',
  authorize('inventory:read'),
  validate(listGoodsIssuesQuerySchema, 'query'),
  controller.listGoodsIssues,
);
inventoryRoutes.post(
  '/goods-issues',
  authorize('inventory:issue'),
  csrfProtection,
  validate(createGoodsIssueSchema),
  controller.createGoodsIssue,
);
