import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination.ts';

export const procurementIdParamSchema = z.object({ id: z.string().uuid() });

const dateRange = {
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
};

// Suppliers -----------------------------------------------------------------
export const listSuppliersQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(200).optional(),
  isActive: z.enum(['true', 'false']).optional(),
  sort: z.string().trim().max(60).optional(),
});

export const createSupplierSchema = z.object({
  code: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(200),
  contactName: z.string().trim().max(160).optional(),
  email: z.string().trim().email().max(200).optional(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(500).optional(),
  taxId: z.string().trim().max(80).optional(),
  isActive: z.boolean().default(true),
});

export const updateSupplierSchema = z
  .object({
    code: z.string().trim().min(1).max(40).optional(),
    name: z.string().trim().min(1).max(200).optional(),
    contactName: z.string().trim().max(160).nullable().optional(),
    email: z.string().trim().email().max(200).nullable().optional(),
    phone: z.string().trim().max(40).nullable().optional(),
    address: z.string().trim().max(500).nullable().optional(),
    taxId: z.string().trim().max(80).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const createSupplierContactSchema = z.object({
  name: z.string().trim().min(1).max(160),
  email: z.string().trim().email().max(200).optional(),
  phone: z.string().trim().max(40).optional(),
  role: z.string().trim().max(80).optional(),
});

export const createSupplierRatingSchema = z.object({
  score: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

// Requisitions --------------------------------------------------------------
export const requisitionStatusEnum = z.enum([
  'DRAFT',
  'SUBMITTED',
  'APPROVED',
  'REJECTED',
  'CONVERTED',
  'CANCELLED',
]);

export const listRequisitionsQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  status: requisitionStatusEnum.optional(),
  departmentId: z.string().uuid().optional(),
  search: z.string().trim().max(200).optional(),
  ...dateRange,
});

const requisitionItemSchema = z.object({
  itemId: z.string().uuid().optional(),
  description: z.string().trim().min(1).max(500),
  quantity: z.number().positive(),
  unit: z.string().trim().max(20).optional(),
  estimatedUnitCost: z.number().nonnegative().optional(),
});

export const createRequisitionSchema = z.object({
  plantId: z.string().uuid(),
  departmentId: z.string().uuid().optional(),
  neededBy: z.coerce.date().optional(),
  justification: z.string().trim().max(4000).optional(),
  submit: z.boolean().default(false),
  items: z.array(requisitionItemSchema).min(1).max(200),
});

export const updateRequisitionSchema = z
  .object({
    departmentId: z.string().uuid().nullable().optional(),
    neededBy: z.coerce.date().nullable().optional(),
    justification: z.string().trim().max(4000).nullable().optional(),
    items: z.array(requisitionItemSchema).min(1).max(200).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const decideRequisitionSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  comment: z.string().trim().max(2000).optional(),
});

// Purchase orders -----------------------------------------------------------
export const purchaseOrderStatusEnum = z.enum([
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'SENT',
  'PARTIALLY_RECEIVED',
  'RECEIVED',
  'CANCELLED',
  'CLOSED',
]);

export const listPurchaseOrdersQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  supplierId: z.string().uuid().optional(),
  status: purchaseOrderStatusEnum.optional(),
  search: z.string().trim().max(200).optional(),
  ...dateRange,
});

const purchaseOrderItemSchema = z.object({
  itemId: z.string().uuid().optional(),
  description: z.string().trim().min(1).max(500),
  quantity: z.number().positive(),
  unitPrice: z.number().nonnegative(),
});

export const createPurchaseOrderSchema = z.object({
  supplierId: z.string().uuid(),
  plantId: z.string().uuid(),
  requisitionId: z.string().uuid().optional(),
  orderDate: z.coerce.date(),
  expectedDate: z.coerce.date().optional(),
  currency: z.string().trim().length(3).default('USD'),
  submit: z.boolean().default(false),
  items: z.array(purchaseOrderItemSchema).min(1).max(200),
});

export const updatePurchaseOrderSchema = z
  .object({
    expectedDate: z.coerce.date().nullable().optional(),
    currency: z.string().trim().length(3).optional(),
    items: z.array(purchaseOrderItemSchema).min(1).max(200).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const decidePurchaseOrderSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  comment: z.string().trim().max(2000).optional(),
});

export const purchaseOrderActionSchema = z.object({
  comment: z.string().trim().max(2000).optional(),
});

export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;
export type ListSuppliersQuery = z.infer<typeof listSuppliersQuerySchema>;
export type CreateSupplierContactInput = z.infer<typeof createSupplierContactSchema>;
export type CreateSupplierRatingInput = z.infer<typeof createSupplierRatingSchema>;
export type CreateRequisitionInput = z.infer<typeof createRequisitionSchema>;
export type UpdateRequisitionInput = z.infer<typeof updateRequisitionSchema>;
export type ListRequisitionsQuery = z.infer<typeof listRequisitionsQuerySchema>;
export type CreatePurchaseOrderInput = z.infer<typeof createPurchaseOrderSchema>;
export type UpdatePurchaseOrderInput = z.infer<typeof updatePurchaseOrderSchema>;
export type ListPurchaseOrdersQuery = z.infer<typeof listPurchaseOrdersQuerySchema>;
