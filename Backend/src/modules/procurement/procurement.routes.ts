import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './procurement.controller.ts';
import {
  createPurchaseOrderSchema,
  createRequisitionSchema,
  createSupplierContactSchema,
  createSupplierRatingSchema,
  createSupplierSchema,
  decidePurchaseOrderSchema,
  decideRequisitionSchema,
  listPurchaseOrdersQuerySchema,
  listRequisitionsQuerySchema,
  listSuppliersQuerySchema,
  procurementIdParamSchema,
  purchaseOrderActionSchema,
  updatePurchaseOrderSchema,
  updateRequisitionSchema,
  updateSupplierSchema,
} from './procurement.validation.ts';

export const procurementRoutes = Router();

procurementRoutes.use(authenticate);

// Suppliers -----------------------------------------------------------------
procurementRoutes.get(
  '/suppliers',
  authorize('supplier:read'),
  validate(listSuppliersQuerySchema, 'query'),
  controller.listSuppliers,
);
procurementRoutes.post(
  '/suppliers',
  authorize('supplier:create'),
  csrfProtection,
  validate(createSupplierSchema),
  controller.createSupplier,
);
procurementRoutes.get(
  '/suppliers/:id',
  authorize('supplier:read'),
  validate(procurementIdParamSchema, 'params'),
  controller.getSupplier,
);
procurementRoutes.patch(
  '/suppliers/:id',
  authorize('supplier:update'),
  csrfProtection,
  validate(procurementIdParamSchema, 'params'),
  validate(updateSupplierSchema),
  controller.updateSupplier,
);
procurementRoutes.post(
  '/suppliers/:id/contacts',
  authorize('supplier:update'),
  csrfProtection,
  validate(procurementIdParamSchema, 'params'),
  validate(createSupplierContactSchema),
  controller.createSupplierContact,
);
procurementRoutes.post(
  '/suppliers/:id/ratings',
  authorize('supplier:update'),
  csrfProtection,
  validate(procurementIdParamSchema, 'params'),
  validate(createSupplierRatingSchema),
  controller.createSupplierRating,
);

// Requisitions --------------------------------------------------------------
procurementRoutes.get(
  '/purchase-requisitions',
  authorize('procurement:read'),
  validate(listRequisitionsQuerySchema, 'query'),
  controller.listRequisitions,
);
procurementRoutes.post(
  '/purchase-requisitions',
  authorize('procurement:create'),
  csrfProtection,
  validate(createRequisitionSchema),
  controller.createRequisition,
);
procurementRoutes.get(
  '/purchase-requisitions/:id',
  authorize('procurement:read'),
  validate(procurementIdParamSchema, 'params'),
  controller.getRequisition,
);
procurementRoutes.patch(
  '/purchase-requisitions/:id',
  authorize('procurement:update'),
  csrfProtection,
  validate(procurementIdParamSchema, 'params'),
  validate(updateRequisitionSchema),
  controller.updateRequisition,
);
procurementRoutes.post(
  '/purchase-requisitions/:id/submit',
  authorize('procurement:update'),
  csrfProtection,
  validate(procurementIdParamSchema, 'params'),
  controller.submitRequisition,
);
procurementRoutes.post(
  '/purchase-requisitions/:id/decision',
  authorize('procurement:approve'),
  csrfProtection,
  validate(procurementIdParamSchema, 'params'),
  validate(decideRequisitionSchema),
  controller.decideRequisition,
);
procurementRoutes.post(
  '/purchase-requisitions/:id/cancel',
  authorize('procurement:update'),
  csrfProtection,
  validate(procurementIdParamSchema, 'params'),
  validate(purchaseOrderActionSchema),
  controller.cancelRequisition,
);

// Purchase orders -----------------------------------------------------------
procurementRoutes.get(
  '/purchase-orders',
  authorize('procurement:read'),
  validate(listPurchaseOrdersQuerySchema, 'query'),
  controller.listPurchaseOrders,
);
procurementRoutes.post(
  '/purchase-orders',
  authorize('procurement:create'),
  csrfProtection,
  validate(createPurchaseOrderSchema),
  controller.createPurchaseOrder,
);
procurementRoutes.get(
  '/purchase-orders/:id',
  authorize('procurement:read'),
  validate(procurementIdParamSchema, 'params'),
  controller.getPurchaseOrder,
);
procurementRoutes.patch(
  '/purchase-orders/:id',
  authorize('procurement:update'),
  csrfProtection,
  validate(procurementIdParamSchema, 'params'),
  validate(updatePurchaseOrderSchema),
  controller.updatePurchaseOrder,
);
procurementRoutes.post(
  '/purchase-orders/:id/submit',
  authorize('procurement:update'),
  csrfProtection,
  validate(procurementIdParamSchema, 'params'),
  controller.submitPurchaseOrder,
);
procurementRoutes.post(
  '/purchase-orders/:id/decision',
  authorize('procurement:approve'),
  csrfProtection,
  validate(procurementIdParamSchema, 'params'),
  validate(decidePurchaseOrderSchema),
  controller.decidePurchaseOrder,
);
procurementRoutes.post(
  '/purchase-orders/:id/send',
  authorize('procurement:update'),
  csrfProtection,
  validate(procurementIdParamSchema, 'params'),
  validate(purchaseOrderActionSchema),
  controller.sendPurchaseOrder,
);
procurementRoutes.post(
  '/purchase-orders/:id/cancel',
  authorize('procurement:update'),
  csrfProtection,
  validate(procurementIdParamSchema, 'params'),
  validate(purchaseOrderActionSchema),
  controller.cancelPurchaseOrder,
);
